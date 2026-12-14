import type { Account } from './models/orm/Account';
import { isArray } from 'lodash';
import { ObjectId } from 'mongodb';
import {
  dbCollectionGet,
  dbDelete,
  dbFindMany,
  dbFindSingle,
  dbPersistObjectGet,
  dbSave,
} from './database';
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

export async function dbPlayerPopulate(
  player: Player,
  account: Account,
): Promise<void> {
  const results = await Promise.all([
    dbFindSingle<PlayerItems>(PlayerItems, { _id: player._items }),
    dbFindSingle<PlayerTraits>(PlayerTraits, {
      _id: player._traits,
    }),
    dbFindSingle<PlayerQuests>(PlayerQuests, {
      _id: player._quests,
    }),
    dbFindSingle<PlayerStatistics>(PlayerStatistics, {
      _id: player._statistics,
    }),
    dbFindSingle<PlayerLockers>(PlayerLockers, {
      _id: player._lockers,
    }),
  ]);

  let [items, traits, quests, statistics, lockers] = results;

  if (!items || !player._items) {
    const newItems = new PlayerItems();
    newItems._id = new ObjectId();

    items = newItems;
    player._items = items._id;
  }

  if (!traits || !player._traits) {
    const newTraits = new PlayerTraits();
    newTraits._id = new ObjectId();

    traits = newTraits;
    player._traits = traits._id;
  }

  if (!quests || !player._quests) {
    const newQuests = new PlayerQuests();
    newQuests._id = new ObjectId();

    quests = newQuests;
    player._quests = quests._id;
  }

  if (!statistics || !player._statistics) {
    const newStats = new PlayerStatistics();
    newStats._id = new ObjectId();

    statistics = newStats;
    player._statistics = statistics._id;
  }

  if (!lockers || !player._lockers) {
    const newLockers = new PlayerLockers();
    newLockers._id = new ObjectId();

    lockers = newLockers;
    player._lockers = newLockers._id;
  }

  player.items = items;
  player.traits = traits;
  player.quests = quests;
  player.statistics = statistics;
  player.lockers = lockers;
}

export async function dbPlayersLoad(account: Account): Promise<Player[]> {
  const players = await dbFindMany<Player>(Player, {
    _account: account._id,
  });

  for (const player of players) {
    await dbPlayerPopulate(player, account);
  }

  return players;
}

export async function dbPlayerAccountInfoLoad(
  player: Player,
  account: Account,
): Promise<void> {
  const results = await Promise.all([
    dbFindSingle<AccountBank>(AccountBank, {
      _account: account._id,
    }),
    dbFindSingle<AccountLockers>(AccountLockers, {
      _account: account._id,
    }),
    dbFindSingle<AccountAchievements>(AccountAchievements, {
      _account: account._id,
    }),
  ]);

  let [bank, acctLockers, achievements] = results;

  if (!bank) {
    const newBank = new AccountBank();
    newBank._id = new ObjectId();
    newBank._account = account._id;

    bank = newBank;
  }

  if (!acctLockers) {
    const newAcctLockers = new AccountLockers();
    newAcctLockers._id = new ObjectId();
    newAcctLockers._account = account._id;

    acctLockers = newAcctLockers;
  }

  if (!achievements) {
    const newAchivements = new AccountAchievements();
    newAchivements._id = new ObjectId();
    newAchivements._account = account._id;

    achievements = newAchivements;
  }

  player.bank = bank;
  player.accountLockers = acctLockers;
  player.achievements = achievements;
}

export async function dbPlayerDailyInfoLoad(
  player: Player,
  account: Account,
): Promise<void> {
  const daily = await dbFindSingle<AccountDaily>(AccountDaily, {
    _account: account._id,
  });
  if (!daily) {
    const newDaily = new AccountDaily();
    newDaily._id = new ObjectId();
    newDaily._account = account._id;
    dbSave(newDaily);
  }

  player.dailyItems = daily?.daily?.[player.charSlot]?.items ?? {};
  player.quests.npcDailyQuests = daily?.daily?.[player.charSlot]?.quests ?? {};
}

export async function dbPlayerDelete(player: Player): Promise<void> {
  await Promise.all([
    dbDelete(player),
    dbDelete(player.items as PlayerItems),
    dbDelete(player.traits as PlayerTraits),
    dbDelete(player.quests as PlayerQuests),
    dbDelete(player.statistics as PlayerStatistics),
    dbDelete(player.lockers as PlayerLockers),
  ]);
}

