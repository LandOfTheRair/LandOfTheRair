import type { ICharacter } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const world = vi.hoisted(() => ({
  inRange: [] as ICharacter[],
  inAOE: [] as ICharacter[],
  rangeArgs: [] as unknown[][],
  aoeArgs: [] as unknown[][],
  hasState: true,
  hidden: [] as string[],
  stealthy: [] as string[],
  hostile: [] as string[],
  wallSteps: {} as Record<string, number>,
}));

vi.mock('lodash', async (importOriginal) => ({
  ...(await importOriginal<{ default: object }>()).default,
  sampleSize: (arr: unknown[], n: number) => arr.slice(0, n),
}));

const state = {
  getAllInRange: (...args: unknown[]) => {
    world.rangeArgs.push(args);
    return world.inRange;
  },
  getAllInRangeForAOE: (...args: unknown[]) => {
    world.aoeArgs.push(args);
    return world.inAOE;
  },
};

vi.mock('@lotr/world', () => ({
  worldMapStateGetForCharacter: () => (world.hasState ? state : undefined),
  worldGetMapAndState: () => ({
    state: world.hasState ? state : undefined,
  }),
  worldNumStepsTo: (_: ICharacter, target: ICharacter) =>
    world.wallSteps[target.uuid] ?? Math.abs(target.x),
}));

vi.mock('@lotr/characters', () => ({
  isDead: (c: ICharacter) => c.hp.current <= 0,
  targetCheckForHostility: (
    _: ICharacter,
    target: ICharacter,
    opts: { allowTargettingNonHostile?: boolean },
  ) => !!opts?.allowTargettingNonHostile && world.hostile.includes(target.uuid),
}));

vi.mock('./fov', () => ({
  visibilityCanSee: (_: ICharacter, x: number) =>
    !world.hidden.includes(`${x}`),
}));

vi.mock('./stealth', () => ({
  visibilityCanSeeThroughStealthOf: (_: ICharacter, target: ICharacter) =>
    !world.stealthy.includes(target.uuid),
}));

import {
  targetGetFirstPossibleInViewRange,
  targetGetPossibleAOE,
  targetGetPossibleFriendlyAOE,
  targetGetPossibleInViewRange,
  targetMatchesSearch,
} from './targeting';

const char = (uuid: string, name: string, x: number, hp = 10) =>
  ({ uuid, name, x, y: 0, map: 'm', hp: { current: hp } }) as ICharacter;

const me = char('me', 'Me', 0);
const goblin = char('g1', 'Goblin', 1);
const goblin2 = char('g2', 'Goblin Chief', 2);
const deer = char('d1', 'deer', 3);
const corpse = char('c1', 'Goblin', 1, 0);

beforeEach(() => {
  world.inRange = [me, goblin, goblin2, deer, corpse];
  world.inAOE = [me, goblin, goblin2, deer, corpse];
  world.rangeArgs = [];
  world.aoeArgs = [];
  world.hasState = true;
  world.hidden = [];
  world.stealthy = [];
  world.hostile = [];
  world.wallSteps = {};
});

describe('targetMatchesSearch', () => {
  it('matches uuid, name prefix, or name contents when asked', () => {
    expect(targetMatchesSearch(goblin, 'g1')).toBe(true);
    expect(targetMatchesSearch(goblin2, 'GOB')).toBe(true);
    expect(targetMatchesSearch(goblin2, 'chief')).toBe(false);
    expect(targetMatchesSearch(goblin2, 'chief', true)).toBe(true);
    expect(targetMatchesSearch(goblin2, '')).toBe(true);
    expect(targetMatchesSearch(goblin2, undefined as never)).toBe(true);
    expect(
      targetMatchesSearch({ uuid: 'x' } as ICharacter, 'y', true),
    ).toBeFalsy();
  });
});

