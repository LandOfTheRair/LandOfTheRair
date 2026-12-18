import type { IDialogAction, INPC, IPlayer } from '@lotr/interfaces';
import {
  Direction,
  GameServerResponse,
  MessageType,
  TrackedStatistic,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dialogActionHandle, dialogCommandHandle } from './dialogaction';

const n = vi.hoisted(() => ({
  log: [] as unknown[],
  dist: 0,
  owned: true,
  holiday: false,
  stat: 10,
  has: [] as string[],
  complete: [] as string[],
  canStart: true,
  quests: {} as Record<string, { messages: Record<string, string> }>,
  progress: {} as Record<string, { items?: string[] }>,
  effect: false,
  upgradeable: true,
  daily: 0,
  dailyCan: true,
  visible: true,
  settings: {} as Record<string, unknown>,
  state: undefined as unknown,
}));

vi.mock('lodash', async (orig) => ({
  ...(await orig<{ default: object }>()).default,
  sample: (arr: unknown[]) => arr[0],
}));
vi.mock('@lotr/characters', () => ({
  addStatistic: (p: IPlayer, s: string) => n.log.push(['stat', p.uuid, s]),
  getStat: (_: IPlayer, s: string) => {
    n.log.push(['getStat', s]);
    return n.stat;
  },
  playerGetCurrentDaily: () => n.daily,
  achievementEarn: (p: IPlayer, a: string) => n.log.push(['ach', p.uuid, a]),
}));
vi.mock('@lotr/quests', () => ({
  questHas: (_: IPlayer, q: string) => n.has.includes(q),
  questCanStart: () => n.canStart,
  questStart: (_: IPlayer, q: string) => n.log.push(['start', q]),
  questIsComplete: (_: IPlayer, q: string) => n.complete.includes(q),
  questProgressGet: (_: IPlayer, q: string) => (n.progress[q] ??= {}),
  questMessageFormat: (_: IPlayer, q: string, m: string) => `${q}>${m}`,
  questComplete: (_: IPlayer, ...args: string[]) =>
    n.log.push(['complete', ...args]),
}));
vi.mock('@lotr/content', () => ({
  dailyQuestCanDo: (_: IPlayer, npcName: string) => {
    n.log.push(['canDo', npcName]);
    return n.dailyCan;
  },
  isHoliday: (h: string) => {
    n.log.push(['holiday', h]);
    return n.holiday;
  },
  itemCanBeUpgraded: () => n.upgradeable,
  itemIsOwnedBy: () => n.owned,
  itemPropertyGet: (target: any, prop: string) => target[prop],
  questGet: (q: string) => n.quests[q],
  settingGameGet: (c: string, k: string) => n.settings[`${c}.${k}`],
  itemCreate: (name: string) => ({ name, uuid: `new-${name}`, mods: {} }),
  itemUpgrade: (target: any, up: string) =>
    n.log.push(['upgrade', target.uuid, up]),
}));
vi.mock('@lotr/transmission', () => ({
  transmissionSendResponseToAccount: (u: string, t: string, d: unknown) =>
    n.log.push(['send', u, t, d]),
}));
vi.mock('@lotr/world', () => ({
  worldMapStateGetForCharacter: () => n.state,
}));
vi.mock('./npcdeath', () => ({
  npcDie: (c: INPC) => n.log.push(['die', c.uuid, c.hp.current, c.dir]),
  npcDieFake: (c: INPC) => n.log.push(['fakeDie', c.uuid]),
}));
vi.mock('@lotr/currency', () => ({
  gainCurrency: (p: IPlayer, a: number, c: string) =>
    n.log.push(['gold', p.uuid, a, c]),
}));
vi.mock('@lotr/logger', () => ({
  consoleError: (t: string, e: Error) => n.log.push(['err', t, e.message]),
}));
vi.mock('@lotr/shared', () => ({ distanceFrom: () => n.dist }));
vi.mock('@lotr/visibility', () => ({
  visibilityCanSeeThroughStealthOf: () => n.visible,
}));
vi.mock('@lotr/inventory', () => ({
  inventoryRemoveItemsFromSackByUUID: (p: IPlayer, uuids: string[]) =>
    n.log.push(['sackRemove', uuids]),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (p: IPlayer, m: unknown, t?: unknown) =>
    n.log.push(['msg', p.uuid, m, t]),
  messageSendLogToRadius: (c: INPC, r: number, m: unknown) =>
    n.log.push(['radius', c.uuid, r, m]),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (t: INPC, s: INPC, e: string, o: unknown) =>
    n.log.push(['effect', t.uuid, s.uuid, e, o]),
}));
vi.mock('@lotr/effects', () => ({ hasEffect: () => n.effect }));
vi.mock('@lotr/equipment', () => ({
  equipmentSlotSet: (p: IPlayer, slot: string, target?: { name: string }) => {
    (p.items.equipment as any)[slot] = target;
    n.log.push(['slot', slot, target?.name]);
  },
}));

