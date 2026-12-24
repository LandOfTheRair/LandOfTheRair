import type { ICharacter, INPC, IPlayer, IServerGame } from '@lotr/interfaces';
import { Allegiance, Direction, ItemSlot, Stat } from '@lotr/interfaces';
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';
import { deathDie, deathKill, deathSettingsLoad } from './death';

const n = vi.hoisted(() => ({
  log: [] as unknown[],
  settings: {} as Record<string, any>,
  party: [] as unknown[],
  map: undefined as unknown,
  hands: [] as string[],
  grips: [] as number[],
  gripHold: false,
}));

vi.mock('lodash', async (orig) => {
  const actual = (await orig<{ default: object }>()).default;
  return {
    ...actual,
    random: (a: number, b: number) => b,
    sample: (arr: unknown[]) => arr[0],
  };
});
vi.mock('@lotr/characters', () => ({
  addStatistic: (p: IPlayer, stat: string) =>
    n.log.push(`stat:${p.uuid}:${stat}`),
  characterStatTotalsCalculate: (c: ICharacter) =>
    n.log.push(`totals:${c.uuid}`),
  getBaseStat: (c: ICharacter, stat: Stat) => c.stats[stat],
  isDead: (c: ICharacter) => c.hp.current <= 0,
  isPlayer: (c: ICharacter) => !!(c as IPlayer).username,
  playerCalcAXPReward: () => 7,
  statLosePermanent: (c: ICharacter, stat: Stat, value: number) => {
    c.stats[stat] = c.stats[stat]! - value;
    n.log.push(`lose:${c.uuid}:${stat}:${value}`);
  },
  playerAxpGain: (p: IPlayer, v: number) => n.log.push(`axp:${p.uuid}:${v}`),
  playerExpGain: (p: IPlayer, v: number) => n.log.push(`exp:${p.uuid}:${v}`),
  playerExpLose: (p: IPlayer, v: number) =>
    n.log.push(`exploss:${p.uuid}:${v}`),
  playerActionQueueClear: (p: IPlayer, target?: string) =>
    n.log.push(`queue:${p.uuid}:${target}`),
  playerReputationModify: (p: IPlayer, a: string, d: number) =>
    n.log.push(`rep:${p.uuid}:${a}:${d}`),
}));
vi.mock('@lotr/content', () => ({
  itemPropertyGet: (item: any, prop: string) => item[prop],
  settingGameGet: (cat: string, key?: string) =>
    key ? n.settings[`${cat}.${key}`] : n.settings[cat],
  itemCreate: (name: string) => ({ name, mods: {} }),
  itemCreateGold: (value: number) => ({ name: 'Gold', value }),
  traitLevelValue: (c: ICharacter, trait: string) =>
    (c as any).traitLevels?.[trait] ?? 0,
}));
vi.mock('@lotr/rng', () => ({
  rollInOneHundred: (v: number) => {
    n.grips.push(v);
    return n.gripHold;
  },
}));
vi.mock('./agro', () => ({
  agroClear: (a: ICharacter, b: ICharacter) =>
    n.log.push(`agro:${a.uuid}:${b.uuid}`),
  agroForgetCharacter: (c: ICharacter) => n.log.push(`forget:${c.uuid}`),
}));
vi.mock('./npcdeath', () => ({
  npcDie: (...args: unknown[]) => n.log.push({ npcDie: args }),
}));
vi.mock('./playerskill', () => ({
  playerSkillCanGainOnMap: (_: IPlayer, skill: string) => skill !== 'blocked',
  playerSkillGainCurrent: (p: IPlayer, v: number) =>
    n.log.push(`skill:${p.uuid}:${v}`),
  playerSkillLose: (p: IPlayer, skill: string, v: number) =>
    n.log.push(`skillloss:${p.uuid}:${skill}:${v}`),
}));
vi.mock('./teleport', () => ({
  teleportToRespawnPoint: (_: unknown, p: IPlayer) =>
    n.log.push(`respawn:${p.uuid}`),
}));
vi.mock('@lotr/currency', () => ({
  getCurrency: (c: ICharacter) => c.currency.gold ?? 0,
  loseCurrency: (c: ICharacter, v: number) => {
    c.currency.gold = c.currency.gold! - v;
  },
}));
vi.mock('@lotr/effects', () => ({
  hasEffect: (c: ICharacter, name: string) => !!c.effects._hash?.[name],
}));
vi.mock('@lotr/exp', () => ({
  calculateXPRequiredForLevel: (level: number) => level * 1000,
}));
vi.mock('@lotr/shared', () => ({ basePlayerSprite: () => 100 }));
vi.mock('@lotr/inventory', () => ({
  inventoryRemoveItemsFromSackByUUID: (_: unknown, uuids: string[]) =>
    n.log.push(`sackrm:${uuids}`),
  inventoryRemoveItemsFromBeltByUUID: (_: unknown, uuids: string[]) =>
    n.log.push(`beltrm:${uuids}`),
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (c: ICharacter, { message }: { message: string }) =>
    n.log.push(`msg:${c.uuid}:${message}`),
}));
vi.mock('@lotr/quests', () => ({
  questProgressKillTryUpdate: (p: IPlayer, id: string) =>
    n.log.push(`quest:${p.uuid}:${id}`),
}));
vi.mock('@lotr/effects-engine', () => ({
  effectAdd: (c: ICharacter, source: string, name: string, opts?: unknown) =>
    n.log.push({ effect: [c.uuid, source, name, opts] }),
  effectsClearForDeath: (c: ICharacter) => n.log.push(`clear:${c.uuid}`),
}));
vi.mock('@lotr/equipment', () => ({
  equipmentHandDrop: (c: ICharacter, hand: string) => {
    n.hands.push(`${c.uuid}:${hand}`);
    if (hand === 'right') n.log.push(`drop:${c.uuid}`);
  },
  equipmentSlotSet: (c: ICharacter, slot: ItemSlot, item: unknown) => {
    c.items.equipment[slot] = item as ISimpleItem;
    n.log.push(`slot:${slot}`);
  },
}));
vi.mock('@lotr/world', () => {
  const state = {
    addItemToGround: (x: number, y: number, item: unknown) =>
      n.log.push({ ground: [x, y, item] }),
    addItemsToGroundSpread: (...args: unknown[]) =>
      n.log.push({ spread: args }),
  };
  return {
    worldGetMapAndState: () => ({ state, map: n.map }),
    worldItemDropLocationGet: (_: unknown, x: number, y: number) => ({
      state,
      x: x + 1,
      y: y + 2,
    }),
    worldPartyMembersInRange: () => n.party,
    worldPartyXPMultiplier: () => 0.5,
  };
});

