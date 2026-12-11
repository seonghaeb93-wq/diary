// 굵기 밀대의 손잡이 그림. 설정값이 빈 값이면 오리, 'circle'이면 동그라미(그림 없음), 아니면 직접 넣은 사진.
export const knobPicture = (knob: string): string => (knob === 'circle' ? '' : knob || new URL('knob-duck.png', document.baseURI).href);
