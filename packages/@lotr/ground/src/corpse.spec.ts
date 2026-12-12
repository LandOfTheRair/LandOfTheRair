import type { IPlayer, ISimpleItem } from '@lotr/interfaces';
import { ItemClass, ItemSlot } from '@lotr/interfaces';
import type { LoggerTimer } from 'logger-timer';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Corpse from './corpse';

const state = vi.hoisted(() => ({
  log: [] as string[],
  settings: {} as Record<string, number | undefined>,
  playerRefs: {} as Record<string, ISimpleItem>,
  online: {} as Record<string, IPlayer>,
  maps: {} as Record<string, boolean>,
}));

vi.mock('@lotr/content', () => ({
  itemPropertyGet: (item: ISimpleItem & { itemClass?: string }) =>
    item.itemClass,
  settingGameGet: () => state.settings,
}));
vi.mock('@lotr/equipment', () => ({
  corpseMoveOntoMap: (item: ISimpleItem) => state.log.push(`move:${item.uuid}`),
  corpsePlayerRefGet: (username: string) => state.playerRefs[username],
  corpsePlayerRefRemove: (username: string) =>
    state.log.push(`refRemove:${username}`),
  corpsePlayerRefSet: (username: string, corpse: ISimpleItem) =>
    state.log.push(`refSet:${username}:${corpse.uuid}`),
  equipmentHandDrop: (_: IPlayer, hand: string) =>
    state.log.push(`drop:${hand}`),
  equipmentSlotSet: (player: IPlayer, slot: ItemSlot, item: unknown) => {
    state.log.push(`slot:${slot}:${String(item)}`);
    player.items.equipment[slot] = undefined;
  },
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (player: IPlayer, msg: { message: string }) =>
    state.log.push(`msg:${player.name}:${msg.message}`),
}));
vi.mock('@lotr/world', () => ({
  worldGetMapAndState: (map: string) => ({
    state: state.maps[map]
      ? {
          addItemsToGround: (x: number, y: number, items: ISimpleItem[]) =>
            state.log.push(
              `add:${map}:${x}:${y}:${items.map((i) => i.uuid).join(',')}`,
            ),
          removeItemFromGround: (
            x: number,
            y: number,
            itemClass: string,
            uuid: string,
          ) => state.log.push(`remove:${map}:${x}:${y}:${itemClass}:${uuid}`),
        }
      : undefined,
  }),
  worldPlayerGet: (username: string) => state.online[username],
}));

let c: typeof Corpse;

const timer = {
  startTimer: (id: string) => state.log.push(`start:${id}`),
  stopTimer: (id: string) => state.log.push(`stop:${id}`),
} as unknown as LoggerTimer;

const makeItem = (uuid: string, mods: Record<string, unknown> = {}) =>
  ({ uuid, name: uuid, mods }) as unknown as ISimpleItem;

const makePlayer = (
  hands: { left?: ISimpleItem; right?: ISimpleItem } = {},
): IPlayer =>
  ({
    name: 'Bob',
    username: 'bob',
    items: {
      equipment: {
        [ItemSlot.LeftHand]: hands.left,
        [ItemSlot.RightHand]: hands.right,
      },
    },
  }) as unknown as IPlayer;

