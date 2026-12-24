import type { INPC, Rollable } from '@lotr/interfaces';
import { Allegiance, ItemSlot } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  maps: {} as Record<string, unknown>,
  events: new Set<string>(),
  holidays: new Set<string>(),
  deathGrip: false,
  settings: {} as Record<string, number>,
  bonuses: [] as number[],
  names: (table: Rollable[]) =>
    table.filter((x) => x.chance > 0).map((x) => x.result),
}));

vi.mock('@lotr/content', () => ({
  isHoliday: (holiday: string) => state.holidays.has(holiday),
  settingGameGet: () => state.settings,
  itemCreate: (name: string) => ({ name }),
}));
vi.mock('@lotr/rng', () => ({
  rngLootTryEachItem: (table: Rollable[], bonus = 0) => {
    state.bonuses.push(bonus);
    return state.names(table);
  },
  rngLootChooseWithReplacement: (table: Rollable[], n = 1, bonus = 0) => {
    state.bonuses.push(bonus);
    const [first] = state.names(table);
    return first ? Array.from({ length: n }, () => `with:${first}`) : [];
  },
  rngLootChooseWithoutReplacement: (table: Rollable[], n = 1, bonus = 0) => {
    state.bonuses.push(bonus);
    return state
      .names(table)
      .slice(0, n)
      .map((x) => `without:${x}`);
  },
}));
vi.mock('@lotr/characters', () => ({
  rollTraitValue: () => state.deathGrip,
}));
vi.mock('@lotr/world', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  worldGetMapAndState: (map: string) =>
    state.maps[map] ? { map: state.maps[map] } : undefined,
  worldEventIsActive: (name: string) => state.events.has(name) || undefined,
}));

import { lootNPCGet } from './loot';

const drop = (result: string, extra: object = {}) =>
  ({ result, chance: 1, ...extra }) as Rollable;

const setMap = (
  name: string,
  regionDrops: Rollable[] = [],
  mapDrops: Rollable[] = [],
) => {
  state.maps[name] = {
    regionDroptables: { drops: regionDrops },
    mapDroptables: { drops: mapDrops },
  };
};

const makeNPC = (extra: object = {}) =>
  ({
    name: 'orc',
    map: 'Town',
    allegiance: Allegiance.Enemies,
    items: { equipment: {} },
    ...extra,
  }) as unknown as INPC;

const lootNames = (npc: INPC) => lootNPCGet(npc).map((x) => x.name);

beforeEach(() => {
  state.maps = {};
  state.events = new Set();
  state.holidays = new Set();
  state.deathGrip = false;
  state.settings = {};
  state.bonuses = [];
  setMap('Town');
});

