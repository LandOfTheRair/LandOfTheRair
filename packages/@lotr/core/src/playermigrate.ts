import { achievementsCheckAll, traitRunesLearnedOnly } from '@lotr/characters';
import { effectExists, itemGet, traitGet } from '@lotr/content';
import type { Account, Player } from '@lotr/db';
import { hasEffect } from '@lotr/effects';
import { effectAdd } from '@lotr/effects-engine';
import {
  guildByIdGet,
  guildByTagGet,
  guildMemberAdd,
  guildPlayerSet,
  guildPlayerSync,
  guildUpdateSendToPlayer,
} from '@lotr/guilds';
import { initializePlayer } from '@lotr/initializers';
import type {
  BoundedNumber,
  IEffectContainer,
  IPlayer,
  ISimpleItem,
  ItemSlot,
} from '@lotr/interfaces';
import { Direction, GameAction, GuildRole } from '@lotr/interfaces';
import {
  inventoryRemoveItemsFromBeltByUUID,
  inventoryRemoveItemsFromLockerByUUID,
  inventoryRemoveItemsFromPouchByUUID,
  inventoryRemoveItemsFromSackByUUID,
} from '@lotr/inventory';
import { messageSendLogToPlayer } from '@lotr/messages';
import { getSubscriptionTier } from '@lotr/premium';
import { questRecalculateKillsAndStats } from '@lotr/quests';
import { wsSendToSocket } from '@lotr/transmission';
import { isArray, size } from 'lodash';
import uuid from 'uuid/v4';
import { traitsReset } from './traits';

const FOOD_EFFECTS = ['Sated', 'Nourished', 'Malnourished'];

function playerDefaultsFill(player: Player): void {
  const current = player as unknown as Record<string, unknown>;
  Object.entries(initializePlayer({})).forEach(([key, value]) => {
    current[key] ||= value;
  });

  player.uuid ||= uuid();
  player.dir ||= Direction.South;
  player.actionQueue ||= { fast: [], slow: [] };
  player.effects.debuff ||= [];
  player.effects.buff ||= [];
  player.effects.outgoing ||= [];
  player.effects.incoming ||= [];
  player.learnedRecipes ||= [];
  player.tradeskills ||= {};
  player.stats.mp ??= 100;
  player.stats.mpregen ||= 1;
}

// old saves kept the current value in __current
function boundedNumberUpgrade(stat: BoundedNumber & { __current?: number }) {
  if (!stat.__current) return;

  stat.current = stat.__current;
  delete stat.__current;
}

function playerTraitsClean(player: Player): void {
  if (!player.traits.tp && size(player.traits.traitsLearned) === 0) {
    traitsReset(player);
  }

  Object.keys(player.traits.traitsLearned ?? {}).forEach((trait) => {
    if (traitGet(trait, `Migrate:Trait:${player.name}`)) return;
    delete player.traits.traitsLearned[trait];
  });
}

function playerRuneCanKeep(player: Player, rune: string): boolean {
  const item = itemGet(rune);
  if (!item) return false;

  const restrict = item.trait?.restrict ?? [];
  if (restrict.length > 0 && !restrict.includes(player.baseClass)) return false;

  const level = item.requirements?.level;
  return !level || !(player.level < level);
}

function playerRunesClean(player: Player): void {
  player.learnedRunes = player.learnedRunes.filter((rune) =>
    playerRuneCanKeep(player, rune),
  );

  // only valid runes are still learned, so this also drops runes that no longer exist
  player.runes = traitRunesLearnedOnly(player, player.runes);
}

function playerEffectsClean(player: Player): void {
  const { effects } = player;

  (Object.keys(effects) as (keyof IEffectContainer)[]).forEach((buffType) => {
    if (buffType === '_hash') return;

    effects[buffType] = effects[buffType].filter((effect) =>
      effectExists(effect.effectName),
    );
  });

  Object.keys(effects._hash).forEach((name) => {
    if (!effectExists(name)) delete effects._hash[name];
  });
}

function playerCooldownsClean(player: Player): void {
  Object.entries(player.spellCooldowns).forEach(([spell, endsAt]) => {
    if (Date.now() < endsAt) return;
    delete player.spellCooldowns[spell];
  });
}

