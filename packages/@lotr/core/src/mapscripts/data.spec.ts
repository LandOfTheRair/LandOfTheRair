import { groundChestIsLooted } from '@lotr/ground';
import type { IMapScriptData } from '@lotr/interfaces';
import { MapScriptActionType } from '@lotr/interfaces';
import { consoleError } from '@lotr/logger';
import { messageSendSimple } from '@lotr/messages';
import { darknessCreatePermanent } from '@lotr/visibility';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mapScriptDataHandleEvent, mapScriptDataSetup } from './data';

vi.mock('@lotr/content', () => ({
  itemCreate: (name: string) => name,
  itemCreateGold: (value: number) => `${value} gold`,
  itemExists: (name: string) => name !== 'Nothing',
}));
vi.mock('@lotr/ground', () => ({ groundChestIsLooted: vi.fn() }));
vi.mock('@lotr/logger', () => ({ consoleError: vi.fn() }));
vi.mock('@lotr/messages', () => ({ messageSendSimple: vi.fn() }));
vi.mock('@lotr/rng', () => ({
  rngLootChooseWithReplacement: (items: string[], count: number) =>
    items.slice(0, count),
}));
vi.mock('@lotr/visibility', () => ({ darknessCreatePermanent: vi.fn() }));

const script = (over: Partial<IMapScriptData> = {}): IMapScriptData => ({
  name: 'Script',
  chests: [],
  darkness: [],
  events: [],
  ...over,
});

const mapWith = (objects: Record<string, any>) =>
  ({
    name: 'Cave (party)',
    findInteractableByName: (n: string) => objects[n],
  }) as any;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(groundChestIsLooted).mockReturnValue(false);
});

describe('mapScriptDataSetup', () => {
  const chests = [
    {
      interactable: 'Chest 1',
      gold: 500,
      items: ['Scale', 'Scale'],
      randomItems: { choices: ['Sash', 'Ring'], count: 1 },
    },
  ];

  it.each([false, true])('fills chests, looted: %s', (looted) => {
    const chest: { searchItems?: string[] } = {};
    vi.mocked(groundChestIsLooted).mockReturnValue(looted);

    mapScriptDataSetup(script({ chests }), mapWith({ 'Chest 1': chest }));

    expect(groundChestIsLooted).toHaveBeenCalledWith('Cave (party)', 'Chest 1');
    expect(chest.searchItems).toEqual(
      looted ? undefined : ['500 gold', 'Scale', 'Scale', 'Sash'],
    );
  });

  it('fills a chest with items only', () => {
    const chest: { searchItems?: string[] } = {};

    mapScriptDataSetup(
      script({ chests: [{ interactable: 'Chest 1', items: ['Scale'] }] }),
      mapWith({ 'Chest 1': chest }),
    );

    expect(chest.searchItems).toEqual(['Scale']);
  });

  it('logs and skips unknown items and missing chests', () => {
    const chest: { searchItems?: string[] } = {};

    mapScriptDataSetup(
      script({
        chests: [
          { interactable: 'Chest 9', items: ['Scale'] },
          { interactable: 'Chest 1', items: ['Nothing', 'Scale'] },
        ],
      }),
      mapWith({ 'Chest 1': chest }),
    );

    expect(chest.searchItems).toEqual(['Scale']);
    expect(
      vi
        .mocked(consoleError)
        .mock.calls.map(([tag, e]) => [tag, (e as Error).message]),
    ).toEqual([
      ['MapScript:Script', 'Chest Chest 9 is not on Cave (party).'],
      ['MapScript:Script', 'Item Nothing does not exist.'],
    ]);
  });

  it('darkens tiles on the map it runs for', () => {
    mapScriptDataSetup(
      script({
        darkness: [
          { x: 1, y: 2 },
          { x: 3, y: 4 },
        ],
      }),
      mapWith({}),
    );

    expect(vi.mocked(darknessCreatePermanent).mock.calls).toEqual([
      ['Cave (party)', 1, 2],
      ['Cave (party)', 3, 4],
    ]);
  });
});

describe('mapScriptDataHandleEvent', () => {
  const doors = ['Door 1', 'Door 2', 'Door 9', 'Chest 1'];
  const events = [
    {
      event: 'on:tile',
      actions: [
        { type: MapScriptActionType.Message, message: 'Click.' },
        { type: MapScriptActionType.OpenDoors, doors },
      ],
    },
    {
      event: 'off:tile',
      actions: [{ type: MapScriptActionType.CloseDoors, doors }],
    },
  ];
  const map = mapWith({
    'Door 1': { id: 1, type: 'Door' },
    'Door 2': { id: 2, type: 'Door' },
    'Chest 1': { id: 3, type: 'TreasureChest' },
  });
  const trigger = {} as any;

  it.each([
    ['on:tile', [[1], [2]], [], 1],
    ['off:tile', [], [[1], [2]], 0],
    ['on:other', [], [], 0],
  ])('runs the actions for %s', (event, opened, closed, messages) => {
    const state = { openDoor: vi.fn(), closeDoor: vi.fn() };

    mapScriptDataHandleEvent(
      script({ events }),
      event,
      map,
      state as any,
      trigger,
    );

    expect(state.openDoor.mock.calls).toEqual(opened);
    expect(state.closeDoor.mock.calls).toEqual(closed);
    expect(vi.mocked(messageSendSimple).mock.calls).toEqual(
      messages ? [[trigger, 'Click.']] : [],
    );
  });
});