describe('lootNPCGet', () => {
  it('returns nothing on an unknown map', () => {
    expect(lootNPCGet(makeNPC({ map: 'Nowhere' }))).toEqual([]);
  });

  it('rolls region, map, npc, copy and pool drops in order', () => {
    setMap('Town', [drop('region')], [drop('map')]);
    const npc = makeNPC({
      drops: [drop('npc')],
      copyDrops: [{ result: 'sack.items[0]', chance: 5 }],
      dropPool: {
        items: [drop('pool')],
        choose: { min: 1, max: 1 },
        replace: false,
      },
      items: { equipment: {}, sack: { items: [{ name: 'copied' }] } },
    });
    expect(lootNames(npc)).toEqual([
      'region',
      'map',
      'npc',
      'copied',
      'without:pool',
    ]);
  });

  it('gives every roll the luck bonus, scaled by the npc kind', () => {
    setMap('Town', [drop('region')], [drop('map')]);
    const npc = (name: string, replace: boolean) =>
      makeNPC({
        name,
        drops: [drop('npc')],
        copyDrops: [{ result: 'sack.items[0]', chance: 5 }],
        dropPool: {
          items: [drop('pool')],
          choose: { min: 1, max: 1 },
          replace,
        },
        items: { equipment: {}, sack: { items: [{ name: 'copied' }] } },
      });
    state.settings = { eliteLootMult: 3, normalLootMult: 1 };

    lootNPCGet(npc('orc', false), 4);
    expect(state.bonuses).toEqual([4, 4, 4, 4, 4]);

    state.bonuses = [];
    lootNPCGet(npc('elite orc', true), 4);
    expect(state.bonuses).toEqual([12, 12, 12, 12, 12]);

    state.bonuses = [];
    lootNPCGet(npc('orc', true));
    expect(state.bonuses).toEqual([0, 0, 0, 0, 0]);
  });

  it('skips region and map drops for natural resources', () => {
    setMap('Town', [drop('region')], [drop('map')]);
    const npc = makeNPC({
      allegiance: Allegiance.NaturalResource,
      drops: [drop('npc')],
    });
    expect(lootNames(npc)).toEqual(['npc']);
  });

  it('drops holiday items only during their holiday', () => {
    setMap(
      'Town',
      [drop('region'), drop('xmas', { requireHoliday: 'Christmas' })],
      [drop('egg', { requireHoliday: 'Easter' })],
    );
    const npc = makeNPC({
      drops: [drop('npc', { requireHoliday: 'Christmas' })],
    });
    expect(lootNames(npc)).toEqual(['region']);
    state.holidays.add('Christmas');
    expect(lootNames(npc)).toEqual(['region', 'xmas', 'npc']);
  });

  it('rolls resources twice during Harvest Moon outside dungeons', () => {
    const resource = (map: string) =>
      makeNPC({
        map,
        allegiance: Allegiance.NaturalResource,
        drops: [drop('ore')],
      });
    setMap('Mine-Dungeon');
    expect(lootNames(resource('Town'))).toEqual(['ore']);
    state.events.add('Harvest Moon');
    expect(lootNames(resource('Town'))).toEqual(['ore', 'ore']);
    expect(lootNames(resource('Mine-Dungeon'))).toEqual(['ore']);
    expect(lootNames(makeNPC({ drops: [drop('ore')] }))).toEqual(['ore']);
  });

  it('skips hands and missing items in copy drops', () => {
    state.deathGrip = true;
    const npc = makeNPC({
      copyDrops: [
        { result: 'equipment.rightHand', chance: 1 },
        { result: 'sack.items[3]', chance: 1 },
        { result: 'sack.items[0]', chance: 0 },
      ],
      items: {
        equipment: { [ItemSlot.RightHand]: { name: 'sword' } },
        sack: { items: [{ name: 'unlucky' }] },
      },
    });
    expect(lootNames(npc)).toEqual([]);
  });

  it('chooses from drop pools as many times as rolled', () => {
    const pool = (replace: boolean, min: number, max: number) =>
      makeNPC({
        dropPool: {
          items: [drop('a'), drop('b', { requireHoliday: 'Easter' })],
          choose: { min, max },
          replace,
        },
      });
    expect(lootNames(pool(true, 2, 2))).toEqual(['with:a', 'with:a']);
    expect(lootNames(pool(false, 1, 1))).toEqual(['without:a']);
    expect(lootNames(pool(true, 0, 0))).toEqual([]);
    expect(lootNames(pool(false, 3, 3))).toEqual(['without:a']);
    const empty = makeNPC({
      dropPool: { items: [], choose: { min: 2, max: 2 }, replace: true },
    });
    expect(lootNames(empty)).toEqual([]);
  });

  it('always drops held items unless the npc has DeathGrip', () => {
    const right = { name: 'sword' };
    const left = { name: 'shield' };
    const npc = makeNPC({
      items: {
        equipment: { [ItemSlot.RightHand]: right, [ItemSlot.LeftHand]: left },
      },
    });
    expect(lootNPCGet(npc)).toEqual([right, left]);
    const leftOnly = makeNPC({
      items: { equipment: { [ItemSlot.LeftHand]: left } },
    });
    expect(lootNPCGet(leftOnly)).toEqual([left]);
    state.deathGrip = true;
    expect(lootNPCGet(npc)).toEqual([]);
  });
});
