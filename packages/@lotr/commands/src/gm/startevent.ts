import { eventGet } from '@lotr/content';
import {
  dynamicEventRefStart,
  dynamicEventStop,
  MacroCommand,
  worldEventIsActive,
  worldEventGetActive,
} from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';

export class GMStartEvent extends MacroCommand {
  override aliases = ['@event'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) {
      return this.sendMessage(player, 'You need to specify an event.');
    }

    const [eventName, map] = args.stringArgs.split('=') as [string, string?];

    const eventRef = structuredClone(eventGet(eventName));
    if (!eventRef) {
      return this.sendMessage(player, 'That event does not exist.');
    }

    eventRef.extraData = { map };

    if (worldEventIsActive(eventRef.name)) {
      const event = worldEventGetActive(eventRef.name);
      if (!event) return;

      dynamicEventStop(this.game, event);
      return;
    }

    dynamicEventRefStart(this.game, eventRef);
  }
}
