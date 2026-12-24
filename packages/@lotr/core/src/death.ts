import { random, sample } from 'lodash';

import {
  addStatistic,
  characterStatTotalsCalculate,
  getBaseStat,
  isDead,
  isPlayer,
  playerCalcAXPReward,
  statLosePermanent,
  playerAxpGain,
  playerExpGain,
  playerExpLose,
  playerActionQueueClear,
  playerReputationModify,
} from '@lotr/characters';
import {
  itemPropertyGet,
  settingGameGet,
  traitLevelValue,
  itemCreate,
  itemCreateGold,
} from '@lotr/content';
import { agroClear, agroForgetCharacter } from './agro';
import { npcDie } from './npcdeath';
import {
  playerSkillCanGainOnMap,
  playerSkillGainCurrent,
  playerSkillLose,
} from './playerskill';
import { teleportToRespawnPoint } from './teleport';
import { getCurrency, loseCurrency } from '@lotr/currency';
import { hasEffect } from '@lotr/effects';
import { calculateXPRequiredForLevel } from '@lotr/exp';
import type {
  ICharacter,
  INPC,
  IPlayer,
  IServerGame,
  ISimpleItem,
  Skill,
} from '@lotr/interfaces';
import {
  Allegiance,
  Currency,
  Direction,
  ItemSlot,
  Stat,
  TrackedStatistic,
} from '@lotr/interfaces';
import { basePlayerSprite } from '@lotr/shared';
import type { Player } from '@lotr/db';
import {
  inventoryRemoveItemsFromBeltByUUID,
  inventoryRemoveItemsFromSackByUUID,
} from '@lotr/inventory';
import { messageSendLogToPlayer } from '@lotr/messages';
import {
  worldGetMapAndState,
  worldItemDropLocationGet,
  worldPartyMembersInRange,
  worldPartyXPMultiplier,
} from '@lotr/world';
import { questProgressKillTryUpdate } from '@lotr/quests';
import { effectAdd, effectsClearForDeath } from '@lotr/effects-engine';
import { equipmentHandDrop, equipmentSlotSet } from '@lotr/equipment';
import { rollInOneHundred } from '@lotr/rng';

let deathMapXPMultiplier = {
  uncut: 1,
  firstSoftCut: 0.9,
  secondSoftCut: 0.75,
  hardCut: 0.5,
  unknown: 0.1,
};

export function deathSettingsLoad(): void {
  deathMapXPMultiplier = settingGameGet('map', 'xpMultiplier') ?? {
    uncut: 1,
    firstSoftCut: 0.9,
    secondSoftCut: 0.75,
    hardCut: 0.5,
    unknown: 0.1,
  };
}

// drop your hands on the ground
export function characterHandsDrop(char: ICharacter): void {
  if (isPlayer(char)) {
    const value =
      traitLevelValue(char, 'DeathGrip') + traitLevelValue(char, 'AncientGrip');
    if (rollInOneHundred(value)) return;
  }

  equipmentHandDrop(char, 'left');
  equipmentHandDrop(char, 'right');
}

function playerMapExpMultiplierGet(player: IPlayer): number {
  const map = worldGetMapAndState(player.map)?.map;
  if (!map) return deathMapXPMultiplier.unknown;

  if (player.exp < map.firstCutExp) return deathMapXPMultiplier.uncut;
  if (player.exp < map.secondCutExp) return deathMapXPMultiplier.firstSoftCut;
  if (player.exp < map.maxLevelExp) return deathMapXPMultiplier.secondSoftCut;

  return deathMapXPMultiplier.hardCut;
}

function deathPlayerKillXPMultiplierGet(spawnTime: number): number {
  const deathXPMultiplierMaxHours =
    settingGameGet('npc', 'deathXPMultiplierMaxHours') ?? 8;
  const deathXPMultiplierMaxXP =
    settingGameGet('npc', 'deathXPMultiplierMaxXP') ?? 4;

  const maxMinutesElapsed = deathXPMultiplierMaxHours * 60;
  const minutesElapsed = Math.floor((Date.now() - spawnTime) / 1000 / 60);
  const accountedMinutes = Math.min(maxMinutesElapsed, minutesElapsed);
  const divisor = accountedMinutes / maxMinutesElapsed;

  return deathXPMultiplierMaxXP * divisor;
}

// make a default corpse
function deathPlayerCorpseCreate(player: IPlayer): ISimpleItem {
  const baseCorpse = itemCreate('Corpse');
  baseCorpse.mods.desc = `the corpse of ${player.name}`;
  baseCorpse.mods.corpseUsername = player.username;
  baseCorpse.mods.sprite = basePlayerSprite(player) + 4;

  return baseCorpse;
}

