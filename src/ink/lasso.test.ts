import { describe, expect, it } from 'vitest';
import type { Item, Point } from '../tools/types';
import { boundsOf, pickInside, shiftStrokes } from './lasso';

const stroke = (id: string, points: Point[]): Item => ({ type: 'stroke', id, tool: 'pen', color: '#000', size: 4, simulatePressure: false, points });
const items = [stroke('in', [[10, 10, 0.5], [20, 20, 0.5]]), stroke('out', [[200, 200, 0.5], [220, 220, 0.5]]), stroke('half-out', [[40, 40, 0.5], [400, 40, 0.5]])];
const loop: Point[] = [[0, 0, 0], [60, 0, 0], [60, 60, 0], [0, 60, 0]];

describe('올가미', () => {
  it('절반 넘게 안에 든 획만 고른다', () => {
    expect(pickInside(items, loop)).toEqual(['in']);
  });

  it('고른 획의 네모를 굵기까지 잰다', () => {
    expect(boundsOf(items, ['in'])).toEqual({ left: 8, top: 8, right: 22, bottom: 22 });
    expect(boundsOf(items, ['없음'])).toBeNull();
  });

  it('고른 획만 옮긴다', () => {
    const moved = shiftStrokes(items, ['in'], 5, -5);
    expect(boundsOf(moved, ['in'])).toEqual({ left: 13, top: 3, right: 27, bottom: 17 });
    expect(moved[1]).toBe(items[1]);
  });
});