const game = {} as unknown as IServerGame;

const NOW = new Date('2026-12-13T12:00:00Z').getTime();

function npcMake(extra: Record<string, unknown> = {}): INPC {
  return {
    uuid: 'rat',
    npcId: 'Rat',
    name: 'rat',
    sprite: 10,
    level: 5,
    hp: { current: 0, minimum: 0, maximum: 10 },
    stats: {},
    currency: {},
    effects: { _hash: {} },
    items: { equipment: {}, sack: { items: [] }, belt: { items: [] } },
    allegiance: Allegiance.Enemy,
    giveXp: { min: 10, max: 20 },
    skillOnKill: 4,
    allegianceMods: [{ allegiance: Allegiance.Townsfolk, delta: 3 }],
    spellChannel: { ticks: 1 },
    dir: Direction.North,
    combatTicks: 3,
    ...extra,
  } as unknown as INPC;
}

function playerMake(extra: Record<string, unknown> = {}): IPlayer {
  return {
    ...npcMake(),
    uuid: 'me',
    username: 'meuser',
    name: 'Me',
    map: 'Town',
    x: 4,
    y: 6,
    level: 8,
    hp: { current: 10, minimum: 0, maximum: 10 },
    stats: { [Stat.CON]: 10, [Stat.HP]: 20 },
    flaggedSkills: ['sword', 'blocked'],
    ...extra,
  } as unknown as IPlayer;
}

