import { random } from 'lodash';

import {
  achievementsCheckAll,
  characterPermanentStatGain,
  getStat,
} from '@lotr/characters';
import { settingClassConfigGet } from '@lotr/content';
import { characterRecalculateEverything } from '@lotr/equipment';
import {
  calculateSkillXPRequiredForLevel,
  calculateXPRequiredForLevel,
} from '@lotr/exp';
import { guildPlayerSet, guildPlayerSync } from '@lotr/guilds';
import type { BaseClass, IPlayer } from '@lotr/interfaces';
import { Skill, Stat } from '@lotr/interfaces';
import { messageSendSimple } from '@lotr/messages';
import { traitLearn } from './traits';

export function playerClassBecome(
  player: IPlayer,
  baseClass: BaseClass,
  recalculateAfterTrait = true,
) {
  const maxMP = settingClassConfigGet<'baseMP'>(baseClass, 'baseMP');

  player.baseClass = baseClass;
  player.mp.maximum = maxMP;
  player.stats.mp = maxMP;

  player.mp.current = 0;

  const learnTrait = settingClassConfigGet<'learnedTrait'>(
    player.baseClass,
    'learnedTrait',
  );

  if (learnTrait) {
    traitLearn(player, learnTrait, recalculateAfterTrait);
  }

  const castSkill = settingClassConfigGet<'castSkill'>(
    player.baseClass,
    'castSkill',
  );

  if (castSkill === Skill.Restoration) {
    player.skills[Skill.Restoration] = calculateSkillXPRequiredForLevel(1);
  }

  if (castSkill === Skill.Conjuration) {
    player.skills[Skill.Conjuration] = calculateSkillXPRequiredForLevel(1);
  }

  guildPlayerSet(player);
  guildPlayerSync(player);
}

// gain stats for leveling up
export function playerLevelStatsGain(player: IPlayer): void {
  const con = getStat(player, Stat.CON);

  const { hp, mp } = settingClassConfigGet<'levelup'>(
    player.baseClass,
    'levelup',
  );

  const hpGained = Math.floor(
    random(hp.base, (hp.randomConBonusMultiplier * con) / hp.randomConDivisor) +
      con / (hp.bonusConDivisor ?? 2),
  );

  if (hpGained > 0) {
    characterPermanentStatGain(player, Stat.HP, hpGained);

    messageSendSimple(player, `You gained ${hpGained} max HP!`);
  }

  const mpGainStat = getStat(player, mp.statUsed);

  const mpGained = Math.floor(
    random(mp.base, mpGainStat * mp.randomMultiplier) +
      mpGainStat / mp.randomDivisor,
  );

  if (mpGained > 0 && mp.base > 0) {
    characterPermanentStatGain(player, Stat.MP, mpGained);

    messageSendSimple(player, `You gained ${mpGained} max MP!`);
  }

  characterRecalculateEverything(player);
}

// try to level up a player to the maximum possible level they can go based on the trainer they see
export function playerLevelUpTry(player: IPlayer, maxLevel = 0): void {
  do {
    if (player.level >= maxLevel) break;

    const neededXp = calculateXPRequiredForLevel(player.level + 1);
    if (player.exp >= neededXp) {
      player.level += 1;
      if (player.level > player.highestLevel) {
        player.highestLevel = player.level;
        player.traits.tp += 1;
        playerLevelStatsGain(player);
      }
      break;
    } else {
      break;
    }
  } while (player.level < maxLevel);

  achievementsCheckAll(player);
  guildPlayerSync(player);
}
