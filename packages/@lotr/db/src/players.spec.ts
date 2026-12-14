import { ObjectId } from 'mongodb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Account } from './models/orm/Account';
import { AccountAchievements } from './models/orm/AccountAchievements';
import { AccountBank } from './models/orm/AccountBank';
import { AccountDaily } from './models/orm/AccountDaily';
import { AccountLockers } from './models/orm/AccountLockers';
import { Player } from './models/orm/Player';
import { PlayerItems } from './models/orm/PlayerItems';
import { PlayerLockers } from './models/orm/PlayerLockers';
import { PlayerQuests } from './models/orm/PlayerQuests';
import { PlayerStatistics } from './models/orm/PlayerStatistics';
import { PlayerTraits } from './models/orm/PlayerTraits';
import {
  dbPlayerAccountInfoLoad,
  dbPlayerDailyInfoLoad,
  dbPlayerDelete,
  dbPlayerPopulate,
  dbPlayerSave,
  dbPlayerSaveReformat,
  dbPlayersLoad,
  dbPlayersSave,
} from './players';

const playerStore = vi.hoisted(() => ({
  findSingle: vi.fn(),
  findMany: vi.fn(),
  save: vi.fn(),
  delete: vi.fn(),
  updateOne: vi.fn(),
  bulk: new Map<unknown, unknown[][]>(),
  executes: [] as unknown[],
}));

vi.mock('./database', () => ({
  dbFindSingle: playerStore.findSingle,
  dbFindMany: playerStore.findMany,
  dbSave: playerStore.save,
  dbDelete: playerStore.delete,
  dbPersistObjectGet: (entity: unknown) => ({ persisted: entity }),
  dbCollectionGet: (entity: unknown) => ({
    updateOne: (...args: unknown[]) => playerStore.updateOne(entity, ...args),
    initializeUnorderedBulkOp: () => {
      const ops: unknown[][] = [];
      playerStore.bulk.set(entity, ops);
      return {
        find: (filter: unknown) => ({
          upsert: () => ({
            replaceOne: (doc: unknown) => ops.push([filter, 'replace', doc]),
            updateOne: (doc: unknown) => ops.push([filter, 'update', doc]),
          }),
        }),
        execute: () => {
          playerStore.executes.push(entity);
          return Promise.resolve(entity);
        },
      };
    },
  }),
}));

const makeTestAccount = (): Account => {
  const account = new Account();
  account._id = new ObjectId();
  return account;
};

const makeTestPlayer = (account: Account): Player => {
  const player = new Player();
  player._id = new ObjectId();
  player._account = account._id;
  player.charSlot = 1;
  player.items = Object.assign(new PlayerItems(), { _id: new ObjectId() });
  player.traits = Object.assign(new PlayerTraits(), { _id: new ObjectId() });
  player.quests = Object.assign(new PlayerQuests(), {
    _id: new ObjectId(),
    npcDailyQuests: { q: 1 },
  });
  player.statistics = Object.assign(new PlayerStatistics(), {
    _id: new ObjectId(),
  });
  player.lockers = Object.assign(new PlayerLockers(), { _id: new ObjectId() });
  player.dailyItems = { i: 2 };
  return player;
};

const daily = (player: Player) => ({
  $set: {
    'daily.1': {
      quests: player.quests.npcDailyQuests,
      items: player.dailyItems,
    },
  },
});

