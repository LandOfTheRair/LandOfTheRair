import { MacroCommand, worldMapStateGetForCharacter } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class SingEmote extends MacroCommand {
  override aliases = ['sing'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const state = worldMapStateGetForCharacter(player);
    if (!state) return;

    const playersInView = state.getAllPlayersInRange(player, 4);
    const target = targetGetFirstPossibleInViewRange(player, args.stringArgs);

    if (!target || args.arrayArgs.length === 0 || target === player) {
      this.sendChatMessage(player, 'You sing!');
      playersInView
        .filter((element) => element !== player)
        .forEach((p) => {
          this.sendChatMessage(p, `${player.name} sings!`);
        });
      return;
    }

    this.sendChatMessage(player, `You sing with ${target.name}!`);
    this.sendChatMessage(target, `${player.name} sings with you!`);
    playersInView
      .filter((element) => element !== player && element !== target)
      .forEach((p) => {
        this.sendChatMessage(p, `${player.name} sings with ${target.name}!`);
      });
  }
}
