// 달이 바뀔 때 지난 페이지는 밀려 나가고 새 페이지가 따라 들어온다.

const TIMING: KeyframeAnimationOptions = { duration: 620, easing: 'cubic-bezier(0.33, 0.55, 0.2, 1)', fill: 'both' };

/** 화면이 바뀌기 전에 호출한다. 지금 보이는 페이지의 복사본을 만든다. */
export function snapshot(page: HTMLElement): HTMLElement {
  const copy = page.cloneNode(true) as HTMLElement;
  // 보이지 않는 글자판까지 옮기면 첫 장면이 끊긴다.
  copy.querySelectorAll('.barrel-grid').forEach((element) => element.remove());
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
    willChange: 'transform',
  });
  return copy;
}

/** direction 1 = 다음 달(왼쪽으로 넘어감), -1 = 이전 달 */
export function slide(copy: HTMLElement, page: HTMLElement, direction: number) {
  const stage = page.parentElement!;
  const distance = stage.clientWidth;
  // 손가락으로 끌던 위치에서 이어서 움직인다. 두 페이지는 붙은 채로 같은 거리를 간다.
  const start = copy.style.transform === 'none' ? 0 : new DOMMatrix(copy.style.transform).m41;
  stage.appendChild(copy);

  const animations = [
    copy.animate([{ transform: `translateX(${start}px)` }, { transform: `translateX(${-direction * distance}px)` }], TIMING),
    page.animate([{ transform: `translateX(${start + direction * distance}px)` }, { transform: 'translateX(0px)' }], TIMING),
  ];
  animations[0].onfinish = animations[0].oncancel = () => copy.remove();
  animations[1].onfinish = () => animations[1].cancel();

  // 새 페이지를 그리는 동안 시간이 흘러 앞부분이 건너뛰지 않도록, 그려진 뒤에 시작한다.
  animations.forEach((animation) => animation.pause());
  requestAnimationFrame(() => requestAnimationFrame(() => animations.forEach((animation) => animation.play())));
}
