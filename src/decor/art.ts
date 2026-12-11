// 직접 그린 기본 스티커. 100×100 안에 path로만 그린다. 장(章)마다 8개.
export interface Shape {
  d?: string;
  fill?: string;
  stroke?: string;
  width?: number;
  /** 글자 스티커 */
  text?: string;
  x?: number;
  y?: number;
  size?: number;
  opacity?: number;
}

export interface Art {
  id: string;
  name: string;
  shapes: Shape[];
  /** 흰 테두리와 그림자 없이(도장·낙서·압화) */
  flat?: boolean;
  /** 그림 파일로 된 스티커의 주소 */
  image?: string;
  /** 처음 붙일 때의 크기 배수 */
  scale?: number;
}

export interface ArtPage {
  title: string;
  arts: Art[];
}

export const INK = '#4a3f3a';

export const circle = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`;
export const oval = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`;
export const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
export const star = (cx: number, cy: number, outer: number, inner: number, points = 5) =>
  'M' +
  Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (i * Math.PI) / points - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join('L') +
  'Z';
export const heart = 'M50 86C20 66 8 50 10 34C12 20 24 13 35 16C43 18 48 24 50 30C52 24 57 18 65 16C76 13 88 20 90 34C92 50 80 66 50 86Z';

export const fill = (d: string, color: string): Shape => ({ d, fill: color });
export const line = (d: string, color = INK, width = 4): Shape => ({ d, stroke: color, width });
export const text = (value: string, y: number, size: number, color = INK): Shape => ({ text: value, x: 50, y, size, fill: color });

const eyes = (y: number, gap = 14) => [fill(circle(50 - gap, y, 4), INK), fill(circle(50 + gap, y, 4), INK)];
const cheeks = (y: number, gap = 24) => [fill(oval(50 - gap, y, 6, 4), '#ff9d9d'), fill(oval(50 + gap, y, 6, 4), '#ff9d9d')];
const smile = (y: number) => line(`M42 ${y}q8 8 16 0`);

const face = (...extra: Shape[]) => [fill(circle(50, 50, 40), '#ffd966'), ...extra];
const animal = (color: string, ears: Shape[], ...extra: Shape[]) => [...ears, fill(oval(50, 56, 36, 32), color), ...eyes(52), ...cheeks(64), ...extra];
const label = (word: string, color: string, size = 22) => [fill(box(6, 32, 88, 36, 18), color), text(word, 58, size, '#fff')];

export const a = (id: string, name: string, shapes: Shape[]): Art => ({ id, name, shapes });

