import type { Allegiance, ICharacter, IPlayer } from '@lotr/interfaces';
import { worldEventIsActive } from '@lotr/world';
import { DateTime } from 'luxon';

// get the offset for players daily quests
function playerDailyOffsetGet(player: IPlayer): number {
  return player.name.charCodeAt(0);
}

// check if a character is a player
export function isPlayer(character: ICharacter): boolean {
  return !!(character as IPlayer).username;
}

export function playerGetCurrentDaily(player: IPlayer): number {
  const now = DateTime.fromObject({ zone: 'utc' });
  const start = DateTime.fromObject({
    zone: 'utc',
    year: now.year,
    month: 1,
    day: 1,
  });
  const diff = +now - +start;
  const oneDay = 1000 * 60 * 60 * 24;
  const day = Math.floor(diff / oneDay);

  return day + playerDailyOffsetGet(player);
}

export function playerReputationModify(
  player: IPlayer,
  allegiance: Allegiance,
  mod: number,
): void {
  // event that can double rep gain
  if (worldEventIsActive('Friendship Festival')) {
    mod *= 2;
  }

  player.allegianceReputation[allegiance] =
    player.allegianceReputation[allegiance] ?? 0;
  player.allegianceReputation[allegiance]! += mod;
}

export function playerActionQueueClear(player: IPlayer, target?: string) {
  // if we specify a target, we remove them from the queue as convenience
  if (player && player.actionQueue && target) {
    player.actionQueue.fast = player.actionQueue.fast.filter(
      (x) => !(x as any).args.stringArgs.includes(target),
    );
    player.actionQueue.slow = player.actionQueue.slow.filter(
      (x) => !(x as any).args.stringArgs.includes(target),
    );
    return;
  }

  // otherwise, just reset the entire queue
  player.actionQueue = { fast: [], slow: [] };
}
