import type { IPlayer } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  log: [] as string[],
  traits: {} as Record<string, { isAncient?: boolean }>,
  tree: {} as Record<string, Record<string, unknown>>,
}));

vi.mock('@lotr/content', () => ({
  traitGet: (name: string, context: string) => {
    state.log.push(`get:${name}:${context}`);
    return state.traits[name];
  },
  traitLevel: (player: IPlayer, name: string) => player.allTraits[name] ?? 0,
  traitTreeGet: (baseClass: string) => ({
    allTreeTraits: baseClass === 'Mage' ? state.tree : {},
  }),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectRemoveSimilar: (
    _: IPlayer,
    query: string,
    except: string,
    cancelPerms: boolean,
  ) => state.log.push(`similar:${query}:${except}:${cancelPerms}`),
}));
vi.mock('@lotr/characters', () => ({
  traitLevelAdd: (player: IPlayer, trait: string, level: number) => {
    player.allTraits[trait] = (player.allTraits[trait] ?? 0) + level;
  },
  traitRunesLearnedOnly: (_: IPlayer, runes: (string | null)[]) =>
    runes.filter((r) => r !== 'unknown'),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (_: IPlayer, msg: { message: string }) =>
    state.log.push(`msg:${msg.message}`),
}));
vi.mock('@lotr/equipment', () => ({
  characterRecalculateEverything: (player: IPlayer) => {
    state.log.push('recalc');
    player.allTraits = { ...player.traits.traitsLearned };
  },
}));

import {
  traitBuildHas,
  traitBuildLoad,
  traitBuildRename,
  traitBuildSave,
  traitCanLearn,
  traitInTreeGet,
  traitLearn,
  traitsReset,
} from './traits';

const makePlayer = (level: number, learned: Record<string, number>) =>
  ({
    name: 'Bob',
    level,
    traits: { tp: 0, traitsLearned: { ...learned } },
    allTraits: { ...learned },
  }) as unknown as IPlayer;

