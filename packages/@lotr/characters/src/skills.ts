import { calcSkillLevelForCharacter } from '@lotr/exp';
import type { ICharacter, IPlayer, Skill, Stat } from '@lotr/interfaces';
import { getStat } from './stats';

// get the skill level for the character
export function getSkillLevel(character: ICharacter, skill: Skill) {
  return (
    calcSkillLevelForCharacter(character, skill) +
    getStat(character, `${skill.toLowerCase()}Bonus` as Stat)
  );
}

export function playerSkillTrain(
  player: IPlayer,
  skill: Skill,
  amt: number,
): void {
  player.paidSkills[skill] = player.paidSkills[skill] || 0;

  const baseVal = player.paidSkills[skill] ?? 0;
  player.paidSkills[skill] = baseVal + amt;

  if (isNaN(baseVal + amt)) player.paidSkills[skill] = amt;
}
