import {
  achievementsCheckAll,
  getStat,
  isDead,
  isPlayer,
} from '@lotr/characters';
import { settingGameGet, settingGetMaxSkillExp } from '@lotr/content';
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
  if (isDead(player) && skillGained > 0) return;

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

// flag a certain skill for a player
export function playerSkillFlag(player: IPlayer, skill: Skill | Skill[]): void {
  if (!isPlayer(player)) return;

  player.flaggedSkills = Array.isArray(skill) ? skill : [skill];

  if (skill.length !== 0) {
    player.skillTicks = settingGameGet('character', 'skillActiveTicks') ?? 30;
  }
}

// gain all currently flagged skills
export function playerSkillGainCurrent(
  player: IPlayer,
  skillGained: number,
): void {
  if (!player.flaggedSkills || !player.flaggedSkills.length) return;

  const [primary, secondary, tertiary, quaternary] = player.flaggedSkills as [
    Skill,
    Skill,
    Skill,
    Skill,
  ];

  if (quaternary) {
    const skillgain = settingGameGet('skillgain', 'four') ?? [];
    playerSkillTryGain(player, primary, skillGained * (skillgain[0] ?? 0.45));
    playerSkillTryGain(player, secondary, skillGained * (skillgain[1] ?? 0.25));
    playerSkillTryGain(player, tertiary, skillGained * (skillgain[2] ?? 0.15));
    playerSkillTryGain(
      player,
      quaternary,
      skillGained * (skillgain[3] ?? 0.15),
    );
  } else if (tertiary) {
    const skillgain = settingGameGet('skillgain', 'three') ?? [];
    playerSkillTryGain(player, primary, skillGained * (skillgain[0] ?? 0.55));
    playerSkillTryGain(player, secondary, skillGained * (skillgain[1] ?? 0.25));
    playerSkillTryGain(player, tertiary, skillGained * (skillgain[2] ?? 0.2));
  } else if (secondary) {
    const skillgain = settingGameGet('skillgain', 'two') ?? [];
    playerSkillTryGain(player, primary, skillGained * (skillgain[0] ?? 0.75));
    playerSkillTryGain(player, secondary, skillGained * (skillgain[1] ?? 0.25));
  } else {
    const skillgain = settingGameGet('skillgain', 'one') ?? [];
    playerSkillTryGain(player, primary, skillGained * (skillgain[0] ?? 1));
  }
}