export async function dbPlayerSave(player: Player): Promise<void> {
  const saves = [
    dbSave(player),
    dbSave(player.items as PlayerItems),
    dbSave(player.traits as PlayerTraits),
    dbSave(player.quests as PlayerQuests),
    dbSave(player.statistics as PlayerStatistics),
    dbSave(player.lockers as PlayerLockers),
    dbCollectionGet(AccountDaily).updateOne(
      { _account: player._account },
      {
        $set: {
          [`daily.${player.charSlot}`]: {
            quests: player.quests.npcDailyQuests,
            items: player.dailyItems,
          },
        },
      },
    ),
  ];

  if (player.bank) saves.push(dbSave(player.bank as AccountBank));

  if (player.accountLockers) {
    saves.push(dbSave(player.accountLockers as AccountLockers));
  }

  if (player.achievements) {
    saves.push(dbSave(player.achievements as AccountAchievements));
  }

  await Promise.all(saves);
}

export async function dbPlayersSave(players: Player[]): Promise<any> {
  if (players.length === 0) return;

  const playerColl = dbCollectionGet(Player);
  const itemsColl = dbCollectionGet(PlayerItems);
  const traitsColl = dbCollectionGet(PlayerTraits);
  const questsColl = dbCollectionGet(PlayerQuests);
  const statsColl = dbCollectionGet(PlayerStatistics);
  const lockersColl = dbCollectionGet(PlayerLockers);
  const bankColl = dbCollectionGet(AccountBank);
  const acctLockerColl = dbCollectionGet(AccountLockers);
  const acctDailyColl = dbCollectionGet(AccountDaily);
  const achievementsColl = dbCollectionGet(AccountAchievements);

  const playerOp = playerColl.initializeUnorderedBulkOp();
  const itemOp = itemsColl.initializeUnorderedBulkOp();
  const traitOp = traitsColl.initializeUnorderedBulkOp();
  const questOp = questsColl.initializeUnorderedBulkOp();
  const statsOp = statsColl.initializeUnorderedBulkOp();
  const lockersOp = lockersColl.initializeUnorderedBulkOp();
  const bankOp = bankColl.initializeUnorderedBulkOp();
  const acctLockerOp = acctLockerColl.initializeUnorderedBulkOp();
  const acctDailyOp = acctDailyColl.initializeUnorderedBulkOp();
  const achievementsOp = achievementsColl.initializeUnorderedBulkOp();

  players.forEach((player) => {
    playerOp
      .find({ _id: player._id })
      .upsert()
      .replaceOne(dbPersistObjectGet(player));

    itemOp
      .find({ _id: (player.items as PlayerItems)._id })
      .upsert()
      .replaceOne(dbPersistObjectGet(player.items as PlayerItems));

    traitOp
      .find({ _id: (player.traits as PlayerTraits)._id })
      .upsert()
      .replaceOne(dbPersistObjectGet(player.traits as PlayerTraits));

    questOp
      .find({ _id: (player.quests as PlayerQuests)._id })
      .upsert()
      .replaceOne(dbPersistObjectGet(player.quests as PlayerQuests));

    statsOp
      .find({ _id: (player.statistics as PlayerStatistics)._id })
      .upsert()
      .replaceOne(dbPersistObjectGet(player.statistics as PlayerStatistics));

    lockersOp
      .find({ _id: (player.lockers as PlayerLockers)._id })
      .upsert()
      .replaceOne(dbPersistObjectGet(player.lockers as PlayerLockers));

    bankOp
      .find({ _account: player._account })
      .upsert()
      .replaceOne(dbPersistObjectGet(player.bank as AccountBank));

    acctLockerOp
      .find({ _account: player._account })
      .upsert()
      .replaceOne(dbPersistObjectGet(player.accountLockers as AccountLockers));

    acctDailyOp
      .find({ _account: player._account })
      .upsert()
      .updateOne({
        $set: {
          [`daily.${player.charSlot}`]: {
            quests: player.quests.npcDailyQuests,
            items: player.dailyItems,
          },
        },
      });

    achievementsOp
      .find({ _account: player._account })
      .upsert()
      .replaceOne(
        dbPersistObjectGet(player.achievements as AccountAchievements),
      );
  });

  return Promise.all([
    playerOp.execute(),
    itemOp.execute(),
    traitOp.execute(),
    questOp.execute(),
    statsOp.execute(),
    lockersOp.execute(),
    bankOp.execute(),
    acctLockerOp.execute(),
    acctDailyOp.execute(),
    achievementsOp.execute(),
  ]);
}

export function dbPlayerSaveReformat(player: Player): void {
  // persist remaining ticks so on load we don't lose effect times
  Object.values(player.effects || {}).forEach((arr) => {
    if (!isArray(arr)) return;

    arr.forEach((eff) => {
      if (eff.endsAt === -1) return;
      eff._ticksLeft = Math.floor((eff.endsAt - Date.now()) / 1000);
    });
  });
}
