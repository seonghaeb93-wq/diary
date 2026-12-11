// 점검용 브라우저 도우미. 크롬을 화면 없이 띄워 DevTools 프로토콜로 조종한다. 따로 설치할 것은 없다.
// 실행할 때마다 임시 폴더에 새 프로필을 만들고, 아무것도 지우지 않는다.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const CHROME = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path));

export async function open(url, { port = 9400, size = [1280, 800] } = {}) {
  if (!CHROME) throw new Error('크롬을 찾지 못했습니다. CHROME_PATH에 크롬 실행 파일 경로를 적어 주세요.');
  const profile = mkdtempSync(join(tmpdir(), 'diary-smoke-'));
  const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, `--window-size=${size}`, 'about:blank'], { stdio: 'ignore' });
  let target;
  for (let i = 0; i < 50 && !target; i++) {
    await sleep(200);
    target = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).then((list) => list.find((t) => t.type === 'page')).catch(() => null);
  }
  if (!target) throw new Error('크롬에 연결하지 못했습니다.');
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));
  let id = 0;
  const waiting = new Map();
  const errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.id) waiting.get(message.id)?.(message);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description);
    if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map((a) => a.value ?? a.description).join(' '));
  };
  const send = (method, params = {}) => new Promise((resolve) => { waiting.set(++id, resolve); socket.send(JSON.stringify({ id, method, params })); });
  const run = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(`${result.exceptionDetails.exception.description} in ${expression}`);
    return result.result.value;
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: size[0], height: size[1], deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(2000);

  /** 요소 안의 비율 좌표를 화면 좌표로 */
  const point = (selector, fx, fy) => run(`(() => { const b = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return { x: b.left + b.width * ${fx}, y: b.top + b.height * ${fy} }; })()`);
  const mouse = (type, p, pointerType) => send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, pointerType, force: type === 'mouseReleased' ? 0 : 0.5, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
  /** 점들을 이어 긋는다. pointerType 'pen'이면 S펜처럼 들어간다. */
  async function drag(points, pointerType = 'mouse') {
    await mouse('mousePressed', points[0], pointerType);
    for (let i = 1; i < points.length; i++)
      for (let k = 1; k <= 8; k++) {
        const [a, b] = [points[i - 1], points[i]];
        await mouse('mouseMoved', { x: a.x + ((b.x - a.x) * k) / 8, y: a.y + ((b.y - a.y) * k) / 8 }, pointerType);
        await sleep(8);
      }
    await mouse('mouseReleased', points.at(-1), pointerType);
    await sleep(250);
  }
  /** 펜으로 빠르게 톡 친다. 이어서 또 치면 '두 번 톡'이 된다 */
  const tapPen = async (p) => { await mouse('mousePressed', p, 'pen'); await sleep(40); await mouse('mouseReleased', p, 'pen'); };
  /** 저장된 필기 수 */
  const saved = (key) => run(`(async () => { await new Promise((r) => setTimeout(r, 500)); const db = await new Promise((r) => { const o = indexedDB.open('diary'); o.onsuccess = () => r(o.result); }); const row = await new Promise((r) => { const g = db.transaction('surfaces').objectStore('surfaces').get(${JSON.stringify(key)}); g.onsuccess = () => r(g.result); }); db.close(); return (row?.items ?? []).length; })()`);
  const click = async (selector) => { await run(`document.querySelector(${JSON.stringify(selector)}).click()`); await sleep(250); };
  /** 새로 시작한 것처럼 저장값을 바꾸고 다시 읽는다 */
  const reset = async (prefs, binder) => {
    await run(`localStorage.clear(); localStorage.setItem('diary.prefs', JSON.stringify(${JSON.stringify(prefs)})); localStorage.setItem('diary.binder', JSON.stringify(${JSON.stringify(binder)})); true`);
    await send('Page.reload');
    await sleep(2200);
  };
  const close = () => { socket.close(); proc.kill(); };
  return { send, run, point, drag, tapPen, saved, click, reset, close, errors };
}
