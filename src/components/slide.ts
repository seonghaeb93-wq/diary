// 달이 바뀔 때 지난 페이지는 밀려 나가고 새 페이지가 따라 들어온다.

const TIMING: KeyframeAnimationOptions = { duration: 450, easing: 'cubic-bezier(0.45, 0.05, 0.25, 1)' };

/** 화면이 바뀌기 전에 호출한다. 지금 보이는 페이지의 복사본을 만든다. */
export function snapshot(page: HTMLElement): HTMLElement {
  const copy = page.cloneNode(true) as HTMLElement;
  const originals = page.querySelectorAll('canvas');
  copy.querySelectorAll('canvas').forEach((canvas, i) => {
    if (originals[i].width && originals[i].height) canvas.getContext('2d')!.drawImage(originals[i], 0, 0);
  });
  copy.querySelectorAll('[data-surface]').forEach((element) => element.removeAttribute('data-surface'));
  Object.assign(copy.style, {
    position: 'absolute',
    left: `${page.offsetLeft}px`,
    top: `${page.offsetTop}px`,
    width: `${page.offsetWidth}px`,
    transform: getComputedStyle(page).transform,
    transition: 'none',
    pointerEvents: 'none',
  });
  return copy;
}

/** direction 1 = 다음 달(왼쪽으로 넘어감), -1 = 이전 달 */
export function slide(copy: HTMLElement, page: HTMLElement, direction: number) {
  const stage = page.parentElement!;
  const distance = stage.clientWidth;
  stage.appendChild(copy);
  const out = copy.animate([{ transform: copy.style.transform }, { transform: `translateX(${-direction * distance}px)` }], {
    ...TIMING,
    fill: 'forwards',
  });
  out.onfinish = out.oncancel = () => copy.remove();
  page.animate([{ transform: `translateX(${direction * distance}px)` }, { transform: 'none' }], TIMING);
}
