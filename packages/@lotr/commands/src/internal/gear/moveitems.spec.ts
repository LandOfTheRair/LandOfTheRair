import type * as Core from '@lotr/core';
import { setContentKey } from '@lotr/content';
import {
  groundEntireGet,
  groundItemAdd,
  groundItemRemove,
  groundItemsGet,
} from '@lotr/ground';
import type {
  IAccount,
  IItemDefinition,
  IMacroCommandArgs,
  IMapState,
  INPC,
  IPlayer,
  IServerGame,
  ISimpleItem,
} from '@lotr/interfaces';
import {
  Currency,
  ItemClass,
  ItemSlot,
  SilverPurchase,
} from '@lotr/interfaces';
import { lobbyAddUser } from '@lotr/lobby';
import { wsSetHandler } from '@lotr/transmission';
import { worldCharacterAdd, worldMapStateSet } from '@lotr/world';
import { sumBy } from 'lodash';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MoveItems } from './moveitems';

const t = vi.hoisted(() => ({
  locker: true,
  npcs: [] as unknown[],
  used: [] as string[],
  messages: [] as string[],
  updates: [] as string[],
}));

vi.mock('@lotr/core', async (orig) => {
  const core = await orig<typeof Core>();
  return {
    ...core,
    worldGetMapAndState: (map: string) => ({
      map: { getInteractableOfTypeAt: () => t.locker },
      state: core.worldGetMapAndState(map).state,
    }),
    itemUseInSlot: (_: unknown, p: IPlayer, slot: ItemSlot) =>
      t.used.push(`${slot}:${p.items.equipment[slot]?.name}`),
  };
});
vi.mock('@lotr/visibility', async (orig) => ({
  ...(await orig<object>()),
  targetGetFirstPossibleInViewRange: (_: IPlayer, find: string) =>
    t.npcs.find((n) => (n as INPC).uuid === find),
}));

const { Helm, Rock, Flower } = ItemClass;
const items = [
  { name: 'Cap', itemClass: Helm },
  { name: 'Band', itemClass: ItemClass.Ring },
  { name: 'Coat', itemClass: ItemClass.Robe },
  { name: 'Plate', itemClass: ItemClass.Breastplate },
  { name: 'Stick', itemClass: ItemClass.Wand },
  { name: 'Hard Cap', itemClass: Helm, requirements: { level: 50 } },
  { name: 'Junk', itemClass: Rock, value: 1 },
  { name: 'Log', itemClass: Rock, isSackable: false, isBeltable: false },
  { name: 'Petal', itemClass: Flower },
  { name: 'Weed', itemClass: Flower },
  { name: 'Nugget', itemClass: Rock, ounces: 10 },
  { name: 'Blob', itemClass: Rock, succorInfo: { map: 'a', x: 1, y: 1 } },
  { name: 'Body', itemClass: ItemClass.Corpse },
  { name: 'Gold Coin', itemClass: ItemClass.Coin },
].map((i) => ({
  stats: {},
  value: 100,
  isSackable: true,
  isBeltable: true,
  ...i,
})) as unknown as IItemDefinition[];
const classOf = (name: string) => items.find((i) => i.name === name)!.itemClass;

setContentKey('items', Object.fromEntries(items.map((i) => [i.name, i])));
const traits = [
  'AncientBartering',
  'MagicalStrikes',
  'ReflectiveCoating',
  'UnarmoredSavant',
];
setContentKey(
  'traits',
  Object.fromEntries(traits.map((name) => [name, { name }])) as never,
);
setContentKey('materialStorage', {
  layouts: [],
  slots: {
    Petals: { items: ['Petal'], sprite: 1 },
    Weeds: { items: ['Weed'], sprite: 1 },
    Ore: { items: ['Nugget'], sprite: 1, withdrawInOunces: true },
  },
} as never);
setContentKey('settings', {
  character: {},
  inventory: {
    sackSize: 4,
    beltSize: 3,
    pouchSize: 2,
    lockerSize: 3,
    materialSize: 20,
  },
  classConfig: { Mage: { canBeEncumbered: false } },
} as never);