beforeEach(() => {
  state.log = [];
  state.traits = { Strong: {}, Old: { isAncient: true } };
  state.tree = {
    Strong: { maxLevel: 2, requiredLevel: 5 },
    Old: { maxLevel: 1, requiredLevel: 1, isAncient: true },
    Deep: { maxLevel: 1, requiredLevel: 1, requires: 'Strong' },
  };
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

const makeLearner = (
  learned: Record<string, number>,
  opts: { tp?: number; ap?: number; level?: number } = {},
) =>
  ({
    name: 'Bob',
    baseClass: 'Mage',
    level: opts.level ?? 10,
    traits: {
      tp: opts.tp ?? 1,
      ap: opts.ap ?? 0,
      traitsLearned: { ...learned },
    },
    allTraits: { ...learned },
  }) as unknown as IPlayer;

describe('traitInTreeGet', () => {
  it('reads the trait from the class tree', () => {
    expect(traitInTreeGet('Mage' as never, 'Strong')).toBe(
      state.tree['Strong'],
    );
    expect(traitInTreeGet('Warrior' as never, 'Strong')).toBeUndefined();
  });
});

describe('traitCanLearn', () => {
  it('allows a trait in the tree with points, room and level', () => {
    expect(traitCanLearn(makeLearner({}), 'Strong')).toBe(true);
    expect(traitCanLearn(makeLearner({ Strong: 1 }), 'Strong')).toBe(true);
  });

  it('rejects a trait outside the tree', () => {
    expect(traitCanLearn(makeLearner({}), 'Nope')).toBe(false);
  });

  it('needs tp for normal traits and ap for ancient ones', () => {
    expect(traitCanLearn(makeLearner({}, { tp: 0, ap: 1 }), 'Strong')).toBe(
      false,
    );
    expect(traitCanLearn(makeLearner({}, { tp: 1, ap: 0 }), 'Old')).toBe(false);
    expect(traitCanLearn(makeLearner({}, { tp: 0, ap: 1 }), 'Old')).toBe(true);
  });

  it('stops at max level', () => {
    expect(traitCanLearn(makeLearner({ Strong: 2 }), 'Strong')).toBe(false);
  });

  it('needs the required level', () => {
    expect(traitCanLearn(makeLearner({}, { level: 4 }), 'Strong')).toBe(false);
    expect(traitCanLearn(makeLearner({}, { level: 5 }), 'Strong')).toBe(true);
  });

  it('needs the required trait at its max level', () => {
    expect(traitCanLearn(makeLearner({ Strong: 1 }), 'Deep')).toBe(false);
    expect(traitCanLearn(makeLearner({ Strong: 2 }), 'Deep')).toBe(true);
  });
});

describe('traitLearn', () => {
  it('spends tp, increments the trait and recalculates', () => {
    const p = makeLearner({}, { tp: 2 });
    traitLearn(p, 'Strong');
    expect(p.traits.tp).toBe(1);
    expect(p.traits.traitsLearned).toEqual({ Strong: 1 });
    expect(state.log).toEqual(['get:Strong:LT:Bob', 'recalc']);
  });

  it('spends ap for ancient traits and can skip recalculating', () => {
    const p = makeLearner({}, { tp: 1, ap: 1 });
    traitLearn(p, 'Old', false);
    expect(p.traits.ap).toBe(0);
    expect(p.traits.tp).toBe(1);
    expect(p.traits.traitsLearned).toEqual({ Old: 1 });
    expect(state.log).toEqual(['get:Old:LT:Bob']);
  });

  it('does nothing when the trait cannot be learned', () => {
    const p = makeLearner({}, { tp: 0 });
    traitLearn(p, 'Strong');
    expect(p.traits.traitsLearned).toEqual({});
    expect(state.log).toEqual([]);
  });

  it('does nothing when the trait has no definition', () => {
    delete state.traits['Strong'];
    const p = makeLearner({}, { tp: 1 });
    traitLearn(p, 'Strong');
    expect(p.traits.tp).toBe(1);
    expect(p.traits.traitsLearned).toEqual({});
  });
});

describe('trait builds', () => {
  const makeBuilder = (savedBuilds: Record<number, unknown> = {}) =>
    ({
      name: 'Bob',
      baseClass: 'Mage',
      level: 10,
      runes: ['r1'],
      traits: {
        tp: 0,
        ap: 0,
        traitsLearned: { Strong: 1 },
        savedBuilds,
      },
      allTraits: { Strong: 1 },
    }) as unknown as IPlayer;

  it('saves copies of the current traits and runes', () => {
    const p = makeBuilder();
    traitBuildSave(p, 2);
    const saved = p.traits.savedBuilds[2]!;
    expect(saved).toEqual({
      name: 'Build 3',
      traits: { Strong: 1 },
      runes: ['r1'],
    });
    expect(saved.traits).not.toBe(p.traits.traitsLearned);
    expect(saved.runes).not.toBe(p.runes);
    expect(state.log).toEqual(['msg:Saved Build 3!']);
  });

  it('knows which slots hold a build', () => {
    const p = makeBuilder({ 1: { name: 'B', traits: {} } });
    expect(traitBuildHas(p, 1)).toBe(true);
    expect(traitBuildHas(p, 0)).toBe(false);
  });

  it('resets, then relearns each saved level without recalculating', () => {
    const p = makeBuilder({
      0: {
        name: 'Mine',
        traits: { Strong: 2, Old: 1 },
        runes: ['a', 'unknown'],
      },
    });
    traitBuildLoad(p, 0);
    expect(p.traits.traitsLearned).toEqual({ Strong: 2 });
    expect(p.runes).toEqual(['a']);
    expect(state.log).toEqual([
      'get:Strong:RT:Bob',
      'similar:Stance::true',
      'recalc',
      'msg:Loading Mine...',
      'get:Strong:LT:Bob',
      'get:Strong:LT:Bob',
      'recalc',
    ]);
  });

  it('relearns a trait saved ahead of its prerequisite', () => {
    state.traits['Deep'] = {};
    state.traits['Deeper'] = {};
    state.tree['Deeper'] = { maxLevel: 1, requiredLevel: 1, requires: 'Deep' };
    const p = makeBuilder({
      0: { name: 'Chain', traits: { Deeper: 1, Deep: 1, Strong: 2 } },
    });
    traitBuildLoad(p, 0);
    expect(p.traits.traitsLearned).toEqual({ Strong: 2, Deep: 1, Deeper: 1 });
    expect(p.traits.tp).toBe(7);
  });

  it('leaves ancient traits and ap alone', () => {
    state.tree['Old'] = { maxLevel: 3, requiredLevel: 1, isAncient: true };
    const p = makeBuilder({ 0: { name: 'Aged', traits: { Old: 2 } } });
    p.traits.traitsLearned = { Old: 2 };
    p.traits.ap = 4;
    traitBuildLoad(p, 0);
    expect(p.traits.traitsLearned).toEqual({ Old: 2 });
    expect(p.traits.ap).toBe(4);
  });

  it('keeps runes when the build has none and skips empty slots', () => {
    const p = makeBuilder({ 0: { name: 'Bare', traits: {} } });
    traitBuildLoad(p, 1);
    expect(state.log).toEqual([]);
    traitBuildLoad(p, 0);
    expect(p.runes).toEqual(['r1']);
  });

  it('renames only existing builds', () => {
    const p = makeBuilder({ 0: { name: 'Old', traits: {} } });
    traitBuildRename(p, 0, 'New');
    traitBuildRename(p, 1, 'Ghost');
    expect(p.traits.savedBuilds).toEqual({ 0: { name: 'New', traits: {} } });
  });
});
