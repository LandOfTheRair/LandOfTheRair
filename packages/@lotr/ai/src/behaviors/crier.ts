import { random, sample } from 'lodash';
import type { Parser } from 'muud';

import type {
  IAIBehavior,
  ICrierBehavior,
  INPC,
  IServerGame,
} from '@lotr/interfaces';
import { MessageType } from '@lotr/interfaces';
import { consoleDebug } from '@lotr/logger';
import { messageSendLogToRadius } from '@lotr/messages';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports

export class CrierBehavior implements IAIBehavior {
  private messages: string[] = [];
  private lastMessageShouted = '';
  private ticksForNextMessage = 0;

  init(game: IServerGame, npc: INPC, parser: Parser, behavior: ICrierBehavior) {
    this.messages = behavior.messages;

    // add hello, if it's not added by the npc dialog
    try {
      parser
        .addCommand('hello')
        .setSyntax(['hello'])
        .setLogic(
          async () =>
            'Hello, adventurer! I love yelling out helpful things, feel free to stick around!',
        );
    } catch (e) {
      consoleDebug('Crier', npc.name, e);
    }
  }

  tick(game: IServerGame, npc: INPC) {
    if (this.ticksForNextMessage > 0) {
      this.ticksForNextMessage--;
      return;
    }

    this.ticksForNextMessage = random(5, 10);
    const nextMessage = sample(
      this.messages.filter((x) => x !== this.lastMessageShouted),
    ) as string;
    this.lastMessageShouted = nextMessage;

    messageSendLogToRadius(npc, 8, { message: nextMessage, from: npc.name }, [
      MessageType.NPCChatter,
    ]);
  }
}