// create npc corpse
function deathNpcCorpseCreate(npc: INPC): ISimpleItem | undefined {
  if (npc.noCorpseDrop) return undefined;

  const baseCorpse = itemCreate('Corpse');
  baseCorpse.mods.desc = `the corpse of a ${npc.name}`;
  baseCorpse.mods.sprite = npc.sprite + 4;

  return baseCorpse;
}

// corpse creating
function deathCorpseCreate(
  character: ICharacter,
  killer?: ICharacter,
): ISimpleItem | undefined {
  if (isPlayer(character)) {
    if (((killer as INPC)?.shouldEatTier ?? 0) > 0) return undefined;

    return deathPlayerCorpseCreate(character as IPlayer);
  } else {
    if (character.allegiance === Allegiance.NaturalResource) return undefined;
    return deathNpcCorpseCreate(character as INPC);
  }
}

// mark last death location, add dead effect, clear action queue, check low con, drop hands if npc killed me
function deathPlayerDie(
  game: IServerGame,
  dead: IPlayer,
  corpse?: ISimpleItem,
  killer?: ICharacter,
): void {
  playerActionQueueClear(dead as Player);

  addStatistic(dead, TrackedStatistic.Deaths);

  dead.lastDeathLocation = { map: dead.map, x: dead.x, y: dead.y };
  const deathTimer = settingGameGet('corpse', 'playerExpire') ?? 500;
  effectAdd(dead, killer?.name ?? '', 'Dead', {
    effect: { duration: deathTimer },
  });
  dead.dir = Direction.Center;

  if (corpse) {
    const state = worldGetMapAndState(dead.map)?.state;
    state?.addItemToGround(dead.x, dead.y, corpse);
  } else {
    teleportToRespawnPoint(game, dead as Player);
  }

  // lose a CON if you die (min of 1)
  statLosePermanent(dead, Stat.CON, 1);

  // get a warning if your CON is too low
  if (getBaseStat(dead, Stat.CON) <= 3) {
    effectAdd(dead, '', 'LowCON');

    // and lose max hp if you keep dying
    const lowCONHPLossThreshold =
      settingGameGet('character', 'lowCONHPLossThreshold') ?? 10;
    if (getBaseStat(dead, Stat.HP) > lowCONHPLossThreshold) {
      statLosePermanent(dead, Stat.HP, 1);
    }
  }

  // drop your hand items
  if (killer && !isPlayer(killer)) {
    characterHandsDrop(dead);
  }

  characterStatTotalsCalculate(dead);
}

// dying functions
export function deathDie(
  game: IServerGame,
  dead: ICharacter,
  killer?: ICharacter,
): void {
  if (!isDead(dead)) return;
  if (dead.hp.current === -1) return;

  dead.hp.current = -1;
  delete dead.spellChannel;

  effectsClearForDeath(dead);
  dead.dir = Direction.Center;
  dead.combatTicks = 0;

  if (killer) {
    agroClear(dead, killer);
    agroClear(killer, dead);
  }

  if (!isPlayer(dead)) {
    const state = worldGetMapAndState(dead.map)?.state;
    agroForgetCharacter(dead, (uuid) => state?.getCharacterByUUID(uuid));
  }

  const corpse = deathCorpseCreate(dead, killer);

  if (isPlayer(dead)) {
    const shouldMakeCorpse = ((killer as INPC)?.shouldEatTier ?? 0) <= 0;
    deathPlayerDie(
      game,
      dead as IPlayer,
      shouldMakeCorpse ? (corpse as ISimpleItem) : undefined,
      killer,
    );
  } else {
    npcDie(dead as INPC, corpse, killer);
  }
}

// clear action queue of the dead uuid
function deathPlayerKill(killer: IPlayer, dead: ICharacter): void {
  playerActionQueueClear(killer as Player, dead.uuid);
  if (isPlayer(dead)) return;

  addStatistic(killer, TrackedStatistic.Kills);

  if (hasEffect(dead, 'Dangerous')) {
    addStatistic(killer, TrackedStatistic.KillsLair);
  }

  const npc: INPC = dead as INPC;

  const aliveMultiplier = deathPlayerKillXPMultiplierGet(
    npc.spawnedAt ?? Date.now(),
  );
  const baseEarnedExp = random(npc.giveXp.min, npc.giveXp.max);
  const earnedExp = baseEarnedExp * (1 + aliveMultiplier);

  const gainKillRewards = (rewarded: IPlayer, multiplier = 1) => {
    const axpRewardThreshold =
      settingGameGet('character', 'axpRewardThreshold') ?? 5;
    if (rewarded.level - npc.level <= axpRewardThreshold) {
      playerAxpGain(rewarded, playerCalcAXPReward(npc));
    }

    questProgressKillTryUpdate(rewarded, npc.npcId);

    const mult = playerMapExpMultiplierGet(rewarded);
    playerExpGain(rewarded, earnedExp * multiplier * mult);

    rewarded.flaggedSkills = (rewarded.flaggedSkills || []).filter((x) =>
      playerSkillCanGainOnMap(rewarded, x),
    );
    playerSkillGainCurrent(rewarded, npc.skillOnKill * multiplier);

    npc.allegianceMods.forEach(({ delta, allegiance }) => {
      playerReputationModify(rewarded, allegiance, delta);
    });
  };

  gainKillRewards(killer);

  const partyMembers = worldPartyMembersInRange(killer);
  const partyMultiplier = worldPartyXPMultiplier(killer);

  partyMembers.forEach((otherPlayer) => {
    gainKillRewards(otherPlayer, partyMultiplier);
  });
}