const item = (name: string, extra: object = {}) => ({
  name,
  uuid: `${name}-id`,
  mods: {},
  ...extra,
});

function playerMake(extra: Record<string, unknown> = {}): IPlayer {
  return {
    uuid: 'me',
    username: 'meuser',
    name: 'Me',
    level: 10,
    items: { equipment: {}, sack: { items: [] } },
    ...extra,
  } as unknown as IPlayer;
}

const npc = (extra: object = {}) =>
  ({
    uuid: 'npc',
    npcId: 'Guard',
    name: 'Guard',
    sprite: 4,
    x: 5,
    y: 6,
    ...extra,
  }) as unknown as INPC;

const act = (a: object, p = playerMake(), np = npc()) =>
  dialogActionHandle(a as IDialogAction, np, p);

const say = (message: string) => ({ type: 'chat', message });
const stop = { type: 'takeItem', slot: [], item: { name: 'x' } };
const branches = {
  checkPassActions: [say('pass')],
  checkFailActions: [say('fail')],
};

beforeEach(() => {
  n.log = [];
  n.dist = 0;
  n.owned = true;
  n.holiday = false;
  n.stat = 10;
  n.has = [];
  n.complete = [];
  n.canStart = true;
  n.quests = { Q: { messages: {} } };
  n.progress = {};
  n.effect = false;
  n.upgradeable = true;
  n.daily = 0;
  n.dailyCan = true;
  n.visible = true;
  n.settings = {};
  n.state = undefined;
});

describe('dialogActionHandle', () => {
  it('reports unknown actions', () => {
    expect(act({ type: 'nope' })).toEqual({
      messages: [],
      shouldContinue: false,
    });
    expect(n.log).toEqual([
      [
        'err',
        '[Dialog:HandleAction]',
        'Could not find action nope on NPC Guard.',
      ],
    ]);
    n.log = [];
    act({ type: 'nope' }, playerMake(), npc({ npcId: '' }));
    expect(n.log[0]).toEqual([
      'err',
      '[Dialog:HandleAction]',
      'Could not find action nope on NPC Guard.',
    ]);
  });

  it('runs and stops sub actions', () => {
    const run = (actions: object[]) =>
      act({ type: 'checkLevel', level: 1, checkPassActions: actions });
    expect(run([say('a'), say('b')])).toEqual({
      messages: ['a', 'b'],
      shouldContinue: true,
    });
    expect(run([say('a'), stop, say('b')])).toEqual({
      messages: ['a'],
      shouldContinue: false,
    });
    expect(act({ type: 'checkLevel', level: 1 })).toEqual({
      messages: [],
      shouldContinue: true,
    });
    expect(act({ type: 'checkLevel', level: 99 })).toEqual({
      messages: [],
      shouldContinue: true,
    });
  });
});

describe('chat', () => {
  it('needs the player close', () => {
    n.dist = 4;
    expect(act(say('hi'))).toEqual({
      messages: ['Please come closer.'],
      shouldContinue: false,
    });
    expect(act({ ...say('hi'), maxDistance: 4 }).shouldContinue).toBe(true);
    n.dist = 3;
    expect(act(say('hi')).shouldContinue).toBe(true);
  });

  it('sends the templated chat and filters options', () => {
    n.stat = 5;
    const res = act({
      type: 'chat',
      message: 'hi <%= name %>',
      options: [
        { text: 'a <%= level %>', action: 'a' },
        { text: 'b', action: 'b', requirement: { stat: 'str', statValue: 6 } },
        { text: 'c', action: 'c', requirement: { stat: 'str', statValue: 5 } },
        { text: 'd', action: 'd', requirement: { stat: 'str', statValue: 0 } },
        { text: 'e', action: 'e', requirement: { holiday: 'Xmas' } },
      ],
    });
    expect(res).toEqual({ messages: ['hi Me'], shouldContinue: true });
    expect(n.log).toEqual([
      ['getStat', 'str'],
      ['getStat', 'str'],
      ['holiday', 'Xmas'],
      [
        'send',
        'meuser',
        GameServerResponse.DialogChat,
        {
          message: 'hi Me',
          displayTitle: 'Guard',
          displayNPCName: 'Guard',
          displayNPCSprite: 4,
          displayNPCUUID: 'npc',
          options: [
            { text: 'a 10', action: 'a' },
            { text: 'c', action: 'c' },
            { text: 'd', action: 'd' },
          ],
        },
      ],
    ]);
    n.holiday = true;
    n.log = [];
    act({
      type: 'chat',
      message: '',
      options: [{ text: 'e', action: 'e', requirement: { holiday: 'X' } }],
    });
    expect((n.log[1] as any)[3].options).toEqual([{ text: 'e', action: 'e' }]);
    n.log = [];
    act({ type: 'chat', message: '' });
    expect((n.log[0] as any)[3].options).toEqual([]);
  });
});

