import { traitLevelValue } from '@lotr/content';
import type { ICharacter } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { rollInOneHundred } from '@lotr/rng';
import * as lodash from 'lodash';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { oneToLUK, oneToStat, rollTraitValue } from './rolls';
import { getStat } from './stats';

vi.mock('./stats', () => ({
  getStat: vi.fn(),
}));

vi.mock('@lotr/content', () => ({
  traitLevelValue: vi.fn(),
}));

vi.mock('@lotr/rng', () => ({
  rollInOneHundred: vi.fn(),
}));

vi.mock('lodash', () => ({
  random: vi.fn(),
}));

describe('Roll Functions', () => {
  const createMockCharacter = (
    stats: Partial<Record<Stat, number>> = {},
  ): ICharacter =>
    ({
      uuid: 'test-char-uuid',
      name: 'Test Character',
      totalStats: {
        [Stat.LUK]: 10,
        [Stat.STR]: 15,
        [Stat.INT]: 12,
        ...stats,
      },
    }) as any;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('oneToStat', () => {
    it('should return random value between 1 and character stat', () => {
      const character = createMockCharacter({ [Stat.STR]: 15 });
      vi.mocked(getStat).mockReturnValue(15);
      vi.mocked(lodash.random).mockReturnValue(8);

      const result = oneToStat(character, Stat.STR);

      expect(result).toBe(8);
      expect(getStat).toHaveBeenCalledWith(character, Stat.STR);
      expect(lodash.random).toHaveBeenCalledWith(1, 15);
    });

    it('should work with different stats', () => {
      const character = createMockCharacter({ [Stat.INT]: 20 });
      vi.mocked(getStat).mockReturnValue(20);
      vi.mocked(lodash.random).mockReturnValue(12);

      const result = oneToStat(character, Stat.INT);

      expect(result).toBe(12);
      expect(getStat).toHaveBeenCalledWith(character, Stat.INT);
      expect(lodash.random).toHaveBeenCalledWith(1, 20);
    });

    it('should handle minimum stat value of 1', () => {
      const character = createMockCharacter({ [Stat.LUK]: 1 });
      vi.mocked(getStat).mockReturnValue(1);
      vi.mocked(lodash.random).mockReturnValue(1);

      const result = oneToStat(character, Stat.LUK);

      expect(result).toBe(1);
      expect(lodash.random).toHaveBeenCalledWith(1, 1);
    });

    it('should handle high stat values', () => {
      const character = createMockCharacter({ [Stat.CON]: 100 });
      vi.mocked(getStat).mockReturnValue(100);
      vi.mocked(lodash.random).mockReturnValue(75);

      const result = oneToStat(character, Stat.CON);

      expect(result).toBe(75);
      expect(lodash.random).toHaveBeenCalledWith(1, 100);
    });

    it('should handle zero stat value', () => {
      const character = createMockCharacter({ [Stat.CHA]: 0 });
      vi.mocked(getStat).mockReturnValue(0);
      vi.mocked(lodash.random).mockReturnValue(0);

      const result = oneToStat(character, Stat.CHA);

      expect(result).toBe(0);
      expect(lodash.random).toHaveBeenCalledWith(1, 0);
    });

    it('should work with all stat types', () => {
      const character = createMockCharacter();
      const stats = [
        Stat.STR,
        Stat.INT,
        Stat.WIS,
        Stat.CON,
        Stat.DEX,
        Stat.AGI,
        Stat.CHA,
        Stat.LUK,
      ];

      stats.forEach((stat, index) => {
        const statValue = 10 + index;
        vi.mocked(getStat).mockReturnValue(statValue);
        vi.mocked(lodash.random).mockReturnValue(5);

        const result = oneToStat(character, stat);

        expect(result).toBe(5);
        expect(getStat).toHaveBeenCalledWith(character, stat);
      });
    });
  });

  describe('oneToLUK', () => {
    it('should call oneToStat with LUK stat', () => {
      const character = createMockCharacter({ [Stat.LUK]: 15 });
      vi.mocked(getStat).mockReturnValue(15);
      vi.mocked(lodash.random).mockReturnValue(8);

      const result = oneToLUK(character);

      expect(result).toBe(8);
      expect(getStat).toHaveBeenCalledWith(character, Stat.LUK);
      expect(lodash.random).toHaveBeenCalledWith(1, 15);
    });

    it('should work with different LUK values', () => {
      const character = createMockCharacter({ [Stat.LUK]: 25 });
      vi.mocked(getStat).mockReturnValue(25);
      vi.mocked(lodash.random).mockReturnValue(20);

      const result = oneToLUK(character);

      expect(result).toBe(20);
      expect(getStat).toHaveBeenCalledWith(character, Stat.LUK);
    });

    it('should handle minimum LUK value', () => {
      const character = createMockCharacter({ [Stat.LUK]: 1 });
      vi.mocked(getStat).mockReturnValue(1);
      vi.mocked(lodash.random).mockReturnValue(1);

      const result = oneToLUK(character);

      expect(result).toBe(1);
    });

    it('should handle high LUK values', () => {
      const character = createMockCharacter({ [Stat.LUK]: 50 });
      vi.mocked(getStat).mockReturnValue(50);
      vi.mocked(lodash.random).mockReturnValue(35);

      const result = oneToLUK(character);

      expect(result).toBe(35);
    });

    it('should handle zero LUK', () => {
      const character = createMockCharacter({ [Stat.LUK]: 0 });
      vi.mocked(getStat).mockReturnValue(0);
      vi.mocked(lodash.random).mockReturnValue(0);

      const result = oneToLUK(character);

      expect(result).toBe(0);
    });
  });

  describe('rollTraitValue', () => {
    const character = {} as ICharacter;

    it('fails without rolling when the trait has no value', () => {
      vi.mocked(traitLevelValue).mockReturnValue(0);

      expect(rollTraitValue(character, 'Trait')).toBe(false);
      expect(rollInOneHundred).not.toHaveBeenCalled();
    });

    it('succeeds without rolling at 100 or more', () => {
      vi.mocked(traitLevelValue).mockReturnValue(100);

      expect(rollTraitValue(character, 'Trait')).toBe(true);
      expect(rollInOneHundred).not.toHaveBeenCalled();
    });

    it('rolls against the trait value in between', () => {
      vi.mocked(traitLevelValue).mockReturnValue(30);
      vi.mocked(rollInOneHundred).mockReturnValue(true);

      expect(rollTraitValue(character, 'Trait')).toBe(true);
      expect(traitLevelValue).toHaveBeenCalledWith(character, 'Trait');
      expect(rollInOneHundred).toHaveBeenCalledWith(30);
    });
  });

  describe('Integration Tests', () => {
    it('should maintain randomization consistency', () => {
      const character = createMockCharacter({ [Stat.LUK]: 10 });
      vi.mocked(getStat).mockReturnValue(10);
      vi.mocked(lodash.random).mockReturnValue(5);

      const statRoll = oneToStat(character, Stat.LUK);
      const lukRoll = oneToLUK(character);

      expect(statRoll).toBe(lukRoll); // Should be the same since they use the same mocked value
    });
  });
});
