import { itemCreate } from '@lotr/content';
import type {
  IDialogCheckNPCsAndDropItemsAction,
  INPC,
  IPlayer,
  ISimpleItem,
} from '@lotr/interfaces';
import { Direction } from '@lotr/interfaces';
import { worldMapStateGetForCharacter } from '@lotr/world';
import { dialogActionHandle } from '../dialogaction';
import { npcDie } from '../npcdeath';
import type { IActionResult } from './result';

// CHECK for nearby npcs and drop items
export function dialogActionCheckNPCHandle(
  action: IDialogCheckNPCsAndDropItemsAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  const { npcs, item, checkPassActions, checkFailActions } = action;

  const retMessages: string[] = [];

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

  const actions = (didSucceed ? checkPassActions : checkFailActions) ?? [];

  for (const subAction of actions) {
    const { messages, shouldContinue } = dialogActionHandle(
      subAction,
      npc,
      player,
    );
    retMessages.push(...messages);

    if (!shouldContinue) {
      return { messages: retMessages, shouldContinue: false };
    }
  }

  return { messages: retMessages, shouldContinue: true };
}