wsSetHandler({
  sendToSocket: (_, data) => {
    if (data.message) t.messages.push(data.message);
  },
  broadcast: () => undefined,
});

let uuid = 0;
const item = (name: string, mods: object = {}) =>
  ({ name, uuid: `id-${uuid++}`, mods }) as ISimpleItem;
const fill = (count: number) =>
  Array.from({ length: count }, () => item('Junk'));
const coins = () => item('Gold Coin', { value: 25, currency: Currency.Gold });

const X = 5;
const Y = 6;
const { RightHand, LeftHand, Head } = ItemSlot;

const account = (purchases: SilverPurchase[]) =>
  lobbyAddUser('hero', {
    premium: {
      silverPurchases: Object.fromEntries(purchases.map((p) => [p, 1])),
    },
  } as unknown as IAccount);

const playerMake = () => {
  const made = {
    uuid: 'hero',
    name: 'Hero',
    username: 'hero',
    map: 'Town',
    x: X,
    y: Y,
    level: 10,
    baseClass: 'Mage',
    allegiance: 'None',
    hp: { current: 1, minimum: 0, maximum: 1 },
    stats: {},
    totalStats: {},
    allTraits: {},
    learnedSpells: {},
    runes: [],
    traits: { traitsLearned: {} },
    quests: { questStats: {} },
    effects: { buff: [], debuff: [], outgoing: [], incoming: [], _hash: {} },
    dailyItems: {},
    currency: { [Currency.Gold]: 1000 },
    items: {
      equipment: {},
      belt: { items: [] },
      sack: { items: [] },
      buyback: [],
    },
    lockers: { lockers: { bank: { items: [] } } },
    accountLockers: {
      lockers: { Shared: { items: [] } },
      pouch: { items: [] },
      materials: {},
    },
  } as unknown as IPlayer;
  worldCharacterAdd(made);
  return made;
};

const moveItems = new MoveItems({} as IServerGame);
let player: IPlayer;

const move = (alias: string, ...arrayArgs: string[]) => {
  t.messages = [];
  moveItems.execute(player, {
    calledAlias: alias,
    arrayArgs,
  } as unknown as IMacroCommandArgs);
  return t.messages;
};

const names = (list: Array<ISimpleItem | undefined>) =>
  list.map((i) => i?.name);
const equipped = (slot: ItemSlot) => player.items.equipment[slot]?.name;
const hands = () => [equipped(RightHand), equipped(LeftHand)];
const bank = () => player.lockers.lockers.bank!.items;
const pouch = () => player.accountLockers.pouch.items;
const materials = () => player.accountLockers.materials;
const gold = () => player.currency[Currency.Gold];
const groundStacks = () => Object.values(groundEntireGet('Town', X, Y)).flat();
const ground = () => groundStacks().map((g) => `${g.item.name}x${g.count}`);
const drop = (dropped: ISimpleItem, count = 1) => {
  for (let i = 0; i < count; i++) groundItemAdd('Town', X, Y, dropped);
  return dropped;
};

const seller = (extra: object = {}) => ({
  uuid: 'npc',
  name: 'Seller',
  x: X,
  y: Y,
  behaviors: [
    {
      vendorCurrency: Currency.Gold,
      vendorItems: [item('Cap', { value: 100 }), item('Petal', { value: 100 })],
      vendorDailyItems: [{ ...item('Cap', { value: 100 }), uuid: 'daily-cap' }],
    },
  ],
  ...extra,
});

worldMapStateSet('Town', {
  getItemsFromGround: groundItemsGet.bind(null, 'Town'),
  removeItemFromGround: groundItemRemove.bind(null, 'Town'),
  addItemToGround: groundItemAdd.bind(null, 'Town'),
  triggerFullUpdateForPlayer: () => undefined,
  triggerPlayerUpdateInRadius: () => t.updates.push('player'),
  triggerGroundUpdateInRadius: () => t.updates.push('ground'),
} as unknown as IMapState);