describe('checks', () => {
  const result = (a: object, p = playerMake()) =>
    act({ ...a, ...branches }, p).messages;

  it('checks hostiles nearby', () => {
    expect(result({ type: 'checkAnyHostilesNearby' })).toEqual(['fail']);
    const ranges: number[] = [];
    let hostiles: unknown[] = [];
    n.state = {
      getAllHostilesInRange: (_: INPC, r: number) => {
        ranges.push(r);
        return hostiles;
      },
    };
    expect(result({ type: 'checkAnyHostilesNearby' })).toEqual(['pass']);
    hostiles = [{}];
    expect(result({ type: 'checkAnyHostilesNearby', range: 7 })).toEqual([
      'fail',
    ]);
    expect(ranges).toEqual([4, 7]);
  });

  it('checks holidays, levels, quests and effects', () => {
    expect(result({ type: 'checkHoliday', holiday: 'H' })).toEqual(['fail']);
    n.holiday = true;
    expect(result({ type: 'checkHoliday', holiday: 'H' })).toEqual(['pass']);
    expect(result({ type: 'checkLevel', level: 10 })).toEqual(['pass']);
    expect(result({ type: 'checkLevel', level: 11 })).toEqual(['fail']);
    expect(result({ type: 'hasQuest', quest: 'Q' })).toEqual(['fail']);
    n.has = ['Q'];
    expect(result({ type: 'hasQuest', quest: 'Q' })).toEqual(['pass']);
    expect(result({ type: 'checkEffect', effect: 'E' })).toEqual(['fail']);
    n.effect = true;
    expect(result({ type: 'checkEffect', effect: 'E' })).toEqual(['pass']);
  });

  it('checks held items', () => {
    const p = playerMake({
      items: {
        equipment: { leftHand: item('Big Rock', { mods: { q: 2 } }) },
        sack: { items: [] },
      },
    });
    const check = (spec: object, extra: object = {}) =>
      result(
        {
          type: 'checkItem',
          fromHands: true,
          slot: ['rightHand', 'leftHand'],
          item: spec,
          ...extra,
        },
        p,
      );
    expect(check({ name: 'Rock' })).toEqual(['pass']);
    expect(check({ name: 'Rock', exact: true })).toEqual(['fail']);
    expect(check({ name: 'Big Rock', exact: true })).toEqual(['pass']);
    expect(check({ name: '<%= name %>' })).toEqual(['fail']);
    expect(
      check({ name: 'Rock' }, { checkProperty: 'mods.q', checkValue: 2 }),
    ).toEqual(['pass']);
    expect(
      check({ name: 'Rock' }, { checkProperty: 'mods.q', checkValue: 3 }),
    ).toEqual(['fail']);
    expect(
      result(
        { type: 'checkItem', slot: ['leftHand'], item: { name: 'Rock' } },
        p,
      ),
    ).toEqual(['fail']);
    n.owned = false;
    expect(check({ name: 'Rock' })).toEqual([
      'Hey! You need to bring me an item owned by you.',
      'fail',
    ]);
  });

  it('stops at the first held match', () => {
    const p = playerMake({
      items: {
        equipment: { rightHand: item('Rock'), leftHand: item('Rock') },
        sack: { items: [] },
      },
    });
    n.owned = false;
    const res = result(
      {
        type: 'checkItem',
        fromHands: true,
        slot: ['rightHand', 'leftHand'],
        item: { name: 'Rock' },
      },
      p,
    );
    expect(res).toHaveLength(3);
    n.owned = true;
    expect(
      result(
        {
          type: 'checkItem',
          fromHands: true,
          slot: ['rightHand', 'leftHand'],
          item: { name: 'Rock' },
        },
        p,
      ),
    ).toEqual(['pass']);
  });

  it('counts owned sack items', () => {
    const p = playerMake({
      items: {
        equipment: {},
        sack: { items: [item('Rock'), item('Rock'), item('Gem')] },
      },
    });
    const sack = (spec: object) =>
      result({ type: 'checkItem', slot: ['sack'], item: spec }, p);
    expect(sack({ name: 'Rock' })).toEqual(['pass']);
    expect(sack({ name: 'Rock', amount: 2 })).toEqual(['pass']);
    expect(sack({ name: 'Rock', amount: 3 })).toEqual(['fail']);
    n.owned = false;
    expect(sack({ name: 'Rock' })).toEqual(['fail']);
  });

  it('checks empty hands', () => {
    const p = playerMake({
      items: { equipment: { rightHand: item('Rock') }, sack: { items: [] } },
    });
    const empty = (slot: string[], fromHands = true) =>
      result({ type: 'checkNoItem', slot, fromHands }, p);
    expect(empty(['rightHand'])).toEqual(['fail']);
    expect(empty(['rightHand', 'leftHand'])).toEqual(['pass']);
    expect(empty(['leftHand'], false)).toEqual(['fail']);
  });

  it('checks upgradable items', () => {
    const p = playerMake({
      items: {
        equipment: { rightHand: item('Rock', { mods: { upgrades: ['U'] } }) },
        sack: { items: [] },
      },
    });
    const up = (extra: object = {}) =>
      result({ type: 'checkItemCanUpgrade', slot: 'rightHand', ...extra }, p);
    expect(up()).toEqual(['pass']);
    expect(up({ upgrade: 'V' })).toEqual(['pass']);
    expect(up({ upgrade: 'U' })).toEqual(['fail']);
    expect(up({ slot: 'leftHand' })).toEqual(['fail']);
    n.upgradeable = false;
    expect(up()).toEqual(['fail']);
    n.upgradeable = true;
    n.owned = false;
    expect(up()).toEqual(['fail']);
  });

  it('kills nearby npcs and drops items', () => {
    const victims = [
      { uuid: 'a', npcId: 'Rat', hp: { current: 5 } },
      { uuid: 'b', npcId: 'Cat', hp: { current: 5 } },
      { uuid: 'c', npcId: 'Rat', hp: { current: 5 } },
    ];
    const args: unknown[] = [];
    n.state = {
      getAllInRange: (...a: unknown[]) => {
        args.push(a.slice(1));
        return victims;
      },
      addItemsToGround: (...a: unknown[]) => n.log.push(['ground', ...a]),
    };
    const res = result({
      type: 'checkNearbyNPCsAndDropItems',
      npcs: ['Rat'],
      item: 'Tail',
    });
    expect(res).toEqual(['pass']);
    expect(args).toEqual([[4, [], false]]);
    expect(n.log.slice(0, 3)).toEqual([
      ['die', 'a', -1, Direction.Center],
      ['die', 'c', -1, Direction.Center],
      [
        'ground',
        5,
        6,
        [
          item('Tail', { uuid: 'new-Tail' }),
          item('Tail', { uuid: 'new-Tail' }),
        ],
      ],
    ]);
    expect(
      result({
        type: 'checkNearbyNPCsAndDropItems',
        npcs: ['Dog'],
        item: 'Tail',
      }),
    ).toEqual(['fail']);
    n.state = undefined;
    expect(
      result({
        type: 'checkNearbyNPCsAndDropItems',
        npcs: ['Rat'],
        item: 'Tail',
      }),
    ).toEqual(['fail']);
  });
});