beforeAll(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});

afterAll(() => {
  vi.useRealTimers();
});

beforeEach(() => {
  n.log = [];
  n.party = [];
  n.map = undefined;
  n.hands = [];
  n.grips = [];
  n.gripHold = false;
  n.settings = { 'map.xpMultiplier': { unknown: 0.5 } };
  deathSettingsLoad();
  n.settings = {};
});

describe('deathDie', () => {
  it('does nothing to the living or the already dead', () => {
    const alive = npcMake({ hp: { current: 5, minimum: 0, maximum: 5 } });
    deathDie(game, alive);
    const dead = npcMake({ hp: { current: -1, minimum: 0, maximum: 5 } });
    deathDie(game, dead);
    expect(n.log).toEqual([]);
    expect(dead.combatTicks).toBe(3);
  });

  it('resets an npc and hands it a corpse with its killer', () => {
    const npc = npcMake();
    const killer = playerMake();
    deathDie(game, npc, killer);
    expect(npc.hp.current).toBe(-1);
    expect(npc.spellChannel).toBeUndefined();
    expect(npc.dir).toBe(Direction.Center);
    expect(npc.combatTicks).toBe(0);
    expect(n.log).toEqual([
      'clear:rat',
      'agro:rat:me',
      'agro:me:rat',
      'forget:rat',
      {
        npcDie: [
          npc,
          {
            name: 'Corpse',
            mods: { desc: 'the corpse of a rat', sprite: 14 },
          },
          killer,
        ],
      },
    ]);
  });

  it('gives no corpse to resources or npcs that drop none', () => {
    const tree = npcMake({ allegiance: Allegiance.NaturalResource });
    deathDie(game, tree);
    const ghost = npcMake({ noCorpseDrop: true });
    deathDie(game, ghost);
    expect(n.log).toEqual([
      'clear:rat',
      'forget:rat',
      { npcDie: [tree, undefined, undefined] },
      'clear:rat',
      'forget:rat',
      { npcDie: [ghost, undefined, undefined] },
    ]);
  });

  it('leaves a player corpse and penalizes the player', () => {
    n.settings['corpse.playerExpire'] = 300;
    const me = playerMake({ hp: { current: 0, minimum: 0, maximum: 10 } });
    const killer = npcMake({ name: 'Grue' });
    deathDie(game, me, killer);
    expect(me.lastDeathLocation).toEqual({ map: 'Town', x: 4, y: 6 });
    expect(me.stats[Stat.CON]).toBe(9);
    expect(n.log).toEqual([
      'clear:me',
      'agro:me:rat',
      'agro:rat:me',
      'queue:me:undefined',
      'stat:me:deaths',
      { effect: ['me', 'Grue', 'Dead', { effect: { duration: 300 } }] },
      {
        ground: [
          4,
          6,
          {
            name: 'Corpse',
            mods: {
              desc: 'the corpse of Me',
              corpseUsername: 'meuser',
              sprite: 104,
            },
          },
        ],
      },
      'lose:me:con:1',
      'drop:me',
      'totals:me',
    ]);
  });

  it('leaves a corpse and keeps hands full with no killer', () => {
    const me = playerMake({ hp: { current: 0, minimum: 0, maximum: 10 } });
    deathDie(game, me);
    expect(n.log).toContainEqual({
      effect: ['me', '', 'Dead', { effect: { duration: 500 } }],
    });
    expect(n.log).not.toContain('respawn:me');
    expect(n.log).not.toContain('drop:me');
    expect(n.log.some((x) => !!(x as { ground?: unknown }).ground)).toBe(true);
  });

  it('keeps hands full when a player is the killer', () => {
    const me = playerMake({ hp: { current: 0, minimum: 0, maximum: 10 } });
    deathDie(game, me, playerMake({ uuid: 'them' }));
    expect(n.log).not.toContain('drop:me');
  });

  it('respawns an eaten player without making a corpse', () => {
    const me = playerMake({ hp: { current: 0, minimum: 0, maximum: 10 } });
    deathDie(game, me, npcMake({ shouldEatTier: 1 }));
    expect(n.log).toContain('respawn:me');
    expect(n.log.some((x) => !!(x as { ground?: unknown }).ground)).toBe(false);
  });

  it('places the corpse when the eat tier is zero', () => {
    const me = playerMake({ hp: { current: 0, minimum: 0, maximum: 10 } });
    deathDie(game, me, npcMake({ shouldEatTier: 0 }));
    expect(n.log).not.toContain('respawn:me');
    expect(n.log.some((x) => !!(x as { ground?: unknown }).ground)).toBe(true);
  });

  it('warns at low con and takes hp above the threshold', () => {
    const at = (con: number, hp: number, threshold?: number) => {
      n.log = [];
      n.settings['character.lowCONHPLossThreshold'] = threshold;
      const me = playerMake({
        hp: { current: 0, minimum: 0, maximum: 10 },
        stats: { [Stat.CON]: con, [Stat.HP]: hp },
      });
      deathDie(game, me);
      return [
        n.log.some(
          (x) => (x as { effect?: unknown[] }).effect?.[2] === 'LowCON',
        ),
        n.log.includes('lose:me:hp:1'),
      ];
    };
    expect(at(5, 50)).toEqual([false, false]);
    expect(at(4, 11)).toEqual([true, true]);
    expect(at(4, 10)).toEqual([true, false]);
    expect(at(4, 11, 11)).toEqual([true, false]);
    expect(at(4, 12, 11)).toEqual([true, true]);
  });
});

