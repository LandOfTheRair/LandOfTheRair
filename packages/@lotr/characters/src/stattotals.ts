import { clamp } from 'lodash';

import {
  coreAllegianceStats,
  itemCanGetBenefitsFrom,
  itemGet,
  itemGetStats,
  itemPropertyGet,
  settingGameGet,
  traitLevel,
} from '@lotr/content';
import { effectStatBonuses } from '@lotr/effects';
import type { ICharacter, IPlayer } from '@lotr/interfaces';
import {
  GivesBonusInHandItemClasses,
  ItemClass,
  ItemSlot,
  Stat,
} from '@lotr/interfaces';
import { worldGetMapAndState } from '@lotr/world';
import { isPlayer } from './player';
import { characterStatValueFromTraits } from './stats';
import { stealthPenaltyGet } from './stealth';

// calculate the total stats for a character from their current loadout
export function characterStatTotalsCalculate(character: ICharacter): void {
  const oldPerception = character.totalStats[Stat.Perception];
  const oldStealth = character.totalStats[Stat.Stealth];

  let bonusStats: Partial<Record<Stat, number>> = {};

  if (isPlayer(character)) {
    bonusStats = (character as IPlayer).quests.questStats;
  }

  const defaultMove = settingGameGet('character', 'defaultMove') ?? 3;

  // reset stats to the base values
  character.totalStats = Object.assign({}, character.stats);
  character.totalStats[Stat.Move] =
    character.totalStats[Stat.Move] ?? defaultMove;

  const addedStats = new Set<Stat>();
  const addStat = (stat: Stat, bonus: number) => {
    addedStats.add(stat);
    character.totalStats[stat] =
      (character.totalStats[stat] || 0) + (bonus ?? 0);
  };

  // add quest completion bonuses
  Object.keys(bonusStats).forEach((stat) => {
    addStat(stat as Stat, bonusStats[stat as Stat] as number);
  });

  // add hidden allegiance bonuses
  const allegianceStats = coreAllegianceStats();
  (allegianceStats[character.allegiance] || []).forEach(({ stat, value }) => {
    addStat(stat, value);
  });

  // calculate stats from gear
  Object.keys(character.items.equipment).forEach((itemSlot) => {
    const item = character.items.equipment[itemSlot as ItemSlot];
    if (!item) return;

    // no bonus if we can't technically use the item
    if (
      isPlayer(character) &&
      !itemCanGetBenefitsFrom(character as IPlayer, item)
    ) {
      return;
    }

    // only some items give bonuses in hands
    const itemClass = itemPropertyGet(item, 'itemClass') ?? ItemClass.Rock;
    if (
      [ItemSlot.RightHand, ItemSlot.LeftHand].includes(itemSlot as ItemSlot) &&
      !GivesBonusInHandItemClasses.includes(itemClass)
    ) {
      return;
    }

    // shields don't work in right hand unless you have the trait
    if (
      itemClass === ItemClass.Shield &&
      itemSlot === ItemSlot.RightHand &&
      !traitLevel(character, 'Shieldbearer')
    ) {
      return;
    }

    // add each stat
    const bonuses = itemGetStats(item);
    Object.values(Stat).forEach((stat) => {
      addStat(stat, bonuses[stat] ?? 0);
    });

    // if the item can level up, add those stats, too
    const levelup = itemPropertyGet(item, 'levelupCurrent')?.currentLevel ?? 0;
    const levelupStats = itemGet(item.name)?.levelup?.statsPerLevel ?? {};

    Object.keys(levelupStats).forEach((stat) => {
      const bonus = levelupStats[stat as Stat] ?? 0;
      addStat(stat as Stat, Math.floor(bonus * levelup));
    });
  });

  // floored once everything is added, so a penalty on one item can't eat a bonus on the next
  addedStats.forEach((stat) => {
    character.totalStats[stat] = Math.max(character.totalStats[stat] ?? 0, 0);
  });

  // get trait/effect stats
  const traitStatBoosts = characterStatValueFromTraits(character);
  const effectStatBoosts = effectStatBonuses(character);

  const addStatsFromHash = (hash: Partial<Record<Stat, number>>) => {
    (Object.keys(hash) as Stat[]).forEach((stat) => {
      character.totalStats[stat] = character.totalStats[stat] || 0;
      character.totalStats[stat]! += hash[stat]!;
    });
  };

  addStatsFromHash(traitStatBoosts);
  addStatsFromHash(effectStatBoosts);

  // set hp/mp
  if (character.totalStats.hp) {
    character.hp.maximum = character.totalStats.hp;
    character.hp.current = Math.min(character.hp.current, character.hp.maximum);
  }

  if (character.totalStats.mp) {
    character.mp.maximum = character.totalStats.mp;
    character.mp.current = Math.min(character.mp.current, character.mp.maximum);
  }

  // can't move more than one screen at a time
  const maxMove = settingGameGet('character', 'maxMove') ?? 4;
  character.totalStats[Stat.Move] = clamp(
    character.totalStats[Stat.Move] ?? 0,
    0,
    maxMove,
  );

  // if we're a player and our perception changes, we do a full visual update
  const state = worldGetMapAndState(character.map)?.state;
  if (!state) return;

  if (
    isPlayer(character) &&
    oldPerception !== character.totalStats[Stat.Perception]
  ) {
    state.triggerFullUpdateForPlayer(character as IPlayer);
  }

  // update stealth to do hide reductions
  if ((character.totalStats[Stat.Stealth] ?? 0) > 0) {
    character.totalStats[Stat.Stealth] = Math.max(
      0,
      (character.totalStats[Stat.Stealth] ?? 0) - stealthPenaltyGet(character),
    );

    // if the stealth is different we gotta trigger an update
    if (oldStealth !== character.totalStats[Stat.Stealth]) {
      state.triggerPlayerUpdateInRadius(character.x, character.y);
    }
  }
}
