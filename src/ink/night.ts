// '다크' 질감: 어두운 속지에서는 기본 검정 잉크를 흰색으로 보여 준다.
// 저장하는 색은 그대로라, 질감을 바꿔도 쓴 것이 사라지지 않는다.

export const INK = '#2b2b2b';
export const NIGHT_INK = '#f4f4f4';

export const inkFor = (color: string, night: boolean) => (night && color.toLowerCase() === INK ? NIGHT_INK : color);