beforeEach(() => {
  Object.entries(groundEntireGet('Town', X, Y)).forEach(([itemClass, stacks]) =>
    [...stacks].forEach((g) =>
      groundItemRemove(
        'Town',
        X,
        Y,
        itemClass as ItemClass,
        g.item.uuid,
        g.count,
      ),
    ),
  );
  t.locker = true;
  t.npcs = [seller()];
  t.used = [];
  t.updates = [];
  player = playerMake();
  account([SilverPurchase.MagicPouch, SilverPurchase.SharedLockers]);
});

const equip = (slot: ItemSlot, i: ISimpleItem, arg: string = slot) => {
  player.items.equipment[slot] = i;
  return arg;
};
const put = (list: ISimpleItem[], i: ISimpleItem, prefix = '') =>
  `${prefix}${list.push(i) - 1}`;

// puts the item where a move takes it from, and returns the slot argument
const sources: Record<string, (i: ISimpleItem) => string> = {
  R: (i) => equip(RightHand, i),
  L: (i) => equip(LeftHand, i),
  E: (i) => equip(Head, i),
  B: (i) => put(player.items.belt.items, i),
  S: (i) => put(player.items.sack.items, i),
  D: (i) => put(pouch(), i),
  W: (i) => put(bank(), i, 'W:bank:'),
  O: (i) => {
    i.mods.buybackValue = 40;
    return put(player.items.buyback, i, 'npc:');
  },
  G: (i) => `${classOf(i.name)}:${drop(i).uuid}`,
  M: (i) => `npc:v:${i.name === 'Cap' ? 0 : 1}`,
  K: () => {
    materials().Petals = 3;
    return 'K:Petals';
  },
  C: () => '30',
};

const contents: Record<string, () => Array<string | undefined>> = {
  R: () => [equipped(RightHand)].filter(Boolean),
  L: () => [equipped(LeftHand)].filter(Boolean),
  E: () => [equipped(Head)].filter(Boolean),
  B: () => names(player.items.belt.items),
  S: () => names(player.items.sack.items),
  D: () => names(pouch()),
  W: () => names(bank()),
  O: () => names(player.items.buyback),
  M: () => names(player.items.buyback),
  G: ground,
  K: () => Object.entries(materials()).map(([k, v]) => `${k}:${v}`),
};

const destArgs: Record<string, string> = { M: 'npc', W: 'W:bank' };
const toHand = ['C', 'E', 'B', 'S', 'W', 'O', 'G', 'M', 'K', 'D'];
const movedName = (src: string, dest = '') => {
  if (src === 'C') return 'Gold Coin';
  return src === 'K' || dest === 'K' ? 'Petal' : 'Cap';
};

describe('every move', () => {
  it('has the expected moves', () => {
    expect(moveItems.aliases).toHaveLength(84);
  });

  it.each(moveItems.aliases)('%s', (alias) => {
    const [src, dest] = alias.split('t') as [string, string];
    const name = movedName(src, dest);
    const slot = sources[src]!(item(name));
    const isBulkBuy = src === 'M' && !['R', 'L'].includes(dest);
    const sold = dest === 'M';

    const messages = move(
      alias,
      slot,
      isBulkBuy ? '1' : (destArgs[dest] ?? ''),
    );

    const placed = { K: 'Petals:1', G: `${name}x1` }[dest] ?? name;
    expect(contents[dest]!()).toEqual([placed]);
    expect(messages).toEqual(sold ? ['You sold the helm for 23 gold.'] : []);

    if (src === 'K') expect(materials().Petals).toBe(2);
    else if (!['M', 'C'].includes(src)) expect(contents[src]!()).toEqual([]);

    const cost = { C: 30, M: 100, O: 40 }[src] ?? 0;
    expect(gold()).toBe(1000 - cost + (sold ? 23 : 0));
  });
});