function playerAccountInfoSet(player: Player, account: Account): void {
  player.agro = {};

  player.isGM = account.isGameMaster;
  player.isTester = account.isTester;
  player.username = account.username;
  player.subscriptionTier = getSubscriptionTier(account);

  player.lastRegionDesc = '';
  player.lastTileDesc = '';

  player.accountLockers.lockers ||= { Shared: { items: [] } };
  player.accountLockers.pouch ||= { items: [] };
  player.accountLockers.materials ||= {};
}

function playerFoodEffectAdd(player: Player): void {
  if (FOOD_EFFECTS.some((effect) => hasEffect(player, effect))) return;

  effectAdd(player, '', 'Sated', { effect: { duration: 21600 } });
}

function invalidItemUUIDs(items: ISimpleItem[]): string[] {
  return items.filter((item) => !itemGet(item.name)).map((item) => item.uuid);
}

function playerEquipmentClean(player: IPlayer): void {
  const { equipment } = player.items;

  (Object.keys(equipment) as ItemSlot[]).forEach((slot) => {
    const item = equipment[slot];
    if (!item || itemGet(item.name)) return;

    equipment[slot] = undefined;
  });
}

function playerContainersClean(player: IPlayer): void {
  const { items, accountLockers, lockers } = player;

  inventoryRemoveItemsFromBeltByUUID(
    player,
    invalidItemUUIDs(items.belt.items),
  );
  inventoryRemoveItemsFromSackByUUID(
    player,
    invalidItemUUIDs(items.sack.items),
  );
  inventoryRemoveItemsFromPouchByUUID(
    player,
    invalidItemUUIDs(accountLockers.pouch.items),
  );

  Object.values(accountLockers.lockers || {})
    .concat(Object.values(lockers.lockers || {}))
    .forEach((locker) => {
      const uuids = invalidItemUUIDs(locker.items);
      inventoryRemoveItemsFromLockerByUUID(player, uuids, locker);
    });
}

// the save keeps how long an effect had left, since its end time passes while offline
function playerEffectTimersRestore(player: Player): void {
  Object.values(player.effects).forEach((effects) => {
    if (!isArray(effects)) return;

    effects.forEach((effect) => {
      if (!effect._ticksLeft) return;
      effect.endsAt = Date.now() + effect._ticksLeft * 1000;
      delete effect._ticksLeft;

      player.effects._hash[effect.effectName] = effect;
    });
  });
}

function playerStaffGuildJoin(player: Player, tag: string): void {
  const guild = guildByTagGet(tag);
  if (!guild) return;

  player.guildId = guild._id.toHexString();
  guildMemberAdd(guild, player, GuildRole.Owner);
}

function playerGuildInfoSend(player: Player): void {
  const guild = guildByIdGet(player.guildId);
  if (!guild) return;

  guildUpdateSendToPlayer(player);

  if (!guild.motd) return;

  setTimeout(() => {
    messageSendLogToPlayer(player, { message: `Guild MOTD: ${guild.motd}` });
  }, 50);
}

function playerGuildLoad(player: Player): void {
  guildPlayerSet(player);
  guildPlayerSync(player);

  wsSendToSocket(player.username, {
    action: GameAction.UpdateGuild,
    guild: null,
  });

  if (player.isGM) playerStaffGuildJoin(player, 'GM');
  if (player.isTester) playerStaffGuildJoin(player, 'TEST');

  playerGuildInfoSend(player);
}

// bring a saved player up to date before they join the game
export function playerMigrate(player: Player, account: Account): void {
  playerDefaultsFill(player);
  boundedNumberUpgrade(player.mp);
  boundedNumberUpgrade(player.hp);

  playerTraitsClean(player);
  playerRunesClean(player);
  playerEffectsClean(player);
  playerCooldownsClean(player);
  playerAccountInfoSet(player, account);
  playerFoodEffectAdd(player);

  playerEquipmentClean(player);
  playerContainersClean(player);
  playerEffectTimersRestore(player);

  questRecalculateKillsAndStats(player);
  achievementsCheckAll(player);
  playerGuildLoad(player);
}
