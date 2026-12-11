// 책장을 넘기는 효과. 지난 장과 새 장의 복사본을 반씩 잘라 가운데를 축으로 돌린다.

const TIMING: KeyframeAnimationOptions = { duration: 750, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)', fill: 'both' };

/** 지금 보이는 장의 복사본. 캔버스 그림까지 옮긴다. */
export function clonePage(page: HTMLElement): HTMLElement {
  const copy = page.cloneNode(true) as HTMLElement;
  const originals = [...page.querySelectorAll('canvas')];
  copy.querySelectorAll('canvas').forEach((canvas, i) => {
    if (originals[i].width && originals[i].height) canvas.getContext('2d')!.drawImage(originals[i], 0, 0);
  });
  // 보이지 않는 글자판까지 옮기면 첫 장면이 끊긴다.
  copy.querySelectorAll('.barrel-grid, .decor-selection').forEach((element) => element.remove());
  copy.querySelectorAll('[data-surface]').forEach((element) => element.removeAttribute('data-surface'));
  renameIds(copy);
  Object.assign(copy.style, { transform: 'none', transition: 'none', pointerEvents: 'none', visibility: 'visible' });
  return copy;
}

let copies = 0;

/**
 * 복사본의 무늬 id를 새로 붙인다. 그대로 두면 url(#id)가 숨겨 둔 원본의 무늬를 가리켜
 * 표지·테이프 바탕이 투명해지고 뒤의 달력이 비친다.
 */
function renameIds(copy: HTMLElement) {
  const suffix = `-copy${++copies}`;
  const renamed = new Set<string>();
  copy.querySelectorAll('[id]').forEach((element) => {
    renamed.add(element.id);
    element.id += suffix;
  });
  copy.querySelectorAll('[fill^="url(#"], [stroke^="url(#"]').forEach((element) => {
    for (const name of ['fill', 'stroke']) {
      const id = element.getAttribute(name)?.match(/^url\(#(.+)\)$/)?.[1];
      if (id && renamed.has(id)) element.setAttribute(name, `url(#${id}${suffix})`);
    }
  });
}

function place(element: HTMLElement, left: number, top: number, width: number, height: number) {
  Object.assign(element.style, { position: 'absolute', left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px`, pointerEvents: 'none' });
  return element;
}

/** 새 장이 그려지기 전까지 지난 장을 덮어 둔다 */
export function coverWith(copy: HTMLElement, page: HTMLElement) {
  place(copy, page.offsetLeft, page.offsetTop, page.offsetWidth, page.offsetHeight);
  page.parentElement!.appendChild(copy);
}

let finishRunning: (() => void) | null = null;

/** 넘기는 중이면 바로 끝낸다. 다음 장을 복사하기 전에 부른다. */
export const finishFlip = () => finishRunning?.();

/** direction 1 = 다음 장(오른쪽 장이 왼쪽으로), -1 = 이전 장 */
export function flip(old: HTMLElement, page: HTMLElement, direction: number) {
  finishFlip();
  const stage = page.parentElement!;
  const [left, top, width, height] = [page.offsetLeft, page.offsetTop, page.offsetWidth, page.offsetHeight];
  const half = width / 2;
  const next = clonePage(page);

  /** 장의 왼쪽 또는 오른쪽 절반만 보이는 조각 */
  const piece = (source: HTMLElement, side: 'left' | 'right') => {
    const frame = document.createElement('div');
    frame.className = 'flip-half';
    frame.appendChild(place(clonePage(source), side === 'right' ? -half : 0, 0, width, height));
    return frame;
  };

  const forward = direction > 0;
  const under = [
    place(piece(forward ? old : next, 'left'), left, top, half, height),
    place(piece(forward ? next : old, 'right'), left + half, top, half, height),
  ];
  const leaf = place(document.createElement('div'), forward ? left + half : left, top, half, height);
  leaf.className = 'flip-leaf';
  leaf.style.transformOrigin = forward ? 'left center' : 'right center';
  const front = place(piece(old, forward ? 'right' : 'left'), 0, 0, half, height);
  const back = place(piece(next, forward ? 'left' : 'right'), 0, 0, half, height);
  front.classList.add('flip-face');
  back.classList.add('flip-face', 'back');
  leaf.append(front, back);

  page.style.visibility = 'hidden';
  stage.append(...under, leaf);
  old.remove();

  const turn = leaf.animate(
    [{ transform: 'perspective(2600px) rotateY(0deg)' }, { transform: `perspective(2600px) rotateY(${forward ? -180 : 180}deg)` }],
    TIMING,
  );
  const finish = () => {
    finishRunning = null;
    turn.cancel();
    [...under, leaf].forEach((element) => element.remove());
    page.style.visibility = '';
  };
  finishRunning = finish;
  turn.onfinish = finish;
}
