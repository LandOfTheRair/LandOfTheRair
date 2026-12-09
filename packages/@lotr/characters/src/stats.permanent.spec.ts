import type { ICharacter } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({ recalcs: 0 }));

vi.mock('@lotr/content', () => ({ settingGetMaxStats: () => 25 }));
vi.mock('./stattotals', () => ({
  characterStatTotalsCalculate: () => state.recalcs++,
}));

import { characterPermanentStatGain } from './stats.permanent';

const char = (stats: Partial<Record<Stat, number>> = {}) =>
  ({ stats }) as ICharacter;

describe('characterPermanentStatGain', () => {
  beforeEach(() => {
    state.recalcs = 0;
  });

  it('raises hp and mp past the cap without recalculating', () => {
    const me = char({ [Stat.HP]: 100 });
    expect(characterPermanentStatGain(me, Stat.HP, 30)).toBe(true);
    expect(characterPermanentStatGain(me, Stat.MP, 4)).toBe(true);
    expect(me.stats).toEqual({ [Stat.HP]: 130, [Stat.MP]: 5 });
    expect(state.recalcs).toBe(0);
  });

  it('raises other stats up to the cap and recalculates', () => {
    const me = char({ [Stat.STR]: 20 });
    expect(characterPermanentStatGain(me, Stat.STR, 5)).toBe(true);
    expect(characterPermanentStatGain(me, Stat.DEX)).toBe(true);
    expect(me.stats).toEqual({ [Stat.STR]: 25, [Stat.DEX]: 2 });
    expect(state.recalcs).toBe(2);
  });

  it('refuses gains past the cap', () => {
    const me = char({ [Stat.STR]: 25 });
    expect(characterPermanentStatGain(me, Stat.STR, 1)).toBe(false);
    expect(characterPermanentStatGain(char(), Stat.LUK, 25)).toBe(false);
    expect(me.stats).toEqual({ [Stat.STR]: 25 });
    expect(state.recalcs).toBe(0);
  });

  it('treats junk values as zero', () => {
    const me = char({ [Stat.HP]: 10 });
    expect(characterPermanentStatGain(me, Stat.HP, NaN)).toBe(true);
    expect(me.stats[Stat.HP]).toBe(10);
  });
});
