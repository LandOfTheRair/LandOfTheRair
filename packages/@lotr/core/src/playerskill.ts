import {
  achievementsCheckAll,
  getStat,
  isDead,
  isPlayer,
} from '@lotr/characters';
import { settingGetMaxSkillExp } from '@lotr/content';
import type { Player } from '@lotr/db';
import { calcSkillLevelForCharacter } from '@lotr/exp';
import type { IPlayer } from '@lotr/interfaces';
import { Skill, Stat } from '@lotr/interfaces';
import { premiumSkillGained } from '@lotr/premium';
import { cleanNumber } from '@lotr/shared';
import { worldEventStatGet, worldGetMapAndState } from '@lotr/world';

// whether or not the player can get skill on the current map
export function playerSkillCanGainOnMap(
  player: IPlayer,
  skill: Skill,
): boolean {
  const map = worldGetMapAndState(player.map)?.map;
  if (!map) return false;

  return (player.skills[skill.toLowerCase() as Skill] ?? 0) < map.maxSkillExp;
}

// gain skill for a character
export function playerSkillGain(
  player: IPlayer,
  skill: Skill,
  skillGained: number,
): void {
  if (isDead(player)) return;

  if (!skill) skill = Skill.Martial;

  const skillGainBoostPercent =
    getStat(player, Stat.SkillBonusPercent) +
    worldEventStatGet(Stat.SkillBonusPercent);

  skillGained += Math.floor((skillGainBoostPercent / 100) * skillGained);

  // paid skill is doubled as long as we have money in it
  const paidVal = player.paidSkills?.[skill] ?? 0;
  if (paidVal > 0) {
    player.paidSkills[skill] = paidVal - skillGained;
    skillGained *= 2;
  }

  skillGained = premiumSkillGained(player, skillGained);
  skillGained = cleanNumber(skillGained, 0);

  const oldSkillValue = calcSkillLevelForCharacter(player, skill);

  player.skills[skill.toLowerCase() as Skill] = Math.max(
    (player.skills[skill.toLowerCase() as Skill] ?? 0) + skillGained,
    0,
  );
  player.skills[skill.toLowerCase() as Skill] = Math.min(
    player.skills[skill.toLowerCase() as Skill]!,
    settingGetMaxSkillExp(),
  );

  const newSkillValue = calcSkillLevelForCharacter(player, skill);

  if (
    oldSkillValue !== newSkillValue &&
    newSkillValue % 5 === 0 &&
    isPlayer(player)
  ) {
    achievementsCheckAll(player as Player);
  }
}

// lose some skill (eat, suck)
export function playerSkillLose(
  player: IPlayer,
  skill: Skill,
  skillLost: number,
): void {
  playerSkillGain(player, skill, -skillLost);
}

// try to gain skill based on the current map etc
export function playerSkillTryGain(
  player: IPlayer,
  skill: Skill,
  skillGained: number,
): void {
  if (!playerSkillCanGainOnMap(player, skill)) {
    playerSkillGain(player, skill, 1);
    return;
  }

  playerSkillGain(player, skill, skillGained);
}