describe('player db', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    playerStore.findSingle.mockResolvedValue(null);
    playerStore.save.mockResolvedValue(undefined);
    playerStore.delete.mockResolvedValue(undefined);
    playerStore.bulk.clear();
    playerStore.executes = [];
  });

  it('populates stored sub documents by their ids', async () => {
    const player = new Player();
    player._items = new ObjectId();
    player._traits = new ObjectId();
    player._quests = new ObjectId();
    player._statistics = new ObjectId();
    player._lockers = new ObjectId();
    const stored = [
      new PlayerItems(),
      new PlayerTraits(),
      new PlayerQuests(),
      new PlayerStatistics(),
      new PlayerLockers(),
    ];
    stored.forEach((doc) => playerStore.findSingle.mockResolvedValueOnce(doc));

    await dbPlayerPopulate(player, makeTestAccount());

    expect(playerStore.findSingle.mock.calls).toEqual([
      [PlayerItems, { _id: player._items }],
      [PlayerTraits, { _id: player._traits }],
      [PlayerQuests, { _id: player._quests }],
      [PlayerStatistics, { _id: player._statistics }],
      [PlayerLockers, { _id: player._lockers }],
    ]);
    expect([
      player.items,
      player.traits,
      player.quests,
      player.statistics,
      player.lockers,
    ]).toEqual(stored);
    stored.forEach((doc, i) =>
      expect(
        [
          player.items,
          player.traits,
          player.quests,
          player.statistics,
          player.lockers,
        ][i],
      ).toBe(doc),
    );
  });

  it('creates missing sub documents and links them', async () => {
    const player = new Player();

    await dbPlayerPopulate(player, makeTestAccount());

    const pairs: [unknown, unknown, unknown][] = [
      [player.items, PlayerItems, player._items],
      [player.traits, PlayerTraits, player._traits],
      [player.quests, PlayerQuests, player._quests],
      [player.statistics, PlayerStatistics, player._statistics],
      [player.lockers, PlayerLockers, player._lockers],
    ];
    for (const [doc, cls, link] of pairs) {
      expect(doc).toBeInstanceOf(cls);
      expect((doc as { _id: ObjectId })._id).toBeInstanceOf(ObjectId);
      expect(link).toBe((doc as { _id: ObjectId })._id);
    }
  });

  it('replaces found sub documents when the player has no links', async () => {
    const player = new Player();
    const stored = [
      new PlayerItems(),
      new PlayerTraits(),
      new PlayerQuests(),
      new PlayerStatistics(),
      new PlayerLockers(),
    ];
    stored.forEach((doc) => playerStore.findSingle.mockResolvedValueOnce(doc));

    await dbPlayerPopulate(player, makeTestAccount());

    const docs = [
      player.items,
      player.traits,
      player.quests,
      player.statistics,
      player.lockers,
    ];
    docs.forEach((doc, i) => expect(doc).not.toBe(stored[i]));
    expect([
      player._items,
      player._traits,
      player._quests,
      player._statistics,
      player._lockers,
    ]).toEqual(docs.map((doc) => (doc as { _id: ObjectId })._id));
  });

  it('loads and populates every player on the account', async () => {
    const account = makeTestAccount();
    const players = [new Player(), new Player()];
    playerStore.findMany.mockResolvedValue(players);

    expect(await dbPlayersLoad(account)).toBe(players);
    expect(playerStore.findMany).toHaveBeenCalledWith(Player, {
      _account: account._id,
    });
    expect(players.every((p) => p.items instanceof PlayerItems)).toBe(true);
  });

  it('loads account documents or creates them', async () => {
    const account = makeTestAccount();
    const bank = new AccountBank();
    playerStore.findSingle.mockResolvedValueOnce(bank);
    const player = new Player();

    await dbPlayerAccountInfoLoad(player, account);

    expect(playerStore.findSingle.mock.calls).toEqual([
      [AccountBank, { _account: account._id }],
      [AccountLockers, { _account: account._id }],
      [AccountAchievements, { _account: account._id }],
    ]);
    expect(player.bank).toBe(bank);
    for (const [doc, cls] of [
      [player.accountLockers, AccountLockers],
      [player.achievements, AccountAchievements],
    ] as const) {
      expect(doc).toBeInstanceOf(cls);
      expect((doc as AccountLockers)._id).toBeInstanceOf(ObjectId);
      expect((doc as AccountLockers)._account).toBe(account._id);
    }

    playerStore.findSingle.mockResolvedValue(null);
    await dbPlayerAccountInfoLoad(player, account);
    expect(player.bank).toBeInstanceOf(AccountBank);
    expect(player.bank).not.toBe(bank);
    expect((player.bank as AccountBank)._account).toBe(account._id);
    expect((player.bank as AccountBank)._id).toBeInstanceOf(ObjectId);
  });

  it('reads the daily info for the player slot', async () => {
    const account = makeTestAccount();
    const player = makeTestPlayer(account);
    playerStore.findSingle.mockResolvedValueOnce({
      daily: { 1: { items: { a: 1 }, quests: { b: 2 } } },
    });

    await dbPlayerDailyInfoLoad(player, account);

    expect(playerStore.findSingle).toHaveBeenCalledWith(AccountDaily, {
      _account: account._id,
    });
    expect(player.dailyItems).toEqual({ a: 1 });
    expect(player.quests.npcDailyQuests).toEqual({ b: 2 });
    expect(playerStore.save).not.toHaveBeenCalled();
  });

  it('creates missing daily info without waiting and clears the player', async () => {
    const account = makeTestAccount();
    const player = makeTestPlayer(account);
    playerStore.save.mockReturnValue(new Promise(() => {}));

    await dbPlayerDailyInfoLoad(player, account);

    const [saved] = playerStore.save.mock.calls[0];
    expect(saved).toBeInstanceOf(AccountDaily);
    expect(saved._id).toBeInstanceOf(ObjectId);
    expect(saved._account).toBe(account._id);
    expect(player.dailyItems).toEqual({});
    expect(player.quests.npcDailyQuests).toEqual({});
  });

  it('deletes the player and every sub document', async () => {
    const player = makeTestPlayer(makeTestAccount());

    await dbPlayerDelete(player);

    expect(playerStore.delete.mock.calls).toEqual([
      [player],
      [player.items],
      [player.traits],
      [player.quests],
      [player.statistics],
      [player.lockers],
    ]);

    playerStore.delete.mockRejectedValueOnce(new Error('down'));
    await expect(dbPlayerDelete(player)).rejects.toThrow('down');
  });

  it('saves a player, its daily info and the account documents it has', async () => {
    const account = makeTestAccount();
    const player = makeTestPlayer(account);

    await dbPlayerSave(player);
    expect(playerStore.save.mock.calls).toEqual([
      [player],
      [player.items],
      [player.traits],
      [player.quests],
      [player.statistics],
      [player.lockers],
    ]);
    expect(playerStore.updateOne).toHaveBeenCalledWith(
      AccountDaily,
      { _account: account._id },
      daily(player),
    );

    playerStore.save.mockClear();
    player.bank = new AccountBank();
    player.accountLockers = new AccountLockers();
    player.achievements = new AccountAchievements();
    await dbPlayerSave(player);
    expect(playerStore.save.mock.calls.slice(6)).toEqual([
      [player.bank],
      [player.accountLockers],
      [player.achievements],
    ]);

    playerStore.save.mockRejectedValueOnce(new Error('down'));
    await expect(dbPlayerSave(player)).rejects.toThrow('down');
  });

  it('does nothing when saving no players', async () => {
    expect(await dbPlayersSave([])).toBeUndefined();
    expect(playerStore.bulk.size).toBe(0);
  });

  it('bulk saves every document for every player', async () => {
    const account = makeTestAccount();
    const player = makeTestPlayer(account);
    player.bank = new AccountBank();
    player.accountLockers = new AccountLockers();
    player.achievements = new AccountAchievements();

    const result = await dbPlayersSave([player]);

    const byId = (doc: { _id: ObjectId }) => ({ _id: doc._id });
    const byAccount = { _account: account._id };
    const replace = (filter: unknown, doc: unknown) => [
      [filter, 'replace', { persisted: doc }],
    ];
    expect(playerStore.bulk.get(Player)).toEqual(replace(byId(player), player));
    expect(playerStore.bulk.get(PlayerItems)).toEqual(
      replace(byId(player.items as PlayerItems), player.items),
    );
    expect(playerStore.bulk.get(PlayerTraits)).toEqual(
      replace(byId(player.traits as PlayerTraits), player.traits),
    );
    expect(playerStore.bulk.get(PlayerQuests)).toEqual(
      replace(byId(player.quests as PlayerQuests), player.quests),
    );
    expect(playerStore.bulk.get(PlayerStatistics)).toEqual(
      replace(byId(player.statistics as PlayerStatistics), player.statistics),
    );
    expect(playerStore.bulk.get(PlayerLockers)).toEqual(
      replace(byId(player.lockers as PlayerLockers), player.lockers),
    );
    expect(playerStore.bulk.get(AccountBank)).toEqual(
      replace(byAccount, player.bank),
    );
    expect(playerStore.bulk.get(AccountLockers)).toEqual(
      replace(byAccount, player.accountLockers),
    );
    expect(playerStore.bulk.get(AccountAchievements)).toEqual(
      replace(byAccount, player.achievements),
    );
    expect(playerStore.bulk.get(AccountDaily)).toEqual([
      [byAccount, 'update', daily(player)],
    ]);
    expect(result).toEqual(playerStore.executes);
    expect(playerStore.executes).toHaveLength(10);
  });
});

describe('dbPlayerSaveReformat', () => {
  afterEach(() => vi.restoreAllMocks());

  it('stores whole seconds left on timed effects only', () => {
    vi.spyOn(Date, 'now').mockReturnValue(10_000);
    const timed = { endsAt: 15_900 };
    const permanent = { endsAt: -1 };
    const player = {
      effects: { buff: [timed, permanent], debuff: [], _hash: 'x' },
    } as unknown as Player;

    dbPlayerSaveReformat(player);

    expect(timed).toEqual({ endsAt: 15_900, _ticksLeft: 5 });
    expect(permanent).toEqual({ endsAt: -1 });
  });

  it('tolerates a player without effects', () => {
    expect(() => dbPlayerSaveReformat({} as unknown as Player)).not.toThrow();
  });
});
