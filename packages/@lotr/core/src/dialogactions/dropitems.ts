import { itemCreate } from '@lotr/content';
import type { IDropItemsAction, INPC, IPlayer } from '@lotr/interfaces';
import { worldMapStateGetForCharacter } from '@lotr/world';
import type { IActionResult } from './result';

// DROP an item on the ground
export function dialogActionDropItemsHandle(
  action: IDropItemsAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { item, amount } = action;

  const items = Array(amount ?? 1)
    .fill(null)
    .map((x) => itemCreate(item));
  worldMapStateGetForCharacter(npc)?.addItemsToGround(npc.x, npc.y, items);

  return { messages: [], shouldContinue: true };
}
