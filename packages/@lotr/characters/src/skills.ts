import {
  calcSkillLevelForCharacter,
  calcTradeskillLevelForCharacter,
} from '@lotr/exp';
import type {
  ICharacter,
  IPlayer,
  Skill,
  Stat,
  Tradeskill,
} from '@lotr/interfaces';
import { cleanNumber } from '@lotr/shared';
import { achievementsCheckAll } from './achievements';
import { isDead } from './status';
import { getStat } from './stats';

// get the skill level for the character
export function getSkillLevel(character: ICharacter, skill: Skill) {
  return (
    calcSkillLevelForCharacter(character, skill) +
    getStat(character, `${skill.toLowerCase()}Bonus` as Stat)
  );
}

// coins that would not buy a whole point of training are left with the player
export function playerSkillTrainingBuy(
  coins: number,
  coinsPerPoint: number,
): { gained: number; coinsTaken: number } {
  const gained = Math.floor(coins / coinsPerPoint);
  return { gained, coinsTaken: Math.ceil(gained * coinsPerPoint) };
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

// gain tradeskill skill for a character
export function playerTradeskillGain(
  player: IPlayer,
  skill: Tradeskill,
  skillGained: number,
): void {
  if (isDead(player)) return;
  if (!skill) return;

  skillGained = cleanNumber(skillGained, 0);

  const oldSkillValue = calcTradeskillLevelForCharacter(player, skill);

  player.tradeskills[skill.toLowerCase() as Tradeskill] = Math.max(
    (player.tradeskills[skill.toLowerCase() as Tradeskill] ?? 0) + skillGained,
    0,
  );

  const newSkillValue = calcTradeskillLevelForCharacter(player, skill);

  if (oldSkillValue !== newSkillValue && newSkillValue % 5 === 0) {
    achievementsCheckAll(player);
  }
}
