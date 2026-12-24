import { describe, expect, it } from 'vitest';
import { smithRepairCost } from './smith';

describe('smithRepairCost', () => {
  it('charges the base cost for the smallest repair', () => {
    expect(smithRepairCost(100, 2, 1)).toBe(100);
    expect(smithRepairCost(100, 2, 499)).toBe(100);
  });

  it('adds the cost of the missing condition, rounded down', () => {
    expect(smithRepairCost(100, 2, 500)).toBe(101);
    expect(smithRepairCost(100, 10, 20000)).toBe(300);
    expect(smithRepairCost(100, 100, 1550)).toBe(255);
    expect(smithRepairCost(0, 100, 1550)).toBe(155);
  });
});