it('continues after every passing check', () => {
  n.holiday = true;
  n.has = ['Q'];
  n.effect = true;
  n.state = {
    getAllHostilesInRange: () => [],
    getAllInRange: () => [{ npcId: 'Rat', hp: {} }],
    addItemsToGround: () => undefined,
  };
  const p = playerMake({
    items: {
      equipment: { rightHand: item('Rock') },
      sack: { items: [] },
    },
  });
  const checks = [
    { type: 'checkAnyHostilesNearby' },
    { type: 'checkHoliday', holiday: 'H' },
    { type: 'checkLevel', level: 1 },
    {
      type: 'checkItem',
      fromHands: true,
      slot: ['rightHand'],
      item: { name: 'Rock' },
    },
    { type: 'checkNearbyNPCsAndDropItems', npcs: ['Rat'], item: 'Tail' },
    { type: 'checkNoItem', fromHands: true, slot: ['leftHand'] },
    { type: 'checkItemCanUpgrade', slot: 'rightHand' },
    { type: 'hasQuest', quest: 'Q' },
    { type: 'checkEffect', effect: 'E' },
  ];
  checks.forEach((c) =>
    expect(act({ ...c, checkPassActions: [say('a')] }, p), c.type).toEqual({
      messages: ['a'],
      shouldContinue: true,
    }),
  );
});

