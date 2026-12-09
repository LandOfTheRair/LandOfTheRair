import { Injectable } from 'injection-js';
import type { Account } from '@lotr/db';
import {
  ObjectId,
  AccountAchievements,
  AccountBank,
  AccountDaily,
  AccountLockers,
  Player,
  PlayerQuests,
  PlayerItems,
  PlayerLockers,
  PlayerStatistics,
  PlayerTraits,
  dbCollectionGet,
  dbFindMany,
  dbFindSingle,
  dbSave,
  dbDelete,
  dbPersistObjectGet,
} from '@lotr/db';

import { healToFull, syncBaseStatistics } from '@lotr/characters';
import { settingGameGet, itemCreate } from '@lotr/content';
import { initializeCharacter } from '@lotr/initializers';
import type { IPlayer } from '@lotr/interfaces';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class CharacterDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(Player);
    coll.createIndex({ name: 1 });

    const stats = dbCollectionGet(PlayerStatistics);
    stats.createIndex({ name: 1 });
  }

  public async createCharacter(
    account: Account,
    { slot, name, allegiance, baseclass, gender, weapons },
  ): Promise<IPlayer> {
    const oldPlayerSlot = account.players.findIndex(
      (char) => char?.charSlot === slot,
    );

    const { baseXP, baseRep } = settingGameGet('character');

    let lockers = new PlayerLockers();
    lockers._id = new ObjectId();

    let startingXP = baseXP ?? 1000;
    let startingSkills = {};

    if (oldPlayerSlot !== -1) {
      const oldPlayer = account.players[oldPlayerSlot];
      startingXP = Math.max(
        baseXP ?? 1000,
        Math.floor(account.players[oldPlayerSlot].exp / 2),
      );
      lockers = oldPlayer.lockers as PlayerLockers;
      startingSkills = oldPlayer.skills;

      await this.deletePlayer(account.players[oldPlayerSlot] as Player);
      account.players.splice(oldPlayerSlot, 1);
    }

    const characterDetails = this.game.characterRoller.rollCharacter({
      allegiance,
      baseclass,
      weapons,
    });

    const player = new Player();
    Object.assign(player, initializeCharacter());
    player._id = new ObjectId();

    player._account = account._id;

    await this.game.characterDB.populatePlayer(player, account);

    Object.keys(characterDetails.items).forEach((itemSlot) => {
      player.items.equipment[itemSlot] = characterDetails.items[itemSlot];
    });

    player.charSlot = slot;
    player.name = name;
    player.allegiance = allegiance;
    player.baseClass = baseclass;
    player.gender = gender;
    player.currency = { gold: characterDetails.gold };
    player.stats = characterDetails.stats;
    player.skills = characterDetails.skills;
    player.traits.tp = 2;
    player.allegianceReputation[player.allegiance] = baseRep ?? 500;

    // load old player data
    player.exp = startingXP;
    player.paidSkills = startingSkills;

    player.lockers = lockers;
    player._lockers = lockers._id;

    this.game.playerHelper.becomeClass(player, player.baseClass);
    healToFull(player);

    player.items.sack.items = [itemCreate('Newbie Book')];

    account.players.push(player);
    await this.savePlayer(player);

    return player;
  }

  public async loadPlayers(account: Account): Promise<Player[]> {
    const players = await dbFindMany<Player>(Player, {
      _account: account._id,
    });

    for (const player of players) {
      await this.populatePlayer(player, account);
    }

    return players;
  }

  public async reloadPlayerAccountInfo(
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

  public async loadPlayerDailyInfo(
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
    player.quests.npcDailyQuests =
      daily?.daily?.[player.charSlot]?.quests ?? {};
  }

  public async populatePlayer(player: Player, account: Account): Promise<void> {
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

  public async deletePlayer(player: Player): Promise<void> {
    await Promise.all([
      dbDelete(player),
      dbDelete(player.items as PlayerItems),
      dbDelete(player.traits as PlayerTraits),
      dbDelete(player.quests as PlayerQuests),
      dbDelete(player.statistics as PlayerStatistics),
      dbDelete(player.lockers as PlayerLockers),
    ]);
  }

  public async saveAllPlayers(players: Player[]): Promise<any> {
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
      this.game.playerHelper.reformatPlayerBeforeSave(player);
      syncBaseStatistics(player);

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
        .replaceOne(
          dbPersistObjectGet(player.accountLockers as AccountLockers),
        );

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

  public async savePlayer(player: Player): Promise<void> {
    this.game.playerHelper.reformatPlayerBeforeSave(player);
    syncBaseStatistics(player);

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
}
