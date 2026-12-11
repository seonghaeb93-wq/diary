// 누끼: 사진에서 배경을 지우고, 떨어져 있는 그림마다 하나씩 나눈다. 화소만 다뤄 따로 검사할 수 있다.

export interface Piece {
  x: number;
  y: number;
  width: number;
  height: number;
  /** 상자 안의 화소 중 이 조각에 속하는 것이 1 */
  alpha: Uint8Array;
}

/** 한 번에 만드는 스티커 수의 한도 */
export const MAX_PIECES = 120;

/**
 * 배경인 화소를 1로. 이미 투명한 그림은 투명한 곳이 배경이고,
 * 아니면 가장자리 색을 배경색으로 보고 가장자리에서 이어진 비슷한 색을 지운다.
 * tolerance는 0~100
 */
export function backgroundMask(data: Uint8ClampedArray, width: number, height: number, tolerance: number): Uint8Array {
  const total = width * height;
  const border: number[] = [];
  for (let x = 0; x < width; x++) border.push(x, total - width + x);
  for (let y = 1; y < height - 1; y++) border.push(y * width, y * width + width - 1);

  const mask = new Uint8Array(total);
  if (border.filter((i) => data[i * 4 + 3] < 16).length > border.length * 0.1) {
    for (let i = 0; i < total; i++) mask[i] = data[i * 4 + 3] < 16 ? 1 : 0;
    return mask;
  }

  const middle = (channel: number) => border.map((i) => data[i * 4 + channel]).sort((a, b) => a - b)[border.length >> 1];
  const [r, g, b] = [middle(0), middle(1), middle(2)];
  const limit = (6 + tolerance * 1.4) ** 2;
  const near = (i: number) => (data[i * 4] - r) ** 2 + (data[i * 4 + 1] - g) ** 2 + (data[i * 4 + 2] - b) ** 2 <= limit;

  const stack = new Int32Array(total);
  let size = 0;
  const visit = (i: number) => {
    if (!mask[i] && near(i)) {
      mask[i] = 1;
      stack[size++] = i;
    }
  };
  border.forEach(visit);
  while (size) {
    const i = stack[--size];
    const x = i % width;
    if (x > 0) visit(i - 1);
    if (x < width - 1) visit(i + 1);
    if (i >= width) visit(i - width);
    if (i < total - width) visit(i + width);
  }
  return mask;
}

/** 글자처럼 조금 떨어진 부분이 한 스티커가 되도록 radius만큼 부풀린다 */
function grow(mask: Uint8Array, width: number, height: number, radius: number): Uint8Array {
  const pass = (from: Uint8Array, lines: number, length: number, at: (line: number, i: number) => number) => {
    const out = new Uint8Array(from.length);
    for (let line = 0; line < lines; line++) {
      let left = -Infinity;
      for (let i = 0; i < length; i++) {
        if (from[at(line, i)]) left = i;
        if (i - left <= radius) out[at(line, i)] = 1;
      }
      let right = Infinity;
      for (let i = length - 1; i >= 0; i--) {
        if (from[at(line, i)]) right = i;
        if (right - i <= radius) out[at(line, i)] = 1;
      }
    }
    return out;
  };
  const sideways = pass(mask, height, width, (y, x) => y * width + x);
  return pass(sideways, width, height, (x, y) => y * width + x);
}

/** 종이 가장자리 선처럼 가늘고 긴 것은 그림이 아니다 */
const isSliver = (box: { left: number; top: number; right: number; bottom: number }) => {
  const [w, h] = [box.right - box.left + 1, box.bottom - box.top + 1];
  return Math.min(w, h) < 6 || Math.min(w, h) / Math.max(w, h) < 0.04;
};

/** 배경이 아닌 덩어리들. 위에서 아래, 왼쪽에서 오른쪽 순서 */
export function findPieces(background: Uint8Array, width: number, height: number): Piece[] {
  const total = width * height;
  const solid = new Uint8Array(total);
  for (let i = 0; i < total; i++) solid[i] = background[i] ? 0 : 1;
  const grown = grow(solid, width, height, Math.round(Math.max(width, height) * 0.0018));

  const label = new Int32Array(total);
  const stack = new Int32Array(total);
  const boxes: { id: number; area: number; left: number; top: number; right: number; bottom: number }[] = [];
  for (let start = 0; start < total; start++) {
    if (!grown[start] || label[start]) continue;
    const box = { id: boxes.length + 1, area: 0, left: width, top: height, right: -1, bottom: -1 };
    let size = 0;
    const visit = (i: number) => {
      if (grown[i] && !label[i]) {
        label[i] = box.id;
        stack[size++] = i;
      }
    };
    visit(start);
    while (size) {
      const i = stack[--size];
      const [x, y] = [i % width, Math.floor(i / width)];
      if (solid[i]) {
        box.area++;
        box.left = Math.min(box.left, x);
        box.right = Math.max(box.right, x);
        box.top = Math.min(box.top, y);
        box.bottom = Math.max(box.bottom, y);
      }
      if (x > 0) visit(i - 1);
      if (x < width - 1) visit(i + 1);
      if (y > 0) visit(i - width);
      if (y < height - 1) visit(i + width);
    }
    boxes.push(box);
  }

  // 먼지처럼 작은 것은 버린다.
  const smallest = Math.max(40, total * 0.0008);
  const kept = boxes
    .filter((box) => box.area >= smallest && !isSliver(box))
    .sort((a, b) => b.area - a.area)
    .slice(0, MAX_PIECES);
  // 높이가 겹치면 같은 줄로 본다.
  kept.sort((a, b) => {
    const sameRow = (a.top + a.bottom) / 2 < b.bottom && (b.top + b.bottom) / 2 < a.bottom;
    return sameRow ? a.left - b.left : a.top - b.top;
  });

  return kept.map((box) => {
    const [w, h] = [box.right - box.left + 1, box.bottom - box.top + 1];
    const alpha = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (box.top + y) * width + box.left + x;
        if (solid[i] && label[i] === box.id) alpha[y * w + x] = 1;
      }
    }
    return { x: box.left, y: box.top, width: w, height: h, alpha };
  });
}

/**
 * 스티커를 모아 둔 장처럼, 바깥 테두리 안에 다시 바탕 종이가 있으면
 * 거의 전체를 차지하는 덩어리가 나온다. 그 안쪽 색을 배경으로 삼아 한 번 더 나눈다.
 */
export function cutSheet(data: Uint8ClampedArray, width: number, height: number, tolerance: number, depth = 2): Piece[] {
  const pieces = findPieces(backgroundMask(data, width, height, tolerance), width, height);
  if (!depth) return pieces;
  return pieces.flatMap((piece) => {
    if (piece.width * piece.height < width * height * 0.5) return [piece];
    const inner = new Uint8ClampedArray(piece.width * piece.height * 4);
    for (let y = 0; y < piece.height; y++) {
      const from = ((piece.y + y) * width + piece.x) * 4;
      inner.set(data.subarray(from, from + piece.width * 4), y * piece.width * 4);
    }
    // 덩어리 바깥의 모서리는 안쪽 바탕과 같게 보이도록 투명 대신 그대로 둔다.
    const parts = cutSheet(inner, piece.width, piece.height, tolerance, depth - 1);
    // 서너 개도 안 나오면 원래 하나의 그림이다.
    return parts.length < 4 ? [piece] : parts.map((part) => ({ ...part, x: part.x + piece.x, y: part.y + piece.y }));
  });
}
