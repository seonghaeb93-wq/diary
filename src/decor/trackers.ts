// 붙인 뒤 위에 펜으로 체크해 쓰는 기록 칸. 100×100 안에 그린다.
import { a, box, circle, fill, line, oval, type Art, type ArtPage, type Shape } from './art';

const TEXT = '#6b6056';
const RULE = '#c9c0b2';
const word = (value: string, x: number, y: number, size: number, color = TEXT): Shape => ({ text: value, x, y, size, fill: color });

const paper = (color = '#fffdf8') => [fill(box(3, 3, 94, 94, 6), color), line(box(3, 3, 94, 94, 6), RULE, 0.8)];
const head = (title: string, color: string) => [fill(box(8, 7, 84, 13, 4), color), word(title, 50, 17, 9, '#ffffff')];

/** 붙이면 글씨를 쓸 수 있게 크게 */
const sheet = (id: string, name: string, shapes: Shape[], scale = 3.4): Art => ({ ...a(id, name, shapes), scale });

const cells = (cols: number, rows: number, x: number, y: number, w: number, h: number, count = cols * rows) =>
  Array.from({ length: count }, (_, i) => box(x + (i % cols) * w, y + Math.floor(i / cols) * h, w - 1, h - 1, 1)).join('');
const days = (cols: number, x: number, y: number, w: number, h: number) =>
  Array.from({ length: 31 }, (_, i) => word(String(i + 1), x + (i % cols) * w + 3.4, y + Math.floor(i / cols) * h + 4.6, 3.4, '#b3aa9d'));
const rows = (x1: number, x2: number, y: number, gap: number, count: number) =>
  Array.from({ length: count }, (_, i) => `M${x1} ${y + i * gap}H${x2}`).join('');

const habit = sheet('k-habit', '해빗 트래커', [
  ...paper(),
  ...head('HABIT TRACKER', '#9fc7a6'),
  ...['일', '월', '화', '수', '목', '금', '토'].map((day, i) => word(day, 41 + i * 8, 28, 5)),
  line(rows(8, 92, 31, 12, 6), RULE, 0.6),
  line(cells(7, 5, 37.5, 33, 8, 12), RULE, 0.6),
]);

/** 31칸을 칠하는 기록표 */
const month31 = (id: string, title: string, color: string, paperColor: string) =>
  sheet(id, title, [...paper(paperColor), ...head(title, color), line(cells(7, 5, 8, 26, 12, 13, 31), RULE, 0.7), ...days(7, 8, 26, 12, 13)]);
/** 네모 칸에 표시하며 적는 목록 */
const todoList = (id: string, title: string, color: string, paperColor: string) =>
  sheet(id, title, [
    ...paper(paperColor),
    ...head(title, color),
    line([29, 40, 51, 62, 73, 84].map((y) => box(11, y, 6, 6, 1)).join(''), color, 0.9),
    line([35, 46, 57, 68, 79, 90].map((y) => `M22 ${y}h68`).join(''), RULE, 0.7),
  ]);

const CHECKS = (
  [
    ['gym', '운동', '#f2933c'], ['study', '공부', '#8186c9'],
    ['pill', '약 먹기', '#e8788f'], ['vita', '영양제', '#f2b13c'], ['clean', '청소', '#7fbfb0'], ['save', '저축', '#c9a25a'],
    ['diet', '식단 조절', '#9fc77a'], ['sleep', '일찍 자기', '#7a86b8'], ['plant', '식물 물주기', '#5fae62'], ['walk', '만보 걷기', '#ef8a6b'],
    ['stretch', '스트레칭', '#d07ac0'], ['diary', '일기 쓰기', '#b58563'], ['skin', '피부 관리', '#ffaec6'], ['nosugar', '단것 끊기', '#d9534f'],
    ['coffee', '커피 줄이기', '#a8754c'], ['early', '아침 기상', '#e0b030'], ['nospend', '무지출', '#6f9a8a'],
  ] as const
).map(([id, title, color], i) => month31(`k-c-${id}`, title, color, ['#fffdf6', '#fff5f7', '#f4f9ff', '#f5faf2'][i % 4]));

const LISTS = (
  [
    ['todo', '오늘 할 일', '#8fb8de'], ['shop', '장보기', '#8dbb7a'], ['movie', '볼 영화', '#8186c9'], ['book', '읽을 책', '#b58563'],
    ['food', '맛집', '#ef8a6b'], ['bucket', '버킷리스트', '#d07ac0'], ['thanks', '감사 일기', '#f2b13c'], ['school', '준비물', '#7fbfb0'],
    ['gift', '선물 목록', '#e8788f'], ['bill', '낼 돈', '#6f9a8a'], ['house', '집안일', '#a8a05a'], ['pack', '챙길 것', '#7fae8a'],
    ['idea', '아이디어', '#e0b030'], ['music', '플레이리스트', '#a88ae0'], ['date', '기념일', '#ff8fa8'], ['call', '연락할 곳', '#5fa8c8'],
    ['next', '다음 달', '#9ab0c8'],
  ] as const
).map(([id, title, color], i) => todoList(`k-l-${id}`, title, color, ['#fffdf6', '#fff5f7', '#f4f9ff', '#f5faf2'][i % 4]));