describe('deathKill', () => {
  it('does nothing when the target lives', () => {
    deathKill(playerMake(), npcMake({ hp: { current: 1 } }));
    expect(n.log).toEqual([]);
  });

  it('rewards a player for an npc kill', () => {
    const me = playerMake();
    deathKill(me, npcMake());
    expect(n.log).toEqual([
      'queue:me:rat',
      'stat:me:kills',
      'axp:me:7',
      'quest:me:Rat',
      'exp:me:10',
      'skill:me:4',
      'rep:me:Townsfolk:3',
    ]);
    expect(me.flaggedSkills).toEqual(['sword']);
  });

  it('counts lair kills', () => {
    deathKill(playerMake(), npcMake({ effects: { _hash: { Dangerous: {} } } }));
    expect(n.log).toContain('stat:me:killslair');
  });

  it('scales xp by how long the npc lived, up to the cap', () => {
    const expFor = (minutes: number) => {
      n.log = [];
      deathKill(playerMake(), npcMake({ spawnedAt: NOW - minutes * 60000 }));
      return n.log.find((x) => `${x}`.startsWith('exp:'));
    };
    expect(expFor(0)).toBe('exp:me:10');
    expect(expFor(120)).toBe('exp:me:20');
    expect(expFor(600)).toBe('exp:me:50');
    n.settings['npc.deathXPMultiplierMaxHours'] = 2;
    n.settings['npc.deathXPMultiplierMaxXP'] = 1;
    expect(expFor(60)).toBe('exp:me:15');
    expect(expFor(60.9)).toBe('exp:me:15');
  });

  it('grants axp only within the level threshold', () => {
    const axp = (level: number, threshold?: number) => {
      n.log = [];
      n.settings['character.axpRewardThreshold'] = threshold;
      deathKill(playerMake({ level }), npcMake());
      return n.log.includes('axp:me:7');
    };
    expect(axp(10)).toBe(true);
    expect(axp(11)).toBe(false);
    expect(axp(11, 6)).toBe(true);
  });

  it('shares rewards with the party at the party multiplier', () => {
    n.party = [playerMake({ uuid: 'friend', flaggedSkills: undefined })];
    deathKill(playerMake(), npcMake());
    expect(n.log.slice(-5)).toEqual([
      'axp:friend:7',
      'quest:friend:Rat',
      'exp:friend:5',
      'skill:friend:2',
      'rep:friend:Townsfolk:3',
    ]);
    expect((n.party[0] as IPlayer).flaggedSkills).toEqual([]);
  });

  it('gives nothing beyond the queue for killing a player', () => {
    deathKill(playerMake(), playerMake({ uuid: 'them', hp: { current: 0 } }));
    expect(n.log).toEqual(['queue:me:them']);
  });

  it('rewards the owner of a pet', () => {
    const owner = playerMake({ uuid: 'owner' });
    deathKill(npcMake({ uuid: 'pet', owner }), npcMake());
    expect(n.log[0]).toBe('queue:owner:rat');
    expect(n.log).toContain('exp:owner:10');
  });

  it('gives no player rewards when the owner of a pet is an npc', () => {
    const owner = npcMake({ uuid: 'owner' });
    deathKill(npcMake({ uuid: 'pet', owner }), npcMake({ uuid: 'dead' }));
    expect(n.log).toEqual(['agro:pet:dead', 'agro:dead:pet']);
  });

  it('only clears agro when an npc cannot strip or eat', () => {
    const me = playerMake({ hp: { current: 0 } });
    deathKill(npcMake({ shouldStrip: true, stripX: 0, stripY: 3 }), me);
    deathKill(npcMake({ shouldStrip: true, stripX: 3, stripY: 0 }), me);
    deathKill(npcMake({ stripX: 3, stripY: 3 }), me);
    expect(n.log).toEqual([
      'agro:rat:me',
      'agro:me:rat',
      'agro:rat:me',
      'agro:me:rat',
      'agro:rat:me',
      'agro:me:rat',
    ]);
  });

  it('strips a player to the strip spot', () => {
    const sword = { uuid: 's1', name: 'Sword' };
    const potion = { uuid: 'p1', name: 'Potion' };
    const me = playerMake({
      hp: { current: 0 },
      currency: { gold: 50 },
      items: {
        equipment: {
          [ItemSlot.RightHand]: sword,
          [ItemSlot.Potion]: potion,
          [ItemSlot.Armor]: undefined,
        },
        sack: { items: [{ uuid: 'a' }, { uuid: 'b', succorInfo: {} }] },
        belt: { items: [{ uuid: 'c', succorInfo: {} }, { uuid: 'd' }] },
      },
    });
    const killer = npcMake({
      shouldStrip: true,
      stripX: 10,
      stripY: 20,
      stripRadius: 2,
    });
    deathKill(killer, me);
    expect(me.currency.gold).toBe(0);
    expect(me.items.equipment[ItemSlot.RightHand]).toBeUndefined();
    expect(me.items.equipment[ItemSlot.Potion]).toBe(potion);
    expect(n.log).toEqual([
      'agro:rat:me',
      'agro:me:rat',
      'stat:me:strips',
      'msg:me:You see a flaming wisp dance before your eyes, taking your equipment with it!',
      'drop:me',
      'slot:rightHand',
      'sackrm:a',
      'beltrm:d',
      {
        spread: [
          [
            { x: 13, y: 24, item: { name: 'Gold', value: 50 } },
            { x: 13, y: 24, item: sword },
            { x: 13, y: 24, item: { uuid: 'a' } },
            { x: 13, y: 24, item: { uuid: 'd' } },
          ],
          { x: 11, y: 22 },
          2,
          true,
        ],
      },
    ]);
  });

  it('strips an npc with no gold at radius zero', () => {
    const victim = npcMake({ uuid: 'victim' });
    deathKill(npcMake({ shouldStrip: true, stripX: 10, stripY: 20 }), victim);
    expect(n.log).not.toContain('stat:victim:strips');
    expect(n.log.at(-1)).toEqual({
      spread: [[], { x: 11, y: 22 }, 0, true],
    });
  });

  it('does not strip a player with second wind', () => {
    const me = playerMake({
      hp: { current: 0 },
      effects: { _hash: { SecondWind: {} } },
    });
    deathKill(npcMake({ shouldStrip: true, stripX: 1, stripY: 1 }), me);
    expect(n.log).toEqual(['agro:rat:me', 'agro:me:rat']);
  });

  it('eats a player', () => {
    n.settings['corpse'] = {
      eatXpLossMultiplier: 0.01,
      eatSkillLossMultiplier: 333,
    };
    const me = playerMake({
      hp: { current: 0 },
      skills: { sword: 1, mace: 2 },
    });
    deathKill(npcMake({ name: 'Grue', shouldEatTier: 1.5 }), me);
    expect(me.stats[Stat.HP]).toBe(19);
    expect(n.log).toEqual([
      'agro:rat:me',
      'agro:me:rat',
      'msg:me:Grue makes a quick meal out of you!',
      'lose:me:hp:1',
      'exploss:me:120',
      'skillloss:me:sword:499',
    ]);
  });

  it('eats at a fractional tier without taking hp', () => {
    n.settings['corpse'] = {
      eatXpLossMultiplier: 0.1,
      eatSkillLossMultiplier: 10,
    };
    const me = playerMake({ hp: { current: 0 }, skills: { mace: 2 } });
    deathKill(npcMake({ name: 'Grue', shouldEatTier: 0.5 }), me);
    expect(n.log.slice(2)).toEqual([
      'msg:me:Grue makes a quick meal out of you!',
      'lose:me:hp:0',
      'exploss:me:400',
      'skillloss:me:mace:5',
    ]);
  });
});