describe('hands', () => {
  it.each(toHand)('%s moves the held item to the other hand', (src) => {
    const slot = sources[src]!(item('Cap'));
    equip(RightHand, item('Junk'));
    move(`${src}tR`, slot);
    expect(hands()).toEqual([movedName(src), 'Junk']);

    player = playerMake();
    const otherSlot = sources[src]!(item('Cap'));
    equip(LeftHand, item('Junk'));
    move(`${src}tL`, otherSlot);
    expect(hands()).toEqual(['Junk', movedName(src)]);
  });

  it.each(toHand)('%s is refused when both are full', (src) => {
    const slot = sources[src]!(item('Cap'));
    equip(RightHand, item('Junk'));
    equip(LeftHand, item('Log'));
    const state = () =>
      JSON.stringify([
        player.items,
        player.lockers,
        player.accountLockers,
        player.currency,
        groundStacks(),
      ]);
    const before = state();

    expect(move(`${src}tR`, slot)).toEqual(['Your hands are full.']);
    expect(move(`${src}tL`, slot)).toEqual(['Your hands are full.']);
    expect(state()).toBe(before);
  });

  it('swaps hands, even when one is empty', () => {
    equip(RightHand, item('Cap'));
    equip(LeftHand, item('Junk'));
    move('RtL');
    expect(hands()).toEqual(['Junk', 'Cap']);
    move('LtR');
    expect(hands()).toEqual(['Cap', 'Junk']);

    player = playerMake();
    equip(LeftHand, item('Cap'));
    expect(move('RtL')).toEqual([]);
    expect(hands()).toEqual(['Cap', undefined]);
  });

  it.each(['S', 'D', 'B', 'E', 'G', 'M', 'W', 'K'])(
    'needs a held item for %s',
    (dest) => {
      const args = ['', destArgs[dest] ?? ''];
      const empty = ["You aren't holding anything in that hand!"];
      expect(move(`Lt${dest}`, ...args)).toEqual(empty);
      expect(move(`Rt${dest}`, ...args)).toEqual(empty);
    },
  );
});

describe('sources', () => {
  it('refuses unknown moves', () => {
    const invalid = ['Invalid item move destination.'];
    expect(move('XtR')).toEqual(['Invalid item move origin.']);
    Object.keys(sources).forEach((src) => {
      expect(move(`${src}tX`, '0')).toEqual(invalid);
    });
    ['G', 'M', 'O', 'W', 'K'].forEach((src) => {
      expect(move(`${src}tR`, '')).toEqual(invalid);
    });
  });

  it.each([
    ['EtR', Head, "You don't have anything equipped there!"],
    ['BtR', '0', "You don't have an item there!"],
    ['StR', '0', "You don't have an item there!"],
    ['DtR', '0', "You don't have an item there!"],
    ['OtR', 'npc:0', "You don't have an item there!"],
    ['WtR', 'W:bank:0', "You don't have an item there!"],
    ['WtR', 'W:nope:0', 'Invalid item move origin.'],
    ['GtR', 'Helm', 'No items to grab.'],
    ['GtR', ':x', 'Invalid item move origin.'],
    ['KtR', 'K:nope', 'Invalid item move origin.'],
    ['KtR', 'K:Petals', 'You cannot take that many items!'],
    ['MtR', 'npc:v:9', 'Invalid item move origin.'],
  ])('%s from %s is refused when nothing is there', (alias, slot, message) => {
    expect(move(alias, slot)).toEqual([message]);
    expect(hands()).toEqual([undefined, undefined]);
  });

  it('does not treat hands as equipment', () => {
    equip(RightHand, item('Cap'));
    expect(move('EtL', RightHand)).toEqual([
      "You don't have anything equipped there!",
    ]);
    expect(hands()).toEqual(['Cap', undefined]);
  });

  it('caps withdrawn gold at what the player has', () => {
    expect([...move('CtR', '0'), ...move('CtR', 'abc')]).toEqual([]);
    expect(hands()).toEqual([undefined, undefined]);

    move('CtR', '5000.5');
    expect(player.items.equipment[RightHand]?.mods.value).toBe(1000);
    expect(gold()).toBe(0);
  });

  it('withdraws materials by the ounce', () => {
    materials().Ore = 8;
    move('KtR', 'K:Ore', '5.9');
    expect(player.items.equipment[RightHand]?.mods.ounces).toBe(5);
    expect(materials().Ore).toBe(3);

    move('KtL', 'K:Ore', '50');
    expect(player.items.equipment[LeftHand]?.mods.ounces).toBe(3);
    expect(materials().Ore).toBe(0);
  });

  it('checks the merchant before a buyback', () => {
    const slot = sources.O!(item('Cap'));
    player.currency[Currency.Gold] = 39;
    expect(move('OtR', slot)).toEqual([
      'You cannot afford to buy that item back!',
    ]);
    delete player.items.buyback[0]!.mods.buybackValue;
    expect(move('OtR', slot)).toEqual(['You cannot buy back that item!']);
    t.npcs = [seller({ x: X + 3 })];
    expect(move('OtR', slot)).toEqual([
      'You are too far away from that person!',
    ]);
    t.npcs = [];
    expect(move('OtR', slot)).toEqual(['You do not see that person.']);
    expect(contents.O!()).toEqual(['Cap']);
  });

  it.each(['B', 'S', 'W', 'O'])('%s takes the chosen slot', (src) => {
    sources[src]!(item('Junk'));
    const slot = sources[src]!(item('Cap'));
    sources[src]!(item('Log'));
    move(`${src}tR`, slot);
    expect(contents[src]!()).toEqual(['Junk', 'Log']);
    expect(equipped(RightHand)).toBe('Cap');
  });

  it('D takes the chosen slot', () => {
    sources.D!(item('Junk'));
    move('DtR', sources.D!(item('Cap')));
    expect(contents.D!()).toEqual(['Junk']);
    expect(equipped(RightHand)).toBe('Cap');
  });
});