export const TRACKERS: ArtPage[] = [
  {
    title: '트래커',
    arts: [
      habit,
      sheet('k-month', '한 달 체크', [...paper(), ...head('31 DAYS', '#8fb8de'), line(cells(7, 5, 8, 26, 12, 13, 31), RULE, 0.7), ...days(7, 8, 26, 12, 13)]),
      sheet('k-mood', '무드 픽셀', [
        ...paper(),
        ...head('MOOD', '#e8a0b4'),
        line(cells(7, 5, 8, 24, 12, 12, 31), RULE, 0.7),
        ...days(7, 8, 24, 12, 12),
        fill(circle(14, 89, 3.5), '#ffd45c'),
        fill(circle(32, 89, 3.5), '#9fd8a0'),
        fill(circle(50, 89, 3.5), '#8fc6ee'),
        fill(circle(68, 89, 3.5), '#c6a8e6'),
        fill(circle(86, 89, 3.5), '#f29191'),
      ]),
      sheet(
        'k-water',
        '물 마시기',
        [
          ...paper('#f2f9ff'),
          ...head('WATER', '#7ec3ea'),
          line(Array.from({ length: 8 }, (_, i) => `M${14 + (i % 4) * 20} ${28 + Math.floor(i / 4) * 32}h13l-2 24h-9Z`).join(''), '#5aa6d6', 1.4),
        ],
        2.4,
      ),
      sheet('k-todo', '할 일', [...paper(), ...head('TO DO', '#f2b479'), line(cells(1, 6, 10, 26, 8, 11.5), '#a89e8f', 0.9), line(rows(22, 90, 33, 11.5, 6), RULE, 0.7)]),
      sheet(
        'k-dday',
        '디데이',
        [...paper('#fff6d9'), ...head('D-DAY', '#e8788f'), word('D -', 28, 55, 22, '#e8606f'), line('M46 58H88', RULE, 1), word('날짜', 18, 80, 8), line('M30 82H88', RULE, 1)],
        2.4,
      ),
      sheet('k-time', '하루 시간표', [
        ...paper(),
        ...head('TIME TABLE', '#a99bd6'),
        ...Array.from({ length: 8 }, (_, i) => word(String(7 + i * 2).padStart(2, '0'), 16, 29 + i * 8.6, 5.5)),
        line(rows(8, 92, 31.5, 8.6, 8), RULE, 0.6),
        line('M25 22V93', RULE, 0.8),
      ]),
      sheet('k-books', '독서 기록', [
        ...paper(),
        ...head('BOOKS', '#b98f6a'),
        line(Array.from({ length: 8 }, (_, i) => box(11 + i * 10, 26 + (i % 3) * 4, 9, 56 - (i % 3) * 4, 1)).join(''), '#8a6a4a', 0.9),
        fill(box(8, 83, 84, 4, 1), '#c9a27a'),
      ]),
      ...CHECKS,
    ],
  },
  {
    title: '계획',
    arts: [
      sheet('k-money', '가계부', [...paper(), ...head('MONEY', '#8dbb7a'), word('날짜', 18, 28, 5.5), word('내용', 46, 28, 5.5), word('금액', 78, 28, 5.5), line(rows(8, 92, 31, 10, 7), RULE, 0.7), line('M29 22V91M64 22V91', RULE, 0.7)]),
      sheet('k-goal', '이달의 목표', [...paper('#fff3ef'), ...head('이달의 목표', '#ef9a86'), fill([36, 56, 76].map((y) => circle(15, y, 5)).join(''), '#ffd0c4'), word('1', 15, 38.5, 7), word('2', 15, 58.5, 7), word('3', 15, 78.5, 7), line(rows(24, 90, 41, 20, 3), RULE, 0.9)]),
      sheet('k-wish', '위시리스트', [...paper(), ...head('WISH LIST', '#e7a6c8'), fill(Array.from({ length: 6 }, (_, i) => `M13 ${31 + i * 11}c-4-5 1-9 2-4c1-5 6-1 2 4l-2 2Z`).join(''), '#f2a0b8'), line(rows(22, 90, 35, 11, 6), RULE, 0.7)]),
      sheet('k-week', '주간 계획', [...paper(), ...head('WEEKLY', '#87b7b3'), ...['월', '화', '수', '목', '금', '토', '일'].map((day, i) => word(day, 15, 29 + i * 10, 6)), line(rows(8, 92, 32, 10, 6), RULE, 0.7), line('M23 22V93', RULE, 0.8)]),
      sheet('k-trip', '여행 짐', [...paper('#f2f7ee'), ...head('PACKING', '#7fae8a'), line(Array.from({ length: 12 }, (_, i) => box(10 + (i % 2) * 42, 27 + Math.floor(i / 2) * 11, 6, 6, 1)).join(''), '#8a9a86', 0.9), line(Array.from({ length: 12 }, (_, i) => `M${19 + (i % 2) * 42} ${34 + Math.floor(i / 2) * 11}h29`).join(''), RULE, 0.7)]),
      sheet('k-sleep', '수면 기록', [...paper('#f1f0fb'), ...head('SLEEP', '#8186c9'), ...days(7, 8, 24, 12, 13), line(rows(8, 92, 37, 13, 5), RULE, 0.7)]),
      sheet('k-meal', '식단', [...paper('#fffaf0'), ...head('MEAL', '#e3a75a'), word('아침', 18, 36, 6), word('점심', 18, 57, 6), word('저녁', 18, 78, 6), line('M8 45H92M8 66H92M30 22V93', RULE, 0.8)], 2.8),
      sheet('k-photo', '네 컷 칸', [fill(box(18, 3, 64, 94, 3), '#3f3a37'), fill([9, 30, 51, 72].map((y) => box(23, y, 54, 19, 1)).join(''), '#f4f0e8'), fill(oval(50, 93, 3, 1.5), '#8d857a')], 3),
      // 목록 모양은 모두 비슷해서 하나만 둔다.
      LISTS[0],
    ],
  },
];

/** 스티커북에서는 뺐지만 이미 붙인 것은 계속 보여야 하는 그림 */
export const RETIRED = LISTS.slice(1);