describe('items', () => {
  it('takes held items', () => {
    const p = playerMake({
      items: {
        equipment: { rightHand: item('Rock'), leftHand: item('Rock') },
        sack: { items: [] },
      },
    });
    const take = (spec: object, slot = ['rightHand', 'leftHand']) =>
      act({ type: 'takeItem', slot, item: spec }, p);
    expect(take({ name: 'Gem' })).toEqual({
      messages: [],
      shouldContinue: false,
    });
    n.owned = false;
    expect(take({ name: 'Rock' })).toEqual({
      messages: [
        'Hey! You need to bring me an item owned by you.',
        'Hey! You need to bring me an item owned by you.',
      ],
      shouldContinue: false,
    });
    n.owned = true;
    expect(take({ name: 'Rock', exact: true })).toEqual({
      messages: [],
      shouldContinue: true,
    });
    expect(n.log).toEqual([['slot', 'rightHand', undefined]]);
    expect(p.items.equipment.leftHand).toBeDefined();
    expect(take({ name: 'R' }, ['rightHand']).shouldContinue).toBe(false);
  });

  it('takes sack items', () => {
    const p = playerMake({
      items: {
        equipment: {},
        sack: {
          items: [
            item('Rock', { uuid: '1' }),
            item('Rock', { uuid: '2' }),
            item('Gem'),
          ],
        },
      },
    });
    expect(
      act(
        {
          type: 'takeItem',
          slot: ['sack', 'rightHand'],
          item: { name: 'Rock' },
        },
        p,
      ).shouldContinue,
    ).toBe(true);
    expect(
      act(
        { type: 'takeItem', slot: ['sack'], item: { name: 'Rock', amount: 2 } },
        p,
      ).shouldContinue,
    ).toBe(true);
    n.owned = false;
    expect(
      act({ type: 'takeItem', slot: ['sack'], item: { name: 'Rock' } }, p)
        .shouldContinue,
    ).toBe(true);
    expect(n.log).toEqual([
      ['sackRemove', ['1']],
      ['sackRemove', ['1', '2']],
      ['sackRemove', []],
    ]);
  });

  it('modifies the first held item', () => {
    const left = item('L', { mods: { a: 1 } });
    const p = playerMake({
      items: {
        equipment: { leftHand: left, rightHand: item('R') },
        sack: { items: [] },
      },
    });
    expect(
      act(
        { type: 'modifyItem', slot: ['leftHand', 'rightHand'], mods: { b: 2 } },
        p,
      ),
    ).toEqual({
      messages: [],
      shouldContinue: true,
    });
    expect(left.mods).toEqual({ a: 1, b: 2 });
    expect(p.items.equipment.rightHand!.mods).toEqual({});
    expect(
      act({ type: 'modifyItem', slot: ['gear'], mods: {} }, p).shouldContinue,
    ).toBe(false);
  });

  it('gives items to the first empty slot', () => {
    const p = playerMake({
      items: { equipment: { rightHand: item('R') }, sack: { items: [] } },
    });
    expect(
      act(
        {
          type: 'giveItem',
          slot: ['rightHand', 'leftHand', 'gear'],
          item: { name: 'For <%= name %>' },
        },
        p,
      ).shouldContinue,
    ).toBe(true);
    expect(n.log).toEqual([['slot', 'leftHand', 'For Me']]);
    expect(
      act({ type: 'giveItem', slot: ['rightHand'], item: { name: 'x' } }, p)
        .shouldContinue,
    ).toBe(false);
  });

  it('merges stats into the first held item', () => {
    const p = playerMake({
      items: {
        equipment: {
          leftHand: item('L', { stats: { str: 1 } }),
          rightHand: item('R'),
        },
        sack: { items: [] },
      },
    });
    expect(
      act(
        {
          type: 'mergeAndGiveItem',
          slot: ['gear', 'leftHand', 'rightHand'],
          item: { name: 'N<%= level %>' },
        },
        p,
      ).shouldContinue,
    ).toBe(true);
    expect(n.log).toEqual([['slot', 'leftHand', 'N10']]);
    expect(p.items.equipment.leftHand!.mods).toEqual({ stats: { str: 1 } });
    expect(
      act({ type: 'mergeAndGiveItem', slot: ['gear'], item: { name: 'N' } }, p)
        .shouldContinue,
    ).toBe(false);
  });

  it('drops items on the ground', () => {
    act({ type: 'dropItems', item: 'Coin' });
    n.state = {
      addItemsToGround: (...a: unknown[]) => n.log.push(['ground', ...a]),
    };
    expect(act({ type: 'dropItems', item: 'Coin' })).toEqual({
      messages: [],
      shouldContinue: true,
    });
    act({ type: 'dropItems', item: 'Coin', amount: 2 });
    expect(n.log.map((x: any) => x[3].length)).toEqual([1, 2]);
    expect((n.log[0] as any).slice(1, 3)).toEqual([5, 6]);
  });

  it('adds upgrades', () => {
    const p = playerMake({
      items: { equipment: { rightHand: item('R') }, sack: { items: [] } },
    });
    expect(
      act({ type: 'addItemUpgrade', slot: 'leftHand', upgrade: 'U' }, p),
    ).toEqual({
      messages: ['Nothing to upgrade?'],
      shouldContinue: false,
    });
    expect(
      act(
        { type: 'addItemUpgrade', slot: 'rightHand', upgrade: 'U<%= level %>' },
        p,
      ),
    ).toEqual({
      messages: [],
      shouldContinue: true,
    });
    expect(n.log).toEqual([['upgrade', 'R-id', 'U10']]);
  });
});

