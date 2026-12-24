import { describe, expect, it } from 'vitest';
import { thresholdsCross } from './thresholds';

describe('thresholdsCross', () => {
  it('crosses nothing at full health', () => {
    const crossed: boolean[] = [];
    expect(thresholdsCross(crossed, 5, 100)).toBe(false);
    expect(crossed).toEqual([]);
  });

  it('crosses a step once', () => {
    const crossed: boolean[] = [];
    expect(thresholdsCross(crossed, 5, 94)).toBe(true);
    expect(thresholdsCross(crossed, 5, 94)).toBe(false);
    expect(thresholdsCross(crossed, 5, 89)).toBe(true);
  });

  it('counts a burst through several steps once and marks them all', () => {
    const crossed: boolean[] = [];
    expect(thresholdsCross(crossed, 10, 55)).toBe(true);
    expect([6, 7, 8, 9].every((i) => crossed[i])).toBe(true);
    expect(crossed[5]).toBeUndefined();
    expect(thresholdsCross(crossed, 10, 75)).toBe(false);
  });
});