beforeEach(async () => {
  vi.resetModules();
  vi.spyOn(Date, 'now').mockReturnValue(1000);
  state.log = [];
  state.settings = {};
  state.playerRefs = {};
  state.online = {};
  state.maps = { town: true, cave: true };
  c = await import('./corpse');
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('corpseAdd', () => {
  it('tracks an npc corpse with the default npc expiry', () => {
    const corpse = makeItem('c1');
    c.corpseAdd('town', corpse, 1, 2);
    expect(c.corpseRefGet('c1')).toBe(corpse);
    expect(state.log).toEqual([]);

    c.corpseTick(timer, { town: true });
    expect(state.log).not.toContain(`remove:town:1:2:${ItemClass.Corpse}:c1`);

    vi.spyOn(Date, 'now').mockReturnValue(1000 + 119_999);
    c.corpseTick(timer, { town: true });
    expect(state.log).not.toContain(`remove:town:1:2:${ItemClass.Corpse}:c1`);

    vi.spyOn(Date, 'now').mockReturnValue(1000 + 120_000);
    c.corpseTick(timer, { town: true });
    expect(state.log).toContain(`remove:town:1:2:${ItemClass.Corpse}:c1`);
  });

  it('tracks a player corpse by username with the default player expiry', () => {
    const corpse = makeItem('c1', { corpseUsername: 'bob' });
    c.corpseAdd('town', corpse, 1, 2);
    expect(state.log).toEqual(['refSet:bob:c1']);
    expect(c.corpseRefGet('bob')).toBe(corpse);

    vi.spyOn(Date, 'now').mockReturnValue(1000 + 499_999);
    c.corpseTick(timer, { town: true });
    expect(state.log.some((l) => l.startsWith('remove'))).toBe(false);

    vi.spyOn(Date, 'now').mockReturnValue(1000 + 500_000);
    c.corpseTick(timer, { town: true });
    expect(state.log.some((l) => l.startsWith('remove'))).toBe(true);
  });

  it('uses the configured expiry times', () => {
    state.settings = { playerExpire: 5, npcExpire: 3 };
    c.corpseAdd('town', makeItem('npc'), 1, 1);
    c.corpseAdd('town', makeItem('pc', { corpseUsername: 'bob' }), 2, 2);

    vi.spyOn(Date, 'now').mockReturnValue(1000 + 3000);
    c.corpseTick(timer, { town: true });
    expect(state.log.filter((l) => l.startsWith('remove'))).toEqual([
      `remove:town:1:1:${ItemClass.Corpse}:npc`,
    ]);

    vi.spyOn(Date, 'now').mockReturnValue(1000 + 5000);
    c.corpseTick(timer, { town: true });
    expect(state.log.filter((l) => l.startsWith('remove')).at(-1)).toBe(
      `remove:town:2:2:${ItemClass.Corpse}:pc`,
    );
  });
});

describe('corpseTick', () => {
  it('only rots corpses on active maps and times itself', () => {
    c.corpseAdd(
      'cave',
      makeItem('c1', { searchItems: [makeItem('loot')] }),
      3,
      4,
    );
    vi.spyOn(Date, 'now').mockReturnValue(999_999);
    c.corpseTick(timer, { town: true });
    expect(state.log).toEqual([
      'start:corpseexpiration-999999',
      'stop:corpseexpiration-999999',
    ]);

    state.log = [];
    c.corpseTick(timer, { cave: true });
    expect(state.log).toEqual([
      'start:corpseexpiration-999999',
      'add:cave:3:4:loot',
      `remove:cave:3:4:${ItemClass.Corpse}:c1`,
      'stop:corpseexpiration-999999',
    ]);
  });
});

describe('corpseRefGet', () => {
  it('prefers the player corpse ref, then username, then uuid', () => {
    const tracked = makeItem('c1', { corpseUsername: 'bob' });
    c.corpseAdd('town', tracked, 1, 1);
    expect(c.corpseRefGet('c1')).toBe(tracked);
    expect(c.corpseRefGet('bob')).toBe(tracked);

    const live = makeItem('live');
    state.playerRefs['bob'] = live;
    expect(c.corpseRefGet('bob')).toBe(live);
    expect(c.corpseRefGet('nobody')).toBeUndefined();
  });
});

describe('corpseRemove', () => {
  it('forgets the corpse everywhere', () => {
    const corpse = makeItem('c1', { corpseUsername: 'bob' });
    c.corpseAdd('town', corpse, 1, 1);
    c.corpseRemove(corpse);
    expect(c.corpseRefGet('c1')).toBeUndefined();
    c.corpsesSearch(['c1']);
    expect(state.log.some((l) => l.startsWith('add'))).toBe(false);
    expect(c.corpseRefGet('bob')).toBeUndefined();

    vi.spyOn(Date, 'now').mockReturnValue(999_999_999);
    state.log = [];
    c.corpseTick(timer, { town: true });
    expect(state.log.some((l) => l.startsWith('remove'))).toBe(false);
  });

  it('handles a corpse without mods', () => {
    c.corpseAdd('town', makeItem('c1'), 1, 1);
    c.corpseRemove({ uuid: 'c1' } as ISimpleItem);
    expect(c.corpseRefGet('c1')).toBeUndefined();
  });
});

describe('corpsesMapRemove', () => {
  it('forgets only corpses on that map', () => {
    c.corpseAdd('town', makeItem('a'), 1, 1);
    c.corpseAdd('cave', makeItem('b'), 1, 1);
    c.corpsesMapRemove('town');
    expect(c.corpseRefGet('a')).toBeUndefined();
    expect(c.corpseRefGet('b')).toBeDefined();
  });
});

describe('corpsePlayerRemove', () => {
  it('does nothing without a player corpse', () => {
    c.corpsePlayerRemove('bob');
    expect(state.log).toEqual([]);
  });

  it('takes the corpse out of the holder hands with a message', () => {
    const corpse = makeItem('c1', { corpseUsername: 'bob', lastHeldBy: 'al' });
    c.corpseAdd('town', corpse, 1, 1);
    state.playerRefs['bob'] = corpse;
    const holder = makePlayer({ right: corpse, left: corpse });
    holder.name = 'Al';
    state.online['al'] = holder;
    state.log = [];

    c.corpsePlayerRemove('bob');
    expect(state.log).toEqual([
      'refRemove:bob',
      `slot:${ItemSlot.RightHand}:undefined`,
      `slot:${ItemSlot.LeftHand}:undefined`,
      'msg:Al:Your corpse has turned to dust in your hands.',
    ]);
    expect(c.corpseRefGet('c1')).toBeUndefined();
  });

  it('leaves other held items alone', () => {
    const corpse = makeItem('c1', { lastHeldBy: 'al' });
    state.playerRefs['bob'] = corpse;
    const holder = makePlayer({
      right: makeItem('sword'),
      left: makeItem('shield'),
    });
    holder.name = 'Al';
    state.online['al'] = holder;

    c.corpsePlayerRemove('bob');
    expect(state.log).toEqual([
      'refRemove:bob',
      'msg:Al:Your corpse has turned to dust in your hands.',
    ]);
  });

  it('skips an offline holder', () => {
    state.playerRefs['bob'] = makeItem('c1', {
      lastHeldBy: 'al',
      lastMap: 'town',
    });
    c.corpsePlayerRemove('bob');
    expect(state.log).toEqual(['refRemove:bob']);
  });

  it('removes an unheld corpse from where it was last seen', () => {
    state.playerRefs['bob'] = makeItem('c1', {
      lastMap: 'town',
      lastX: 0,
      lastY: 0,
    });
    c.corpsePlayerRemove('bob');
    expect(state.log).toEqual([
      'refRemove:bob',
      `remove:town:0:0:${ItemClass.Corpse}:c1`,
    ]);
  });

  it('needs a full last position', () => {
    state.playerRefs['bob'] = makeItem('c1', { lastMap: 'town', lastY: 0 });
    c.corpsePlayerRemove('bob');
    state.playerRefs['bob'] = makeItem('c1', { lastMap: 'town', lastX: 0 });
    c.corpsePlayerRemove('bob');
    state.playerRefs['bob'] = makeItem('c1', { lastX: 0, lastY: 0 });
    c.corpsePlayerRemove('bob');
    expect(state.log).toEqual([
      'refRemove:bob',
      'refRemove:bob',
      'refRemove:bob',
    ]);
  });
});

describe('corpsesSearch', () => {
  it('drops every listed corpse loot at the first corpse', () => {
    const a = makeItem('a', { searchItems: [makeItem('l1'), makeItem('l2')] });
    const b = makeItem('b', { searchItems: [makeItem('l3')] });
    const d = makeItem('d');
    c.corpseAdd('town', a, 5, 6);
    c.corpseAdd('cave', b, 7, 8);
    c.corpseAdd('cave', d, 7, 8);

    c.corpsesSearch(['a', 'missing', 'd', 'b']);
    expect(state.log).toEqual(['add:town:5:6:l1,l2,l3']);
    expect(a.mods.searchItems).toEqual([]);
    expect(b.mods.searchItems).toEqual([]);
    expect(d.mods.searchItems).toBeUndefined();
  });

  it('needs the first corpse to be tracked', () => {
    c.corpseAdd('town', makeItem('a', { searchItems: [makeItem('l1')] }), 5, 6);
    c.corpsesSearch(['missing', 'a']);
    expect(state.log).toEqual([]);
  });
});

describe('corpseSearch', () => {
  it('drops the loot where the corpse is', () => {
    const a = makeItem('a', { searchItems: [makeItem('l1')] });
    c.corpseAdd('town', a, 5, 6);
    c.corpseSearch('a');
    expect(state.log).toEqual(['add:town:5:6:l1']);
    expect(a.mods.searchItems).toEqual([]);
  });

  it('skips untracked or unsearchable corpses', () => {
    c.corpseAdd('town', makeItem('a'), 5, 6);
    c.corpseSearch('a');
    c.corpseSearch('missing');
    expect(state.log).toEqual([]);
  });
});

describe('corpsesInHandsDelete', () => {
  it('removes only corpses from each hand', () => {
    const corpse = { ...makeItem('c'), itemClass: ItemClass.Corpse };
    c.corpsesInHandsDelete(
      makePlayer({ right: corpse, left: makeItem('sword') }),
    );
    c.corpsesInHandsDelete(
      makePlayer({ left: corpse, right: makeItem('sword') }),
    );
    c.corpsesInHandsDelete(makePlayer());
    expect(state.log).toEqual([
      `slot:${ItemSlot.RightHand}:undefined`,
      `slot:${ItemSlot.LeftHand}:undefined`,
    ]);
  });
});

describe('corpsesHeldDrop', () => {
  it('moves held corpses onto the map and drops them', () => {
    const right = { ...makeItem('r'), itemClass: ItemClass.Corpse };
    const left = { ...makeItem('l'), itemClass: ItemClass.Corpse };
    c.corpsesHeldDrop(makePlayer({ right, left }));
    expect(state.log).toEqual(['move:r', 'drop:right', 'move:l', 'drop:left']);
  });

  it('keeps anything that is not a corpse', () => {
    c.corpsesHeldDrop(
      makePlayer({ right: makeItem('r'), left: makeItem('l') }),
    );
    c.corpsesHeldDrop(makePlayer());
    expect(state.log).toEqual([]);
  });
});
