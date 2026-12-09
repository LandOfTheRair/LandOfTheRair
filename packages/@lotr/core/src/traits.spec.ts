import type { IPlayer } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  log: [] as string[],
  traits: {} as Record<string, { isAncient?: boolean }>,
}));

vi.mock('@lotr/content', () => ({
  traitGet: (name: string, context: string) => {
    state.log.push(`get:${name}:${context}`);
    return state.traits[name];
  },
}));
vi.mock('@lotr/effects-engine', () => ({
  effectRemoveSimilar: (
    _: IPlayer,
    query: string,
    except: string,
    cancelPerms: boolean,
  ) => state.log.push(`similar:${query}:${except}:${cancelPerms}`),
}));
vi.mock('@lotr/equipment', () => ({
  characterRecalculateEverything: () => state.log.push('recalc'),
}));

import { traitsReset } from './traits';

const makePlayer = (level: number, learned: Record<string, number>) =>
  ({
    name: 'Bob',
    level,
    traits: { tp: 0, traitsLearned: { ...learned } },
  }) as unknown as IPlayer;

beforeEach(() => {
  state.log = [];
  state.traits = { Strong: {}, Old: { isAncient: true } };
});

describe('traitsReset', () => {
  it('unlearns non-ancient traits, resets tp, then clears stances and recalculates', () => {
    const p = makePlayer(10, { Strong: 2, Old: 1, Gone: 1 });
    traitsReset(p);
    expect(p.traits.traitsLearned).toEqual({ Old: 1, Gone: 1 });
    expect(p.traits.tp).toBe(11);
    expect(state.log).toEqual([
      'get:Strong:RT:Bob',
      'get:Old:RT:Bob',
      'get:Gone:RT:Bob',
      'similar:Stance::true',
      'recalc',
    ]);
  });

  it('treats a missing level as level one', () => {
    const p = makePlayer(0, {});
    traitsReset(p);
    expect(p.traits.tp).toBe(2);
  });
});
