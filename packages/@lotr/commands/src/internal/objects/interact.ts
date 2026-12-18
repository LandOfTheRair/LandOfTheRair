import { MacroCommand, worldGetMapAndState, commandDo } from '@lotr/core';
import type { IMacroCommandArgs, IMapState } from '@lotr/interfaces';
import type { Player } from '@lotr/db';

export class Interact extends MacroCommand {
  override aliases = ['interact'];
  override canBeFast = true;
  override canBeInstant = true;

  override execute(player: Player, args: IMacroCommandArgs) {
    const [x, y] = args.arrayArgs.map((v) => +v) as [number, number];
    if (Math.abs(x) > 1 || Math.abs(y) > 1) return;

    const mapData = worldGetMapAndState(player.map);
    if (!mapData.map || !mapData.state) return;

    const interactable = mapData.map.getInteractableAt(
      player.x + x,
      player.y + y,
    );
    if (!interactable) return;

    let cmdInfo: {
      command?: string;
      shouldContinue?: boolean;
      errorMessage?: string;
    } = {};
    switch (interactable.type) {
      case 'Door':
        cmdInfo = this.doDoor(interactable, mapData.state);
        break;
    }

    const { command, shouldContinue, errorMessage } = cmdInfo;
    const sendArgs = `${x} ${y}`;
    if (!command || !shouldContinue) {
      if (errorMessage) this.sendMessage(player, errorMessage);
      return;
    }

    commandDo(player, { command, args: sendArgs }, args.callbacks);
  }

  private doDoor(door: { id: number }, state: IMapState) {
    const isOpen = state.isDoorOpen(door.id);
    return { command: 'open', shouldContinue: !isOpen };
  }
}
