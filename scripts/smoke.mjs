// 화면 동작 점검: 만들어 둔 사이트(dist)를 띄워 크롬으로 주요 동작을 눌러 보고 결과를 알려 준다.
// 사용법: npm run build 한 뒤 npm run smoke   (계산 로직은 npm test 가 본다)
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { open, sleep } from './smoke/browser.mjs';

if (!existsSync('dist/index.html')) throw new Error('먼저 npm run build 를 해 주세요.');
const PORT = 5390;
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' });
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? '통과' : '실패'}  ${name}${ok ? '' : detail ? ` — ${detail}` : ''}`); };
let page;
try {
  await sleep(1500);
  page = await open(`http://localhost:${PORT}/#2027-06`);
  const { run, send, drag, click, point, reset, errors } = page;
  const prefs = { layout: 3, arranged: 1 };

  // 1) 올가미로 스티커 만들기: 알림은 밝은 모드에서 흰색, 연타해도 하나만, '내 스티커'에 저장
  await reset(prefs, { view: 'icon', spread: 0 });
  const at = (x, y) => point('[data-surface="month:2027-06"]', x / 1600, y / 1000);
  await drag([await at(300, 700), await at(380, 760), await at(460, 700), await at(540, 780)], 'pen');
  await click('[aria-label="올가미"]');
  await drag([await at(220, 620), await at(640, 620), await at(640, 860), await at(220, 860), await at(220, 620)], 'pen');
  await sleep(500);
  const menu = await run(`[...document.querySelectorAll('.selection-menu button')].map((b) => b.textContent).join('|')`);
  check('올가미 메뉴에 스티커로 만들기가 있다', menu === '잘라내기|복사|삭제|스티커로 만들기', menu);
  await run(`(() => { const b = [...document.querySelectorAll('.selection-menu button')].find((x) => x.textContent.includes('스티커로')); b.click(); b.click(); })()`);
  await sleep(1200);
  const notice = await run(`(() => { const n = document.querySelector('.notice'); return n ? { text: n.textContent, bg: getComputedStyle(n).backgroundColor } : null; })()`);
  check('알림이 뜨고 밝은 모드에서는 흰색이다', !!notice && notice.text.includes('내 스티커') && /^rgba?\(255, 255, 255/.test(notice.bg), JSON.stringify(notice));
  const stored = await run(`(async () => { const db = await new Promise((r) => { const o = indexedDB.open('diary'); o.onsuccess = () => r(o.result); }); const all = await new Promise((r) => { const g = db.transaction('assets').objectStore('assets').getAll(); g.onsuccess = () => r(g.result); }); db.close(); return all.map((a) => a.page); })()`);
  check('연달아 눌러도 스티커는 하나, 장은 내 스티커', stored.length === 1 && stored[0] === '내 스티커', JSON.stringify(stored));

  // 2) 스티커북: 내 스티커 첫 칸은 오리 로고, 만든 스티커가 뒤따른다
  await reset(prefs, { view: 'open', spread: 1 });
  const first = await run(`(() => { const p = [...document.querySelectorAll('.binder-page')].find((x) => x.querySelector('h3')?.textContent === '내 스티커'); return p ? [...p.querySelectorAll('.pick')].map((b) => b.getAttribute('aria-label')) : null; })()`);
  check('내 스티커 장이 있고 로고가 첫 칸이다', !!first && first[0] === '로고 1 스티커', JSON.stringify(first));

  // 3) 인덱스 붙이기: 누른 상태가 유지되고 터치 파란 칠이 없다
  await click('.binder-page [aria-label="인덱스 붙이기"]');
  await sleep(800);
  const mark = await run(`(() => { const b = document.querySelector('.binder-page [aria-label="인덱스 붙이기"]'); const s = getComputedStyle(b); return { pressed: b.getAttribute('aria-pressed'), bg: s.backgroundColor, tap: s.webkitTapHighlightColor }; })()`);
  check('인덱스 단추가 눌린 상태를 유지한다', mark.pressed === 'true' && mark.bg !== 'rgba(0, 0, 0, 0)', JSON.stringify(mark));
  check('단추에 터치 파란 칠이 없다', mark.tap === 'rgba(0, 0, 0, 0)', mark.tap);

  // 4) 장 넘기기: 제목줄이 넘어가는 장 위로 올라오지 않고, 끝나면 장식이 남지 않는다
  await reset(prefs, { view: 'open', spread: 2 });
  const before = await run(`[...document.querySelectorAll('.binder-page h3')].map((h) => h.textContent).join('|')`);
  await run(`document.querySelector('.floating [aria-label="다음 장"]').click()`);
  await sleep(350);
  const stacked = await run(`[...document.querySelectorAll('.floating .binder-page header')].map((h) => getComputedStyle(h).zIndex).filter((z) => z !== 'auto')`);
  check('넘기는 동안 제목줄이 장 위로 올라오지 않는다', stacked.length === 0, `z-index ${stacked.join(',')}`);
  await sleep(1000);
  const after = await run(`[...document.querySelectorAll('.binder-page h3')].map((h) => h.textContent).join('|')`);
  const leftover = await run(`document.querySelectorAll('.flip-leaf, .flip-half').length`);
  check('다 넘기면 새 장이 보이고 넘기던 장식은 사라진다', after !== before && leftover === 0, `${before} → ${after}, 남은 ${leftover}`);

  // 5) 두 번 톡 쳐서 되돌리기: 켜면 필기가 줄고(되돌림), 끄면 되돌리지 않고 점만 늘어난다
  for (const on of [true, false]) {
    await reset({ ...prefs, tapUndo: on }, { view: 'icon', spread: 0 });
    await drag([await at(300, 700), await at(380, 760), await at(460, 700)], 'pen');
    const drawn = await page.saved('month:2027-06');
    const spot = await at(1000, 800);
    await page.tapPen(spot);
    await sleep(60);
    await page.tapPen(spot);
    const left = await page.saved('month:2027-06');
    check(on ? '두 번 톡 치면 직전 필기가 되돌려진다(켬)' : '두 번 톡 쳐도 되돌리지 않는다(끔)', drawn >= 1 && (on ? left < drawn : left > drawn), `그린 뒤 ${drawn}개, 톡톡 뒤 ${left}개`);
  }

  check('콘솔에 오류가 없다', errors.length === 0, errors.join(' / '));
} catch (cause) {
  results.push(false);
  console.log(`실패  점검 중 오류 — ${cause.message}`);
} finally {
  page?.close();
  server.kill();
}
const failed = results.filter((ok) => !ok).length;
console.log(failed ? `\n실패 ${failed}개` : `\n모두 통과 (${results.length}개)`);
process.exit(failed ? 1 : 0);
