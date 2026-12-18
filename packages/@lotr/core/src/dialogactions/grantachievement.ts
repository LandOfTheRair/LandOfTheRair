import { achievementEarn } from '@lotr/characters';
import type { Player } from '@lotr/db';
import type { IGrantAchievementAction, INPC, IPlayer } from '@lotr/interfaces';
import type { IActionResult } from './result';

// GIVE the player an achievement
export function dialogActionGrantAchievementHandle(
  action: IGrantAchievementAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { achievementName } = action;

  achievementEarn(player as Player, achievementName);

  return { messages: [], shouldContinue: true };
}