describe('destinations', () => {
  it('refuses items that do not fit', () => {
    const slot = sources.W!(item('Log'));
    expect(move('WtS', slot)).toEqual(['That item cannot fit in your sack.']);
    expect(move('WtB', slot)).toEqual(['That item cannot fit in your belt.']);
    expect(move('WtE', slot)).toEqual(["That item doesn't fit there."]);
    expect(contents.W!()).toEqual(['Log']);

    equip(RightHand, item('Body'));
    expect(move('RtD')).toEqual(['That item cannot fit in your pouch!']);
    expect(move('RtW', '', 'W:bank')).toEqual([
      'That item cannot fit in your wardrobe!',
    ]);
    equip(RightHand, item('Cap'));
    expect(move('RtK')).toEqual(['That is not a material!']);
  });

  it('refuses a full container', () => {
    equip(RightHand, item('Cap'));
    player.items.sack.items = fill(4);
    expect(move('RtS')).toEqual(['That item cannot fit in your sack.']);
    player.items.belt.items = fill(3);
    expect(move('RtB')).toEqual(['That item cannot fit in your belt.']);
    player.accountLockers.pouch.items = fill(2);
    expect(move('RtD')).toEqual(['Your pouch is full.']);
    player.lockers.lockers.bank!.items = fill(3);
    expect(move('RtW', '', 'W:bank')).toEqual([
      'That item cannot fit in your wardrobe!',
    ]);
    expect(equipped(RightHand)).toBe('Cap');
  });

  it('turns sacked coins into gold', () => {
    equip(RightHand, coins());
    player.items.sack.items = fill(4);
    move('RtS');
    expect(gold()).toBe(1025);
    expect(hands()).toEqual([undefined, undefined]);
    expect(player.items.sack.items).toHaveLength(4);
  });

  it('needs to be at a locker', () => {
    const away = ['You are not near a locker!'];
    const slot = sources.W!(item('Petal'));
    const material = sources.K!(item('Petal'));
    equip(RightHand, item('Petal'));
    t.locker = false;

    expect(move('WtL', slot)).toEqual(away);
    expect(move('KtL', material)).toEqual(away);
    expect(move('RtK')).toEqual(away);
    expect(move('RtW', '', 'W:bank')).toEqual(away);
  });

  it('only uses lockers the account has', () => {
    equip(RightHand, item('Petal'));
    expect([...move('RtW', '', ''), ...move('RtW', '', 'W:nope')]).toEqual([]);
    expect(equipped(RightHand)).toBe('Petal');
    move('RtW', '', 'W:Shared');
    expect(names(player.accountLockers.lockers.Shared!.items)).toEqual([
      'Petal',
    ]);

    account([]);
    equip(RightHand, item('Petal'));
    expect(move('RtW', '', 'W:Shared')).toEqual([
      'You do not have a shared wardrobe!',
    ]);
    expect(move('RtD')).toEqual([]);
    expect(equipped(RightHand)).toBe('Petal');
  });

  it('refuses equipment that cannot be worn', () => {
    equip(RightHand, item('Hard Cap'));
    expect(move('RtE')).toEqual([
      'You are not high enough level for this item!',
    ]);
    equip(RightHand, item('Cap'));
    equip(Head, item('Cap'));
    expect(move('RtE')).toEqual(['You already have something equipped there!']);
    equip(RightHand, item('Stick'));
    expect(move('RtE')).toEqual(["That item doesn't fit there."]);
  });

  it('fills ring and robe slots in order', () => {
    const { Ring1, Ring2, Armor, Robe1, Robe2 } = ItemSlot;
    const full = ["That item doesn't fit there."];
    const wear = (name: string) => {
      equip(RightHand, item(name));
      return move('RtE');
    };

    wear('Band');
    expect([Ring1, Ring2].map(equipped)).toEqual(['Band', undefined]);
    wear('Band');
    expect([Ring1, Ring2].map(equipped)).toEqual(['Band', 'Band']);
    expect(wear('Band')).toEqual(full);

    const robes = () => [Armor, Robe1, Robe2].map(equipped);
    wear('Coat');
    expect(robes()).toEqual(['Coat', undefined, undefined]);
    expect(wear('Plate')).toEqual(full);
    wear('Coat');
    expect(robes()).toEqual(['Coat', 'Coat', undefined]);
    wear('Coat');
    expect(robes()).toEqual(['Coat', 'Coat', 'Coat']);
    expect(wear('Coat')).toEqual(full);
  });

  it('refuses a sale the merchant would not take', () => {
    const sell = (sold: ISimpleItem, who = 'npc') => {
      equip(RightHand, sold);
      return move('RtM', '', who)[0];
    };
    expect(sell(item('Cap'), '')).toBe('You do not see anyone nearby!');
    expect(sell(item('Cap'), 'nobody')).toBe('You do not see that person.');
    expect(sell(item('Cap', { owner: 'x' }))).toBe('You do not own that item!');
    expect(sell(item('Body'))).toBe('Ew! Get that off my counter.');
    expect(sell(item('Body'), 'nobody')).toBe('You do not see that person.');
    expect(sell(coins())).toBe('Why would you think I would buy currency?');
    expect(sell(item('Junk'))).toBe("The merchant won't accept that.");
    t.npcs = [seller({ x: X + 3 })];
    expect(sell(item('Cap'))).toBe('You are too far away from that person!');
    t.npcs = [seller({ behaviors: [] })];
    expect(sell(item('Cap'))).toBe('That person is not a merchant!');
    expect(equipped(RightHand)).toBe('Cap');
  });

  it.each(['R', 'L', 'S', 'D'])(
    'deposits ounces from %s until the material is full',
    (src) => {
      materials().Ore = 5;
      expect(move(`${src}tK`, sources[src]!(item('Nugget')))).toEqual([]);
      expect(materials().Ore).toBe(15);
      expect(contents[src]!()).toEqual([]);

      const left = item('Nugget');
      const slot = sources[src]!(left);
      move(`${src}tK`, slot);
      expect(materials().Ore).toBe(20);
      expect(left.mods.ounces).toBe(5);
      expect(contents[src]!()).toEqual(['Nugget']);

      expect(move(`${src}tK`, slot)).toEqual([
        'You have no more space for that material!',
      ]);
    },
  );

  it('uses a succor item instead of dropping it', () => {
    move('RtG', sources.R!(item('Blob')));
    player = playerMake();
    move('StG', sources.S!(item('Blob')));
    move('BtG', sources.B!(item('Blob')));
    expect(t.used).toEqual([
      'rightHand:Blob',
      'rightHand:Blob',
      'leftHand:Blob',
    ]);
    expect([...contents.S!(), ...contents.B!(), ...ground()]).toEqual([]);

    expect(move('StG', sources.S!(item('Blob')))).toEqual([
      'You need an empty hand to do that!',
    ]);
    expect(contents.S!()).toEqual(['Blob']);
  });
});

