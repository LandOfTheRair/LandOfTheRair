import type {
  ICharacter,
  IGroundItem,
  IServerGame,
  ISimpleItem,
} from '@lotr/interfaces';
import { ItemClass, Skill } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  trapCanDisarm,
  trapCanPlace,
  trapGet,
  trapPlace,
  trapRemove,
  trapTrigger,
} from './trap';

const t = vi.hoisted(() => ({
  log: [] as unknown[],
  ground: {} as Record<string, unknown[]>,
  skill: 5,
  traits: {} as Record<string, number>,
  noState: false,
  chars: {} as Record<string, unknown>,
  duration: undefined as number | undefined,
}));

vi.mock('@lotr/characters', () => ({
  getSkillLevel: (_: unknown, skill: string) => {
    t.log.push(`skill:${skill}`);
    return t.skill;
  },
}));
vi.mock('@lotr/content', () => ({
  itemPropertyGet: (item: ISimpleItem, prop: string) =>
    (item.mods as Record<string, unknown>)[prop],
  itemPropertySet: (item: ISimpleItem, prop: string, value: unknown) => {
    (item.mods as Record<string, unknown>)[prop] = value;
  },
  itemReroll: (item: ISimpleItem, flag: boolean) => {
    t.log.push(`reroll:${flag}`);
    return { ...item, mods: { ...item.mods } };
  },
  spellGet: (name: string, ctx: string) => ({ spell: name, ctx }),
  traitLevelValue: (_: unknown, trait: string) => t.traits[trait] ?? 0,
}));
vi.mock('@lotr/ground', () => ({
  groundTrapsGet: (map: string, x: number, y: number) =>
    t.ground[`${map}:${x},${y}`] ?? [],
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (c: ICharacter, o: { message: string }) =>
    t.log.push(`msg:${c.uuid}:${o.message}`),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (map: string) => ({
    state: t.noState
      ? undefined
      : {
          getCharacterByUUID: (uuid: string) => t.chars[uuid],
          addItemToGround: (x: number, y: number, item: unknown) =>
            t.log.push({ add: { map, x, y, item } }),
          removeItemsFromGround: (x: number, y: number, items: unknown[]) =>
            t.log.push({ remove: { map, x, y, items } }),
          triggerGroundUpdateInRadius: (x: number, y: number) =>
            t.log.push(`update:${map}:${x},${y}`),
        },
  }),
}));
vi.mock('./commandregistry', () => ({
  commandRegistryGet: (name: string) => ({
    use: (...args: unknown[]) => t.log.push({ aoe: name, args }),
  }),
}));
vi.mock('./spellcast', () => ({
  spellCast: (...args: unknown[]) => t.log.push({ cast: args }),
  spellRefGet: (name: string) => ({
    getOverrideEffectInfo: (...args: unknown[]) => {
      t.log.push({ info: name, args });
      return { effect: { duration: t.duration } };
    },
  }),
}));

const game = { id: 'game' } as unknown as IServerGame;
const me = {
  uuid: 'me',
  map: 'Town',
  x: 3,
  y: 4,
} as unknown as ICharacter;

const groundTrap = (mods: Record<string, unknown>) =>
  ({ item: { name: 'Trap', uuid: 'trap', mods } }) as unknown as IGroundItem;

beforeEach(() => {
  t.log = [];
  t.ground = {};
  t.skill = 5;
  t.traits = {};
  t.noState = false;
  t.chars = { setter: { uuid: 'setter' } };
  t.duration = undefined;
});

describe('trap lookups', () => {
  it('gets the first trap on a tile and allows placing only on empty ones', () => {
    expect(trapGet('Town', 1, 2)).toBeUndefined();
    expect(trapCanPlace('Town', 1, 2)).toBe(true);

    t.ground['Town:1,2'] = ['a', 'b'];
    expect(trapGet('Town', 1, 2)).toBe('a');
    expect(trapCanPlace('Town', 1, 2)).toBe(false);
  });

  it('disarms only above the setter skill, which defaults to 1', () => {
    const trap = (mods: object) => ({ mods }) as ISimpleItem;
    expect(trapCanDisarm(me, trap({ trapSetSkill: 4 }))).toBe(true);
    expect(trapCanDisarm(me, trap({ trapSetSkill: 5 }))).toBe(false);
    expect(t.log).toEqual([
      `skill:${Skill.Thievery}`,
      `skill:${Skill.Thievery}`,
    ]);

    t.skill = 1;
    expect(trapCanDisarm(me, trap({}))).toBe(false);
    t.skill = 2;
    expect(trapCanDisarm(me, trap({}))).toBe(true);
  });

  it('removes a trap from the ground', () => {
    const trap = groundTrap({});
    trapRemove('Cave', 7, 8, trap);
    expect(t.log).toEqual([
      { remove: { map: 'Cave', x: 7, y: 8, items: [trap] } },
    ]);

    t.log = [];
    t.noState = true;
    trapRemove('Cave', 7, 8, trap);
    expect(t.log).toEqual([]);
  });
});