describe('rewards', () => {
  it('gives effects, currency and achievements', () => {
    expect(
      act({ type: 'giveEffect', effect: 'E', duration: 5, potency: 2 })
        .shouldContinue,
    ).toBe(true);
    expect(
      act({ type: 'giveSelfEffect', effect: 'S', duration: 6, potency: 3 })
        .shouldContinue,
    ).toBe(true);
    expect(act({ type: 'giveCurrency', currency: 'gold', amount: 7 })).toEqual({
      messages: [],
      shouldContinue: true,
    });
    expect(act({ type: 'grantAchievement', achievementName: 'A' })).toEqual({
      messages: [],
      shouldContinue: true,
    });
    expect(n.log).toEqual([
      [
        'effect',
        'me',
        'npc',
        'E',
        { effect: { duration: 5, extra: { potency: 2 } } },
      ],
      [
        'effect',
        'npc',
        'me',
        'S',
        { effect: { duration: 6, extra: { potency: 3 } } },
      ],
      ['gold', 'me', 7, 'gold'],
      ['msg', 'me', { message: 'Guard hands you 7 gold!' }, undefined],
      ['ach', 'me', 'A'],
    ]);
  });

  it('leaves silently or with a message', () => {
    expect(act({ type: 'killSelfSilently' })).toEqual({
      messages: ['Bye!'],
      shouldContinue: true,
    });
    expect(n.log).toEqual([['fakeDie', 'npc']]);
    n.log = [];
    expect(
      act({ type: 'killSelfSilently', leaveMessage: 'Bye <%= name %>' })
        .messages,
    ).toEqual(['Bye Me']);
    expect(n.log).toEqual([
      [
        'radius',
        'npc',
        4,
        { from: 'Guard', message: 'Bye Me', except: ['me'] },
      ],
      ['fakeDie', 'npc'],
    ]);
  });
});

