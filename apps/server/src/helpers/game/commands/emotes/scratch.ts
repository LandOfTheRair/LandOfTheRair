import { MacroCommand, worldMapStateGetForCharacter } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class ScratchEmote extends MacroCommand {
  override aliases = ['scratch'];
  override canBeInstant = true;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const state = worldMapStateGetForCharacter(player);
    if (!state) return;

    const playersInView = state.getAllPlayersInRange(player, 4);
    const target = targetGetFirstPossibleInViewRange(player, args.stringArgs);

    if (!target || args.arrayArgs.length === 0 || target === player) {
      this.sendChatMessage(player, 'You scratch yourself!');
      playersInView
        .filter((element) => element !== player)
        .forEach((p) => {
          this.sendChatMessage(
            p,
            `${player.name} scratches ${player.gender === 'male' ? 'himself' : 'herself'}!`,
          );
        });
      return;
    }

    this.game.characterHelper.addAgro(player, target, 1);
    this.sendChatMessage(player, `You scratch ${target.name}!`);
    this.sendChatMessage(target, `${player.name} scratches you!`);
    playersInView
      .filter((element) => element !== player && element !== target)
      .forEach((p) => {
        this.sendChatMessage(p, `${player.name} scratches ${target.name}!`);
      });
  }
}
