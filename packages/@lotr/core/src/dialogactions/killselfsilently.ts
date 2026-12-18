import type { IKillSelfSilentlyAction, INPC, IPlayer } from '@lotr/interfaces';
import { messageSendLogToRadius } from '@lotr/messages';
import { template } from 'lodash';
import { npcDieFake } from '../npcdeath';
import type { IActionResult } from './result';

// KILL self, silently, as if moving to another location
export function dialogActionKillSelfSilentlyHandle(
  action: IKillSelfSilentlyAction,
  npc: INPC,
  player: IPlayer,
): IActionResult {
  let returnMessage = 'Bye!';

  const { leaveMessage } = action;
  if (leaveMessage) {
    returnMessage = template(leaveMessage)(player);
    messageSendLogToRadius(npc, 4, {
      from: npc.name,
      message: returnMessage,
      except: [player.uuid],
    });
  }

  npcDieFake(npc);

  return { messages: [returnMessage], shouldContinue: true };
}