describe('quests', () => {
  const closer = { messages: ['Please come closer.'], shouldContinue: false };
  const missing = {
    messages: ['That quest does not exist at this time.'],
    shouldContinue: true,
  };

  it('checks daily quests', () => {
    const daily = (extra: object = {}) =>
      act({
        type: 'checkDailyQuest',
        quests: ['A', 'Q'],
        npc: 'Bob',
        ...extra,
      });
    n.dist = 4;
    expect(daily()).toEqual(closer);
    expect(daily({ maxDistance: 4 })).toEqual(missing);
    n.dist = 0;
    n.dailyCan = false;
    expect(daily()).toEqual({
      messages: [
        "Thanks, but you've done all you can today. Come back tomorrow - I'm sure there'll be work for you.",
      ],
      shouldContinue: false,
    });
    n.dailyCan = true;
    expect(n.log.filter((x: any) => x[0] === 'err')).toEqual([
      ['err', 'DialogActionHelper:CheckDailyQuest', 'Quest A does not exist.'],
    ]);
    n.daily = 3;
    expect(daily()).toEqual({ messages: [], shouldContinue: true });
    n.has = ['Q'];
    expect(daily()).toEqual({
      messages: ["Q>You're not done with this quest yet."],
      shouldContinue: false,
    });
    n.quests.Q = { messages: { incomplete: 'inc', complete: 'done' } };
    expect(daily().messages).toEqual(['Q>inc']);
    n.complete = ['Q'];
    expect(daily()).toEqual({ messages: ['Q>done'], shouldContinue: false });
    n.quests.Q = { messages: {} };
    expect(daily().messages).toEqual(['Q>You\'ve completed the quest "Q".']);
    expect(n.log.filter((x: any) => x[0] === 'complete')).toEqual([
      ['complete', 'Q', 'Bob'],
      ['complete', 'Q', 'Bob'],
    ]);
  });

  it('checks quests and runs completion actions', () => {
    const check = (extra: object = {}) =>
      act({ type: 'checkQuest', quest: 'Q', ...extra });
    n.dist = 4;
    expect(check()).toEqual(closer);
    expect(check({ maxDistance: 4 }).shouldContinue).toBe(true);
    n.dist = 0;
    expect(check({ quest: 'Z' })).toEqual(missing);
    expect(n.log).toEqual([
      ['err', 'DialogActionHelper:CheckQuest', 'Quest Z does not exist.'],
    ]);
    expect(check()).toEqual({ messages: [], shouldContinue: true });
    n.has = ['Q'];
    expect(check()).toEqual({
      messages: ["Q>You're not done with this quest yet."],
      shouldContinue: false,
    });
    n.complete = ['Q'];
    n.log = [];
    expect(check({ questCompleteActions: [say('a'), say('b')] })).toEqual({
      messages: ['Q>You\'ve completed the quest "Q".', 'a', 'b'],
      shouldContinue: false,
    });
    expect(n.log.filter((x: any) => x[0] === 'complete')).toEqual([
      ['complete', 'Q'],
    ]);
    expect(check({ questCompleteActions: [say('a'), stop, say('b')] })).toEqual(
      {
        messages: ['Q>You\'ve completed the quest "Q".', 'a'],
        shouldContinue: false,
      },
    );
    n.quests.Q = { messages: { complete: 'yay', incomplete: 'no' } };
    expect(check().messages).toEqual(['Q>yay']);
    n.complete = [];
    expect(check().messages).toEqual(['Q>no']);
  });

  it('updates quest items', () => {
    const update = (extra: object = {}) =>
      act({ type: 'updateQuest', quest: 'Q', ...extra });
    n.dist = 4;
    expect(update()).toEqual(closer);
    n.dist = 0;
    expect(update({ quest: 'Z' })).toEqual(missing);
    expect(update({ arrayItem: 'x' })).toEqual({
      messages: [],
      shouldContinue: true,
    });
    expect(n.progress).toEqual({});
    n.has = ['Q'];
    update();
    expect(n.progress).toEqual({});
    expect(update({ arrayItem: 'x' })).toEqual({
      messages: [],
      shouldContinue: true,
    });
    update({ arrayItem: 'x' });
    update({ arrayItem: 'y' });
    expect(n.progress.Q!.items).toEqual(['x', 'y']);
    n.dist = 3;
    expect(update({ maxDistance: 2 })).toEqual(closer);
  });

  it('gives quests', () => {
    const give = (extra: object = {}) =>
      act({ type: 'giveQuest', quest: 'Q', ...extra });
    n.dist = 4;
    expect(give()).toEqual(closer);
    n.dist = 3;
    expect(give({ quest: 'Z' })).toEqual(missing);
    expect(n.log).toEqual([
      ['err', 'DialogActionHelper:GiveQuest', 'Quest Z does not exist.'],
    ]);
    n.canStart = false;
    expect(give()).toEqual({
      messages: ['Q>You already completed that quest!'],
      shouldContinue: false,
    });
    n.canStart = true;
    n.has = ['Q'];
    expect(give()).toEqual({
      messages: ['Q>You are already on that quest!'],
      shouldContinue: true,
    });
    n.quests.Q = { messages: { alreadyHas: 'has', permComplete: 'perm' } };
    expect(give().messages).toEqual(['Q>has']);
    n.canStart = false;
    expect(give().messages).toEqual(['Q>perm']);
    n.canStart = true;
    n.has = [];
    n.log = [];
    expect(give()).toEqual({
      messages: ['You\'ve accepted the quest "Q".'],
      shouldContinue: true,
    });
    expect(n.log).toEqual([['start', 'Q']]);
    n.dist = 5;
    expect(give({ maxDistance: 5 }).shouldContinue).toBe(true);
  });

  it('gives daily quests', () => {
    const give = (extra: object = {}) =>
      act({ type: 'giveDailyQuest', quests: ['Q', 'A'], ...extra });
    n.dist = 4;
    expect(give()).toEqual(closer);
    n.dist = 3;
    n.daily = 3;
    expect(give()).toEqual(missing);
    expect(n.log).toEqual([
      ['err', 'DialogActionHelper:GiveDailyQuest', 'Quest A does not exist.'],
    ]);
    n.daily = 2;
    n.canStart = false;
    expect(give()).toEqual({
      messages: ['Q>You already completed that quest!'],
      shouldContinue: false,
    });
    n.canStart = true;
    n.has = ['Q'];
    expect(give()).toEqual({
      messages: ['Q>You are already on that quest!'],
      shouldContinue: true,
    });
    n.quests.Q = { messages: { alreadyHas: 'has', permComplete: 'perm' } };
    expect(give().messages).toEqual(['Q>has']);
    n.canStart = false;
    expect(give().messages).toEqual(['Q>perm']);
    n.canStart = true;
    n.has = [];
    n.log = [];
    expect(give()).toEqual({
      messages: ['You\'ve accepted the quest "Q".'],
      shouldContinue: true,
    });
    expect(n.log).toEqual([['start', 'Q']]);
    n.dist = 5;
    expect(give({ maxDistance: 5 }).shouldContinue).toBe(true);
  });
});