describe('targetGetPossibleInViewRange', () => {
  it('keeps living, visible, matching targets in range 4', () => {
    expect(targetGetPossibleInViewRange(me, 'gob')).toEqual([goblin, goblin2]);
    expect(world.rangeArgs).toEqual([[me, 4, [], true]]);
    expect(targetGetPossibleInViewRange(me, 'chief')).toEqual([]);
  });

  it('drops targets out of sight or hidden by stealth, but not yourself', () => {
    world.hidden = ['1'];
    world.stealthy = ['g2', 'me'];
    expect(targetGetPossibleInViewRange(me, '')).toEqual([me, deer]);
  });

  it('ignores sight and stealth when not using sight', () => {
    world.hidden = ['1'];
    world.stealthy = ['g2'];
    expect(targetGetPossibleInViewRange(me, 'gob', false)).toEqual([
      goblin,
      goblin2,
    ]);
    expect(world.rangeArgs).toEqual([[me, 4, [], false]]);
  });

  it('returns nothing without a map state', () => {
    world.hasState = false;
    expect(targetGetPossibleInViewRange(me, '')).toEqual([]);
  });
});

describe('targetGetFirstPossibleInViewRange', () => {
  it('returns the first match', () => {
    expect(targetGetFirstPossibleInViewRange(me, 'gob')).toBe(goblin);
    world.hidden = ['1'];
    expect(targetGetFirstPossibleInViewRange(me, 'gob')).toBe(goblin2);
    expect(targetGetFirstPossibleInViewRange(me, 'gob', false)).toBe(goblin);
    expect(targetGetFirstPossibleInViewRange(me, 'nobody')).toBeUndefined();
  });
});

describe('targetGetPossibleAOE', () => {
  it('returns every living target with no caster', () => {
    expect(targetGetPossibleAOE(undefined, me, 2)).toEqual([
      me,
      goblin,
      goblin2,
      deer,
    ]);
    expect(world.aoeArgs).toEqual([[me, 2, []]]);
    targetGetPossibleAOE(undefined, me);
    expect(world.aoeArgs[1]).toEqual([me, 0, []]);
  });

  it('keeps hostile targets with a clear path and caps the count', () => {
    world.hostile = ['g1', 'g2', 'd1'];
    world.wallSteps = { d1: 5 };
    expect(targetGetPossibleAOE(me, me, 1)).toEqual([goblin, goblin2]);
    expect(targetGetPossibleAOE(me, me, 1, 1)).toEqual([goblin]);
    world.inAOE = Array.from({ length: 13 }, () => goblin);
    expect(targetGetPossibleAOE(me, me, 1)).toHaveLength(12);
  });

  it('returns nothing for a dead center or a missing map', () => {
    expect(targetGetPossibleAOE(me, corpse)).toEqual([]);
    expect(targetGetPossibleAOE(me, undefined as never)).toEqual([]);
    expect(
      targetGetPossibleAOE(undefined, {
        x: 0,
        y: 0,
        map: 'm',
        hp: { current: 0 },
      } as never),
    ).toHaveLength(4);
    world.hasState = false;
    expect(targetGetPossibleAOE(me, me)).toEqual([]);
  });
});

describe('targetGetPossibleFriendlyAOE', () => {
  it('keeps non-hostile targets with a clear path', () => {
    world.hostile = ['g1'];
    world.wallSteps = { d1: 5 };
    expect(targetGetPossibleFriendlyAOE(me, me, 1)).toEqual([me, goblin2]);
    expect(world.aoeArgs[0]).toEqual([me, 1, []]);
    expect(targetGetPossibleFriendlyAOE(me, me, 1, 1)).toEqual([me]);
    expect(targetGetPossibleFriendlyAOE(undefined, me)).toHaveLength(4);
    expect(world.aoeArgs[2]).toEqual([me, 0, []]);
    world.inAOE = Array.from({ length: 13 }, () => goblin2);
    expect(targetGetPossibleFriendlyAOE(me, me, 1)).toHaveLength(12);
  });

  it('returns nothing for a dead center or a missing map', () => {
    expect(targetGetPossibleFriendlyAOE(me, corpse)).toEqual([]);
    expect(targetGetPossibleFriendlyAOE(me, undefined as never)).toEqual([]);
    expect(
      targetGetPossibleFriendlyAOE(undefined, {
        x: 0,
        y: 0,
        map: 'm',
        hp: { current: 0 },
      } as never),
    ).toHaveLength(4);
    world.hasState = false;
    expect(targetGetPossibleFriendlyAOE(me, me)).toEqual([]);
  });
});