describe('ground pickup', () => {
  it('takes one from a stack', () => {
    const stack = drop(item('Cap'), 3);
    move('GtR', `Helm:${stack.uuid}`);
    move('GtE', `Helm:${stack.uuid}`);
    expect(ground()).toEqual(['Capx1']);
    expect(player.items.equipment[RightHand]?.uuid).not.toBe(stack.uuid);
  });

  it.each([
    ['S', 4],
    ['B', 3],
    ['D', 2],
    ['W', 3],
  ])('fills %s from the pile and leaves the rest', (dest, size) => {
    drop(item('Cap'), 3);
    drop(item('Cap', { owner: 'hero' }), 3);
    expect(move(`Gt${dest}`, 'Helm', destArgs[dest] ?? '')).toEqual([]);
    expect(contents[dest]!()).toEqual(Array(size).fill('Cap'));
    expect(sumBy(groundStacks(), 'count')).toBe(6 - size);
  });

  it('checks each stack against the container', () => {
    drop(item('Junk'));
    drop(item('Log'), 2);
    expect(move('GtS', 'Rock')).toEqual(['That item cannot fit in your sack.']);
    expect(contents.S!()).toEqual(['Junk']);
    expect(ground()).toEqual(['Logx2']);
  });

  it('takes coins into a full sack', () => {
    player.items.sack.items = fill(4);
    drop(coins());
    move('GtS', 'Coin');
    expect(gold()).toBe(1025);
    expect(ground()).toEqual([]);
  });

  it('says nothing when the pouch is full', () => {
    player.accountLockers.pouch.items = fill(2);
    drop(item('Cap'));
    expect(move('GtD', 'Helm')).toEqual([]);
    expect(ground()).toEqual(['Capx1']);
  });

  it('does not pick up set traps', () => {
    const trap = drop(
      item('Junk', { itemClass: ItemClass.TrapSet, trapSetBy: 'hero' }),
    );
    expect(move('GtR', `TrapSet:${trap.uuid}`)).toEqual(['No items to grab.']);
  });

  it('deposits materials up to the space left', () => {
    materials().Petals = 18;
    drop(item('Petal'), 3);
    expect(move('GtK', 'Flower')).toEqual([]);
    expect(materials().Petals).toBe(20);
    expect(move('GtK', 'Flower')).toEqual([]);
    expect(ground()).toEqual(['Petalx1']);

    materials().Petals = 21;
    expect(move('GtK', 'Flower')).toEqual([
      'You have no more space for that material!',
    ]);
  });

  it('deposits ounces only when the whole stack fits', () => {
    materials().Ore = 5;
    drop(item('Nugget'), 2);
    expect(move('GtK', 'Rock')).toEqual([
      'There is not enough space for all these items!',
    ]);
    materials().Ore = 0;
    move('GtK', 'Rock');
    expect(materials().Ore).toBe(20);
    expect(ground()).toEqual([]);
  });

  it('deposits every stack of a class', () => {
    drop(item('Petal'));
    drop(item('Petal'));
    drop(item('Weed'));
    drop(item('Petal'));
    expect(move('GtK', 'Flower')).toEqual([]);
    expect(contents.K!()).toEqual(['Petals:3', 'Weeds:1']);
    expect(ground()).toEqual([]);
  });

  it('refuses a pile that is not a material', () => {
    drop(item('Cap'));
    expect(move('GtK', 'Helm')).toEqual(['That is not a material!']);
  });
});