describe('hand drops', () => {
  it('rolls death grip and ancient grip for players', () => {
    const me = () =>
      playerMake({
        hp: { current: 0, minimum: 0, maximum: 10 },
        traitLevels: { DeathGrip: 3, AncientGrip: 4 },
      });
    deathDie(game, me(), npcMake({ uuid: 'k' }));
    expect(n.grips).toEqual([7]);
    expect(n.hands).toEqual(['me:left', 'me:right']);
    n.hands = [];
    n.gripHold = true;
    deathDie(game, me(), npcMake({ uuid: 'k' }));
    expect(n.hands).toEqual([]);
  });

  it('drops npc hands without rolling when stripped', () => {
    deathKill(npcMake({ shouldStrip: true, stripX: 1, stripY: 1 }), npcMake());
    expect(n.hands).toEqual(['rat:left', 'rat:right']);
    expect(n.grips).toEqual([]);
  });
});

describe('map xp multiplier', () => {
  const expFor = (exp: number) => {
    n.log = [];
    deathKill(playerMake({ exp }), npcMake());
    return n.log.find((x) => `${x}`.startsWith('exp:'));
  };

  it('uses the map cuts', () => {
    n.settings['map.xpMultiplier'] = {
      uncut: 1,
      firstSoftCut: 2,
      secondSoftCut: 3,
      hardCut: 4,
      unknown: 5,
    };
    deathSettingsLoad();
    expect(expFor(0)).toBe('exp:me:100');
    n.map = { firstCutExp: 100, secondCutExp: 200, maxLevelExp: 300 };
    expect(expFor(99)).toBe('exp:me:20');
    expect(expFor(100)).toBe('exp:me:40');
    expect(expFor(199)).toBe('exp:me:40');
    expect(expFor(200)).toBe('exp:me:60');
    expect(expFor(299)).toBe('exp:me:60');
    expect(expFor(300)).toBe('exp:me:80');
  });

  it('has defaults', () => {
    deathSettingsLoad();
    expect(expFor(0)).toBe('exp:me:2');
    n.map = { firstCutExp: 100, secondCutExp: 200, maxLevelExp: 300 };
    expect(expFor(0)).toBe('exp:me:20');
    expect(expFor(100)).toBe('exp:me:18');
    expect(expFor(200)).toBe('exp:me:15');
    expect(expFor(300)).toBe('exp:me:10');
  });
});