export const ART_PAGES: ArtPage[] = [
  {
    title: '날씨',
    arts: [
      a('sun', '해', [
        line('M50 6v14M50 80v14M6 50h14M80 50h14M19 19l10 10M71 71l10 10M81 19l-10 10M29 71l-10 10', '#ffb53c', 6),
        fill(circle(50, 50, 22), '#ffcf4d'),
        ...eyes(46, 8),
        smile(55),
      ]),
      a('cloud', '구름', [fill('M24 72a17 17 0 0 1 2-34a24 24 0 0 1 46-4a19 19 0 0 1 4 38Z', '#bfe3fb'), ...eyes(55, 11), smile(62)]),
      a('rain', '비', [fill('M24 58a16 16 0 0 1 2-32a23 23 0 0 1 44-4a18 18 0 0 1 4 36Z', '#a9c7e8'), line('M32 68l-5 14M52 68l-5 18M72 68l-5 14', '#5aa0e0', 6)]),
      a('umbrella', '우산', [fill('M10 50C12 26 30 12 50 12s38 14 40 38q-10-9-20 0q-10-9-20 0q-10-9-20 0q-10-9-20 0Z', '#ff9ec0'), line('M50 50v30a8 8 0 0 1-16 0', INK, 5)]),
      a('snow', '눈사람', [fill(circle(50, 68, 24), '#eef7ff'), fill(circle(50, 34, 18), '#eef7ff'), ...eyes(31, 7), fill('M50 36l14 4l-14 3Z', '#ff9a3c'), fill(box(32, 46, 36, 8, 4), '#e8646a'), fill(box(38, 8, 24, 14, 3), INK)]),
      a('moon', '달', [fill('M62 10a40 40 0 1 0 28 62a34 34 0 0 1-28-62Z', '#ffe27a'), line('M38 48q5-5 10 0'), line('M40 62q6 5 12 1')]),
      a('rainbow', '무지개', [line('M12 72a38 38 0 0 1 76 0', '#ff8a8a', 9), line('M21 72a29 29 0 0 1 58 0', '#ffcf4d', 9), line('M30 72a20 20 0 0 1 40 0', '#8fd18f', 9), line('M39 72a11 11 0 0 1 22 0', '#7ec8ff', 9)]),
      a('twinkle', '반짝별', [fill(star(50, 52, 40, 18), '#ffd84d'), ...eyes(50, 8), smile(59)]),
    ],
  },
  {
    title: '기분',
    arts: [
      a('happy', '좋음', face(...eyes(44), ...cheeks(58), line('M36 58q14 16 28 0'))),
      a('wink', '윙크', face(fill(circle(36, 44, 4), INK), line('M58 44q6-6 12 0'), ...cheeks(58), smile(62))),
      a('love', '설렘', face(fill('M36 52c-14-9-10-20 0-13c10-7 14 4 0 13ZM64 52c-14-9-10-20 0-13c10-7 14 4 0 13Z', '#ef5d74'), line('M38 64q12 12 24 0'))),
      a('sad', '슬픔', face(...eyes(44), line('M38 70q12-12 24 0'), fill('M32 52q-7 12 0 14q7-2 0-14Z', '#6fb7f0'))),
      a('angry', '화남', face(line('M28 36l14 7M72 36l-14 7'), ...eyes(49), line('M38 70q12-8 24 0'))),
      a('sleepy', '졸림', face(line('M30 46h12M58 46h12'), fill(circle(50, 66, 6), INK), text('z', 26, 22, '#6a7fc8'))),
      a('surprise', '놀람', face(fill(circle(36, 42, 6), INK), fill(circle(64, 42, 6), INK), fill(oval(50, 66, 8, 11), INK))),
      a('cool', '뿌듯', face(fill(box(22, 36, 24, 15, 7), INK), fill(box(54, 36, 24, 15, 7), INK), line('M46 42h8'), line('M38 64q12 10 24 0'))),
    ],
  },
  {
    title: '음식',
    arts: [
      a('coffee', '커피', [line('M72 46a13 13 0 0 1 0 26', '#c98f6b', 7), fill('M18 38h56v26a24 22 0 0 1-56 0Z', '#c98f6b'), line('M34 28q-7-8 0-16M50 28q-7-8 0-16', '#b9a89c'), ...eyes(55, 10), smile(63)]),
      a('cake', '케이크', [fill(box(16, 50, 68, 36, 6), '#ffe0b8'), fill('M16 56v-8a8 8 0 0 1 8-8h52a8 8 0 0 1 8 8v8q-8 10-17 0q-8 10-17 0q-9 10-17 0q-9 10-17 0Z', '#ff9ec0'), line('M50 40v-16', '#7ec8ff', 6), fill('M50 8q10 12 0 17q-10-5 0-17Z', '#ffb53c')]),
      a('strawberry', '딸기', [fill('M50 90C24 76 12 54 18 40c7-14 22-8 32-6c10-2 25-8 32 6c6 14-6 36-32 50Z', '#f0606d'), fill('M26 30l16 2l8-18l8 18l16-2l-12 14H38Z', '#69b86b'), fill(circle(36, 52, 3) + circle(52, 60, 3) + circle(66, 50, 3) + circle(46, 74, 3), '#ffe9a8')]),
      a('apple', '사과', [fill('M50 34c14-12 36-4 36 18c0 20-14 38-26 38c-5 0-6-3-10-3s-5 3-10 3c-12 0-26-18-26-38c0-22 22-30 36-18Z', '#ff7a6b'), line('M50 32q0-14 8-20', '#8a5a3c', 5), fill('M52 22q14-16 26-6q-10 14-26 6Z', '#7cc47c')]),
      a('bread', '식빵', [fill('M18 44c-14-6-6-30 32-30s46 24 32 30v38a8 8 0 0 1-8 8H26a8 8 0 0 1-8-8Z', '#e7a95c'), fill('M26 44c-8-6-2-22 24-22s32 16 24 22v36a4 4 0 0 1-4 4H30a4 4 0 0 1-4-4Z', '#fbe3b0'), ...eyes(52, 11), ...cheeks(63, 19), smile(63)]),
      a('icecream', '아이스크림', [fill('M30 52h40L50 94Z', '#e8b56d'), line('M37 60l22 18M62 60L40 80', '#c98f4c', 3), fill(circle(50, 36, 26), '#ffc1d6'), ...eyes(34, 9), smile(43)]),
      a('cherry', '체리', [line('M32 62q4-34 36-50M68 66q-6-30 0-54', '#6aa860', 5), fill(circle(30, 70, 18), '#e8505b'), fill(circle(68, 74, 18), '#d93f4c'), fill(circle(24, 64, 4) + circle(62, 68, 4), '#ffd5d9')]),
      a('boba', '버블티', [line('M60 8l-8 30', '#ff9ec0', 8), fill('M24 32h52l-7 56a6 6 0 0 1-6 5H37a6 6 0 0 1-6-5Z', '#f3d3a7'), fill(box(20, 26, 60, 10, 5), '#d99a66'), fill(circle(38, 78, 5) + circle(50, 82, 5) + circle(62, 78, 5) + circle(44, 68, 5) + circle(58, 68, 5), INK)]),
    ],
  },
  {
    title: '꽃과 풀',
    arts: [
      a('tulip', '튤립', [line('M50 56v36', '#5fae62', 6), fill('M50 80q-24 0-28-22q24 0 28 22ZM50 74q22-2 26-22q-22 2-26 22Z', '#82c67f'), fill('M28 18l12 12l10-18l10 18l12-12v22a22 20 0 0 1-44 0Z', '#ff8fa8')]),
      a('daisy', '데이지', [fill([0, 1, 2, 3, 4, 5, 6, 7].map((i) => circle(50 + 26 * Math.cos((i * Math.PI) / 4), 50 + 26 * Math.sin((i * Math.PI) / 4), 14)).join(''), '#ffffff'), line([0, 1, 2, 3, 4, 5, 6, 7].map((i) => circle(50 + 26 * Math.cos((i * Math.PI) / 4), 50 + 26 * Math.sin((i * Math.PI) / 4), 14)).join(''), '#d9d2c8', 2), fill(circle(50, 50, 17), '#ffcf4d')]),
      a('leaf', '잎사귀', [fill('M16 84C10 40 40 10 88 14c4 48-26 76-72 70Z', '#7fc58a'), line('M16 84C36 62 52 46 74 28', '#4f9a5c', 4), line('M36 64v-18M36 64h18M52 48V32M52 48h16', '#4f9a5c', 3)]),
      a('clover', '네잎클로버', [line('M50 52q4 24 18 40', '#4f9a5c', 6), fill([[0, 0], [90, 0], [180, 0], [270, 0]].map(([deg]) => {
        const r = (deg * Math.PI) / 180;
        const at = (x: number, y: number) => `${(50 + x * Math.cos(r) - y * Math.sin(r)).toFixed(1)} ${(50 + x * Math.sin(r) + y * Math.cos(r)).toFixed(1)}`;
        return `M${at(0, 0)}C${at(-30, -14)} ${at(-22, -46)} ${at(0, -30)}C${at(22, -46)} ${at(30, -14)} ${at(0, 0)}Z`;
      }).join(''), '#6fbf73')]),
      a('sunflower', '해바라기', [fill(star(50, 50, 44, 30, 12), '#ffc93c'), fill(circle(50, 50, 22), '#8a5a3c'), ...eyes(47, 8), line('M43 56q7 6 14 0', '#fff', 3)]),
      a('cactus', '선인장', [fill(box(38, 14, 24, 60, 12) + box(14, 34, 18, 28, 9) + box(68, 26, 18, 32, 9) + box(22, 52, 24, 12, 6) + box(54, 46, 24, 12, 6), '#6fbf8a'), fill('M26 72h48l-7 22H33Z', '#d98b62'), ...eyes(40, 6), smile(48)]),
      a('mushroom', '버섯', [fill(box(36, 50, 28, 40, 12), '#fbe8c8'), fill('M10 56C10 28 28 12 50 12s40 16 40 44Z', '#ef6a5f'), fill(circle(30, 38, 8) + circle(56, 26, 7) + circle(72, 44, 8), '#fff'), ...eyes(66, 7), smile(74)]),
      a('sprout', '새싹', [line('M50 80V46', '#5fae62', 6), fill('M50 50C46 26 26 20 12 26c4 20 22 30 38 24ZM50 46C52 24 70 14 90 20c-4 22-22 32-40 26Z', '#8fd07f'), fill('M20 90q30-22 60 0Z', '#b58563')]),
    ],
  },
  {
    title: '꾸밈',
    arts: [
      a('heart', '하트', [fill(heart, '#ff7f9c'), line('M22 36q2-12 14-13', '#ffd2dc', 6)]),
      a('hearts', '두 하트', [fill('M36 78C12 62 6 46 10 36c5-11 20-11 26 2c6-13 21-13 26-2c4 10-2 26-26 42Z', '#ff9ec0'), fill('M68 52C52 42 48 30 50 24c4-8 14-8 18 2c4-10 14-10 18-2c2 6-2 18-18 28Z', '#ef5d74')]),
      a('star', '별', [fill(star(50, 52, 44, 20), '#ffd84d'), line('M42 30l4-10', '#fff2b8', 5)]),
      a('sparkle', '반짝', [fill('M40 12q6 26 32 32q-26 6-32 32q-6-26-32-32q26-6 32-32ZM76 56q3 13 16 16q-13 3-16 16q-3-13-16-16q13-3 16-16Z', '#ffcf4d')]),
      a('ribbon', '리본', [fill('M48 46C28 22 8 24 10 44s18 26 38 8ZM52 46c20-24 40-22 38-2s-18 26-38 8Z', '#ff9ec0'), fill('M46 52L28 90l14-4l8 8l6-38ZM54 52l18 38l-14-4l-8 8l-6-38Z', '#ff86ae'), fill(circle(50, 48, 10), '#ef6a92')]),
      a('bubble', '말풍선', [fill('M50 14c24 0 42 13 42 31S74 76 50 76q-6 0-12-1L18 90l6-20C13 64 8 55 8 45c0-18 18-31 42-31Z', '#ffffff'), line('M50 14c24 0 42 13 42 31S74 76 50 76q-6 0-12-1L18 90l6-20C13 64 8 55 8 45c0-18 18-31 42-31Z'), fill(circle(32, 45, 5) + circle(50, 45, 5) + circle(68, 45, 5), INK)]),
      a('pin', '압정', [line('M50 60v32', '#9aa3ad', 5), fill(box(30, 12, 40, 12, 5), '#e8646a'), fill('M36 24h28l6 30H30Z', '#f2828a'), fill(box(22, 52, 56, 12, 6), '#e8646a')]),
      a('crown', '왕관', [fill('M12 30l20 18l18-32l18 32l20-18l-8 50H20Z', '#ffcf4d'), fill(circle(12, 28, 6) + circle(50, 14, 6) + circle(88, 28, 6), '#ffb53c'), fill(circle(50, 62, 7), '#ef5d74')]),
    ],
  },
  {
    title: '메모',
    arts: [
      a('todo', 'TO DO', label('TO DO', '#7ec8ff')),
      a('memo', 'MEMO', label('MEMO', '#ffab91')),
      a('dday', 'D-DAY', label('D-DAY', '#ef5d74')),
      a('good', 'GOOD', label('GOOD!', '#6fbf73')),
      a('birthday', '생일', label('생일', '#c39be8', 24)),
      a('pay', '월급날', label('월급날', '#f2b13c', 24)),
      a('done', '완료', [fill(circle(50, 50, 40), '#6fbf73'), line('M30 52l14 14l28-32', '#fff', 10)]),
      a('important', '중요', [fill(circle(50, 50, 40), '#ef5d74'), line('M50 26v30', '#fff', 11), fill(circle(50, 72, 7), '#fff')]),
    ],
  },
  {
    title: '동물',
    arts: [
      a('cat', '고양이', animal('#ffd9a8', [fill('M18 46L20 12l26 20ZM82 46L80 12L54 32Z', '#ffd9a8')], fill('M46 60h8l-4 5Z', '#ef6a92'), line('M12 56l16 4M12 68l16-3M88 56l-16 4M88 68l-16-3', INK, 2))),
      a('dog', '강아지', animal('#f3dcc0', [fill(oval(18, 48, 12, 24) + oval(82, 48, 12, 24), '#b58563')], fill(oval(50, 62, 7, 5), INK), line('M50 66v6q-7 6-12 0M50 72q7 6 12 0', INK, 3))),
      a('bear', '곰', animal('#c99a72', [fill(circle(24, 30, 14) + circle(76, 30, 14), '#c99a72')], fill(oval(50, 66, 14, 11), '#f3dcc0'), fill(oval(50, 61, 6, 4), INK))),
      a('rabbit', '토끼', animal('#ffffff', [fill(oval(34, 24, 10, 24) + oval(66, 24, 10, 24), '#ffffff'), line(oval(34, 24, 10, 24) + oval(66, 24, 10, 24), '#d9d2c8', 2), fill(oval(34, 24, 4, 16) + oval(66, 24, 4, 16), '#ffc1d6')], line(oval(50, 56, 36, 32), '#d9d2c8', 2), smile(62))),
      a('chick', '병아리', [fill(circle(50, 54, 36), '#ffe066'), fill('M44 18q6-12 12 0q-6-4-12 0Z', '#ffc93c'), ...eyes(46), ...cheeks(58), fill('M42 56h16l-8 11Z', '#ff9a3c')]),
      a('panda', '판다', animal('#ffffff', [fill(circle(22, 28, 14) + circle(78, 28, 14), INK)], line(oval(50, 56, 36, 32), '#d9d2c8', 2), fill(oval(36, 52, 10, 12) + oval(64, 52, 10, 12), INK), fill(circle(37, 51, 4) + circle(63, 51, 4), '#fff'), fill(oval(50, 66, 6, 4), INK))),
      a('frog', '개구리', [fill(circle(28, 32, 17) + circle(72, 32, 17), '#8fd07f'), fill(oval(50, 60, 40, 30), '#8fd07f'), fill(circle(28, 32, 8) + circle(72, 32, 8), '#fff'), fill(circle(28, 33, 4) + circle(72, 33, 4), INK), ...cheeks(64, 26), line('M32 66q18 14 36 0')]),
      a('pig', '돼지', animal('#ffc1cc', [fill('M18 40L22 14l22 16ZM82 40L78 14L56 30Z', '#ffa9ba')], fill(oval(50, 66, 13, 9), '#ff9fb1'), fill(circle(45, 66, 3) + circle(55, 66, 3), INK))),
    ],
  },
  {
    title: '일상',
    arts: [
      a('gift', '선물', [fill(box(16, 40, 68, 50, 6), '#7ec8ff'), fill(box(10, 30, 80, 18, 5), '#a8dbff'), fill(box(43, 30, 14, 60, 2), '#ff8fa8'), line('M50 30C30 28 28 8 40 10s10 20 10 20s-2-18 10-20s10 18-10 20', '#ff8fa8', 6)]),
      a('book', '책', [fill('M10 20q22-8 40 6q18-14 40-6v62q-22-8-40 6q-18-14-40-6Z', '#a9c7e8'), fill('M16 26q18-4 31 7v48q-14-9-31-7ZM84 26q-18-4-31 7v48q14-9 31-7Z', '#fffdf5'), line('M24 40l16 4M24 52l16 4M60 44l16-4M60 56l16-4', '#c9c0b0', 3)]),
      a('music', '음악', [line('M38 72V22l42-10v50', '#8a6fd1', 8), line('M38 34l42-10', '#8a6fd1', 8), fill(oval(26, 74, 14, 11) + oval(68, 64, 14, 11), '#8a6fd1')]),
      a('plane', '여행', [fill('M92 12L8 46l28 12l8 28l14-18l22 12Z', '#7ec8ff'), fill('M36 58l56-46l-44 52l-4 22Z', '#4f9fe0')]),
      a('house', '집', [fill(box(20, 46, 60, 44, 4), '#ffe0b8'), fill('M8 52L50 12l42 40Z', '#ef6a5f'), fill(box(42, 62, 18, 28, 3), '#8a5a3c'), fill(box(26, 56, 11, 11, 2) + box(65, 56, 11, 11, 2), '#7ec8ff')]),
      a('paw', '발자국', [fill(oval(50, 66, 24, 20) + oval(20, 44, 11, 14) + oval(40, 24, 11, 14) + oval(62, 24, 11, 14) + oval(82, 44, 11, 14), '#b58563')]),
      a('balloon', '풍선', [line('M50 66q-12 12 0 18t-2 12', '#8f867c', 3), fill(oval(50, 36, 28, 32), '#ff8a8a'), fill('M44 74l6-8l6 8Z', '#ef6a6a'), line('M34 28q4-12 14-14', '#ffc9c9', 6)]),
      a('camera', '카메라', [fill(box(8, 28, 84, 56, 10), '#b9c4cf'), fill(box(30, 18, 30, 14, 4), '#8f9aa6'), fill(circle(50, 56, 21), '#4a3f3a'), fill(circle(50, 56, 12), '#7ec8ff'), fill(circle(79, 40, 5), '#ef5d74')]),
    ],
  },
];