describe('merchants', () => {
  it('refuses a bad purchase', () => {
    const poor = ['You do not have enough to buy that!'];
    player.currency[Currency.Gold] = 99;
    equip(RightHand, item('Junk'));
    equip(LeftHand, item('Junk'));
    expect(move('MtR', 'npc:v:0')).toEqual(poor);
    expect(move('MtL', 'npc:v:0')).toEqual(poor);
    t.npcs = [seller({ behaviors: [] })];
    expect(move('MtR', 'npc:v:0')).toEqual(['That person is not a merchant!']);
    t.npcs = [seller({ x: X + 3 })];
    expect(move('MtR', 'npc:v:0')).toEqual([
      'You are too far away from that person!',
    ]);
    t.npcs = [];
    expect(move('MtR', 'npc:v:0')).toEqual(['You do not see that person.']);
  });

  it.each([
    ['S', 4],
    ['B', 3],
    ['D', 2],
  ])('buys into %s up to the amount, the space and the gold', (dest, size) => {
    move(`Mt${dest}`, 'npc:v:0', '1');
    expect(contents[dest]!()).toHaveLength(1);
    move(`Mt${dest}`, 'npc:v:0', '10');
    expect(contents[dest]!()).toHaveLength(size);
    expect(gold()).toBe(1000 - 100 * size);

    player = playerMake();
    player.currency[Currency.Gold] = 150;
    expect(move(`Mt${dest}`, 'npc:v:0', '2')).toEqual([]);
    expect(contents[dest]!()).toEqual(['Cap']);
    expect(gold()).toBe(50);
  });

  it('sells back for what was paid', () => {
    move('MtR', 'npc:v:0');
    move('MtS', 'npc:v:0', '1');
    const [held, sacked] = [
      player.items.equipment[RightHand],
      player.items.sack.items[0],
    ];
    expect([held?.mods.sellValue, sacked?.mods.sellValue]).toEqual([100, 100]);
  });

  it.each(['R', 'L', 'S', 'B', 'D'])(
    'sells a daily item once into %s',
    (dest) => {
      move(`Mt${dest}`, 'npc:d:0', '3');
      expect(contents[dest]!()).toEqual(['Cap']);
      expect(move(`Mt${dest}`, 'npc:d:0', '3')).toEqual([
        '**Seller**: Those are sold out for today, come back later!',
      ]);
    },
  );

  it.each(['S', 'B', 'D'])(
    'does not count a daily item the player cannot afford into %s',
    (dest) => {
      player.currency[Currency.Gold] = 99;
      expect(move(`Mt${dest}`, 'npc:d:0', '1')).toEqual([]);
      expect(player.dailyItems).toEqual({});
    },
  );

  it('counts a daily item that was never placed', () => {
    move('MtS', 'npc:d:0', '0');
    expect(contents.S!()).toEqual([]);
    expect(player.dailyItems['daily-cap']).toBeGreaterThan(0);

    player = playerMake();
    player.accountLockers.pouch.items = fill(2);
    expect(move('MtD', 'npc:d:0', '1')).toEqual([]);
    expect(player.dailyItems['daily-cap']).toBeGreaterThan(0);
    expect(gold()).toBe(1000);
  });
});

it('updates nearby players and the ground', () => {
  move('StB', sources.S!(item('Cap')));
  expect(t.updates).toEqual([]);
  move('BtR', '0');
  expect(t.updates).toEqual(['player']);
  t.updates = [];
  move('RtG');
  expect(t.updates).toEqual(['player', 'ground']);
});