describe('trapTrigger', () => {
  const effect = (extra: object = {}) => ({
    name: 'Fire',
    potency: 10,
    ...extra,
  });

  it('does nothing without a trap effect', () => {
    trapTrigger(game, me, groundTrap({ trapSetBy: 'setter' }));
    expect(t.log).toEqual([]);
  });

  it('skips the setter unless the effect is positive', () => {
    trapTrigger(
      game,
      me,
      groundTrap({ trapSetBy: 'me', trapEffect: effect() }),
    );
    expect(t.log).toEqual([]);

    trapTrigger(
      game,
      me,
      groundTrap({
        trapSetBy: 'me',
        trapEffect: effect({ extra: { isPositive: true } }),
      }),
    );
    expect(t.log[0]).toBe('msg:me:You triggered a trap!');
  });

  it('casts the effect on the target and removes a single-use trap', () => {
    const trapEffect = effect();
    const trap = groundTrap({ trapSetBy: 'setter', trapEffect });
    trapTrigger(game, me, trap);
    expect(t.log).toEqual([
      'msg:me:You triggered a trap!',
      {
        cast: [game, 'Fire', t.chars['setter'], me, trapEffect],
      },
      { remove: { map: 'Town', x: 3, y: 4, items: [trap] } },
    ]);
    const cast = (t.log[1] as { cast: unknown[] }).cast;
    expect(cast[4]).not.toBe(trapEffect);
    expect(trap.item.mods.trapUses).toBe(0);
  });

  it('uses the area command for a ranged effect and keeps a reusable trap', () => {
    const trap = groundTrap({
      trapSetBy: 'setter',
      trapUses: 3,
      trapEffect: effect({ range: 2 }),
    });
    trapTrigger(game, me, trap);
    expect(t.log).toEqual([
      'msg:me:You triggered a trap!',
      {
        aoe: 'Fire',
        args: [
          t.chars['setter'],
          undefined,
          { overrideEffect: { range: 2, name: 'Fire' } },
          { x: 3, y: 4, map: 'Town' },
        ],
      },
      'update:Town:3,4',
    ]);
    expect(trap.item.mods.trapUses).toBe(2);
  });

  it('looks up a missing setter by an empty id and keeps an exhausted trap', () => {
    t.chars[''] = { uuid: 'blank' };
    const trap = groundTrap({ trapUses: 0, trapEffect: effect({ range: 0 }) });
    trapTrigger(game, me, trap);
    expect(t.log).toEqual([
      'msg:me:You triggered a trap!',
      { cast: [game, 'Fire', { uuid: 'blank' }, me, effect({ range: 0 })] },
    ]);
    expect(trap.item.mods.trapUses).toBe(0);
  });

  it('skips the cast without a map state but still spends the use', () => {
    t.noState = true;
    const trap = groundTrap({ trapSetBy: 'setter', trapEffect: effect() });
    trapTrigger(game, me, trap);
    expect(t.log).toEqual(['msg:me:You triggered a trap!']);
    expect(trap.item.mods.trapUses).toBe(0);
  });
});

describe('trapPlace', () => {
  const item = (trapEffect?: object) =>
    ({
      name: 'Trap',
      uuid: 'trap',
      mods: { trapEffect },
    }) as unknown as ISimpleItem;

  const placed = () =>
    (
      t.log.find((l) => typeof l === 'object' && l && 'add' in l) as {
        add: { map: string; x: number; y: number; item: ISimpleItem };
      }
    )?.add;

  it('marks a rerolled copy and stops without an effect', () => {
    const original = item();
    trapPlace(1, 2, me, original);
    expect(t.log).toEqual(['reroll:false', `skill:${Skill.Thievery}`]);
    expect(original.mods.itemClass).toBeUndefined();
  });

  it('places a trap with base values and a default duration', () => {
    const def = { name: 'Fire', potency: 10 };
    const original = item(def);
    trapPlace(1, 2, me, original);

    const add = placed();
    expect(add).toMatchObject({ map: 'Town', x: 1, y: 2 });
    expect(add.item).not.toBe(original);
    expect(add.item.mods).toEqual({
      itemClass: ItemClass.TrapSet,
      trapSetBy: 'me',
      trapSetSkill: 5,
      trapUses: 1,
      trapEffect: { name: 'Fire', potency: 10, range: 0, duration: 10 },
    });
    expect(def).toEqual({ name: 'Fire', potency: 10 });
    expect(t.log).toContainEqual({
      info: 'Fire',
      args: [me, undefined, { spell: 'Fire', ctx: 'T:PT' }, {}],
    });
  });

  it('applies trap traits to uses, potency, duration and range', () => {
    t.traits = {
      ReusableTraps: 2,
      StrongerTraps: 0.5,
      LongerTrapEffects: 1,
      WiderTraps: 3,
    };
    t.duration = 6;
    trapPlace(1, 2, me, item({ name: 'Fire', potency: 10, range: 1 }));
    expect(placed().item.mods).toMatchObject({
      trapUses: 3,
      trapEffect: { potency: 15, range: 4, duration: 12 },
    });
  });

  it('does not widen a single-target trap', () => {
    t.traits = { WiderTraps: 3 };
    trapPlace(1, 2, me, item({ name: 'Fire', potency: 10 }));
    expect(placed().item.mods.trapEffect).toMatchObject({ range: 0 });
  });
});
