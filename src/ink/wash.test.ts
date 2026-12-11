import { describe, expect, it } from 'vitest';
import { LAYERS, washLayers } from './wash';

const square = [
  [0, 0],
  [100, 0],
  [100, 20],
  [0, 20],
];

describe('수채화 겹', () => {
  it('늘 같은 모양을 만들고, 겹마다 조금씩 다르며, 붓 자국에서 크게 벗어나지 않는다', () => {
    const layers = washLayers(square, 20);
    expect(layers).toHaveLength(LAYERS);
    expect(washLayers(square, 20)).toEqual(layers);
    expect(layers[0]).not.toEqual(layers[1]);
    for (const [x, y] of layers.flat()) {
      expect(x).toBeGreaterThan(-15);
      expect(x).toBeLessThan(115);
      expect(y).toBeGreaterThan(-15);
      expect(y).toBeLessThan(35);
    }
    expect(washLayers([[0, 0]], 20)).toEqual([]);
  });
});
