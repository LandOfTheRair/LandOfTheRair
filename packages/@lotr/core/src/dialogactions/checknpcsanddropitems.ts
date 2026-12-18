import { itemCreate } from '@lotr/content';
import type {
  IDialogCheckNPCsAndDropItemsAction,
  INPC,
  IPlayer,
  ISimpleItem,
} from '@lotr/interfaces';
import { Direction } from '@lotr/interfaces';
import { worldMapStateGetForCharacter } from '@lotr/world';
import { npcDie } from '../npcdeath';
import type { IActionResult } from './result';
import { dialogActionsRun } from './run';

// CHECK for nearby npcs and drop items
export function dialogActionCheckNPCHandle(
  action: IDialogCheckNPCsAndDropItemsAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { npcs, item, checkPassActions, checkFailActions } = action;

  let npcCount = 0;
  const npcsInView =
    worldMapStateGetForCharacter(npc)?.getAllInRange(npc, 4, [], false) ?? [];
  npcsInView.forEach((npcRef) => {
    const npcId = (npcRef as INPC).npcId;
    if (!npcs.includes(npcId)) return;

    npcCount++;
    npcRef.hp.current = -1;
    npcRef.dir = Direction.Center;
    npcDie(npcRef as INPC);
  });

  const didSucceed = npcCount > 0;

  if (didSucceed) {
    const items: ISimpleItem[] = [];
    for (let i = 0; i < npcCount; i++) {
      const itemRef = itemCreate(item);
      items.push(itemRef);
    }

    worldMapStateGetForCharacter(npc)?.addItemsToGround(npc.x, npc.y, items);
  }

  return dialogActionsRun(
    didSucceed ? checkPassActions : checkFailActions,
    npc,
    player,
  );
}