describe('dialogCommandHandle', () => {
  const talk = async (np: INPC, cmd = 'hey', parsed: string[] = []) => {
    const calls: unknown[] = [];
    (np as any).dialogParser = {
      parse: async (c: string, env: unknown) => {
        calls.push([c, env]);
        return parsed;
      },
    };
    await dialogCommandHandle(playerMake(), np, cmd, 'cb');
    return calls;
  };
  const said = () =>
    n.log.filter((x: any) => x[0] === 'msg').map((x: any) => x[2].message);

  it('ignores players who cannot be seen', async () => {
    n.visible = false;
    expect(await talk(npc(), 'hello')).toEqual([]);
    expect(n.log).toEqual([
      [
        'msg',
        'me',
        { message: 'Where is that voice coming from?', from: 'Guard' },
        [MessageType.NPCChatter],
      ],
    ]);
  });

  it('greets and relays parsed messages', async () => {
    const calls = await talk(npc(), 'hello', ['a', 'b']);
    expect(calls).toEqual([
      ['hello', { player: playerMake(), callbacks: 'cb' }],
    ]);
    expect(n.log).toEqual([
      ['stat', 'me', TrackedStatistic.NPCsGreeted],
      ['msg', 'me', { message: 'a', from: 'Guard' }, [MessageType.NPCChatter]],
      ['msg', 'me', { message: 'b', from: 'Guard' }, [MessageType.NPCChatter]],
    ]);
    n.log = [];
    await talk(npc(), 'bye', ['c']);
    expect(n.log).toHaveLength(1);
  });

  it('falls back to default messages', async () => {
    await talk(npc({ hostility: 'Always' }));
    await talk(npc({ monsterClass: 'Beast' }));
    await talk(npc());
    const np = npc();
    (np as any).dialogParser = { parse: async () => undefined };
    await dialogCommandHandle(playerMake(), np, 'x', undefined);
    expect(said()).toEqual(['Die!', '_growl_', 'Hmm?', 'Hmm?']);
    n.log = [];
    n.settings = {
      'npc.messages.hostile': ['grr'],
      'npc.messages.beast': ['hiss'],
      'npc.messages.friendly': ['hey'],
    };
    await talk(npc({ hostility: 'Always', monsterClass: 'Beast' }));
    await talk(npc({ monsterClass: 'Beast' }));
    await talk(npc());
    expect(said()).toEqual(['grr', 'hiss', 'hey']);
  });
});