// strip a character to a location w/ a radius
function deathStrip(
  character: ICharacter,
  x: number,
  y: number,
  radius = 0,
): void {
  if (hasEffect(character, 'SecondWind')) return;

  if (isPlayer(character)) {
    addStatistic(character as IPlayer, TrackedStatistic.Strips);
  }

  messageSendLogToPlayer(character, {
    message:
      'You see a flaming wisp dance before your eyes, taking your equipment with it!',
  });

  const {
    state,
    x: dropX,
    y: dropY,
  } = worldItemDropLocationGet(character, x, y);

  const pickSlot = () => ({
    x: random(dropX - radius, dropX + radius),
    y: random(dropY - radius, dropY + radius),
  });

  characterHandsDrop(character);

  const allItemDrops: Array<{ x: number; y: number; item: ISimpleItem }> = [];

  // take the gold
  const goldTotal = getCurrency(character, Currency.Gold);
  if (goldTotal > 0) {
    loseCurrency(character, goldTotal, Currency.Gold);

    const goldItem = itemCreateGold(goldTotal);
    allItemDrops.push({ ...pickSlot(), item: goldItem });
  }

  // take the gear
  Object.keys(character.items.equipment).forEach((itemSlot) => {
    const item = character.items.equipment[itemSlot as ItemSlot];
    if (!item) return;

    // potions don't strip
    if (itemSlot === ItemSlot.Potion) return;

    allItemDrops.push({ ...pickSlot(), item });
    equipmentSlotSet(character, itemSlot as ItemSlot, undefined);
  });

  // take the belt & sack
  const sackItems = character.items.sack.items
    .filter((item) => !itemPropertyGet(item, 'succorInfo'))
    .map((item) => ({ ...pickSlot(), item }));

  inventoryRemoveItemsFromSackByUUID(
    character,
    sackItems.map((i) => i.item.uuid),
  );
  allItemDrops.push(...sackItems);

  const beltItems = character.items.belt.items
    .filter((item) => !itemPropertyGet(item, 'succorInfo'))
    .map((item) => ({ ...pickSlot(), item }));

  inventoryRemoveItemsFromBeltByUUID(
    character,
    beltItems.map((i) => i.item.uuid),
  );
  allItemDrops.push(...beltItems);

  // finally, banish them to the ground
  state.addItemsToGroundSpread(
    allItemDrops,
    { x: dropX, y: dropY },
    radius,
    true,
  );
}

// try to strip, try to eat
function deathNpcKill(killer: INPC, dead: ICharacter): void {
  // clear the agro when something is killed by an npc
  agroClear(killer, dead);
  agroClear(dead, killer);

  // if they can strip, they strip
  if (killer.shouldStrip && killer.stripX && killer.stripY) {
    deathStrip(dead, killer.stripX, killer.stripY, killer.stripRadius);
  }

  // if they can eat, they eat
  const eatTier = killer.shouldEatTier ?? 0;

  if (eatTier > 0) {
    messageSendLogToPlayer(dead, {
      message: `${killer.name} makes a quick meal out of you!`,
    });

    const { eatXpLossMultiplier, eatSkillLossMultiplier } =
      settingGameGet('corpse');

    const lostXP = Math.floor(
      calculateXPRequiredForLevel(dead.level) * eatXpLossMultiplier * eatTier,
    );
    const lostSkill = Math.floor(eatSkillLossMultiplier * eatTier);
    const randomSkill = sample(Object.keys(dead.skills)) as Skill;

    statLosePermanent(dead, Stat.HP, Math.floor(eatTier));

    playerExpLose(dead as IPlayer, lostXP);
    playerSkillLose(dead as IPlayer, randomSkill, lostSkill);
  }
}

// killin'
export function deathKill(killer: ICharacter, dead: ICharacter): void {
  if (!isDead(dead)) return;

  const rewarded = (killer as INPC).owner ?? killer;

  if (isPlayer(rewarded)) {
    deathPlayerKill(rewarded as IPlayer, dead);
  } else {
    deathNpcKill(killer as INPC, dead);
  }
}
