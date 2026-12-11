import { describe, expect, it } from 'vitest';
import { levelOf, sizeAt } from './sizes';

describe('굵기 눈금', () => {
  const sizes = [3, 5, 8];
  it('50·75·100은 작은·중간·큰 굵기이고 0까지 더 가늘어진다', () => {
    expect([50, 75, 100].map((level) => sizeAt(level, sizes))).toEqual(sizes);
    expect(sizeAt(0, sizes)).toBe(0.6);
    expect(sizeAt(25, sizes)).toBe(1.8);
    expect(sizeAt(140, sizes)).toBe(8);
  });
  it('굵기에서 눈금을 되찾는다', () => {
    expect([0.6, 3, 5, 8].map((size) => levelOf(size, sizes))).toEqual([0, 50, 75, 100]);
    expect([14, 22, 34].map((size) => levelOf(size, [14, 22, 34]))).toEqual([50, 75, 100]);
  });
});
