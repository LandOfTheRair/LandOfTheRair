import { MacroCommand, worldGetMapAndState } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';

export class PetTarget extends MacroCommand {
  override aliases = ['pettarget'];
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!player.pets?.length) {
      this.sendMessage(player, "You don't have any pets!");
      return;
    }

    const target = targetGetFirstPossibleInViewRange(player, args.stringArgs);

    if (!target || target === player) {
      player.pets.forEach((pet) => {
        const ai = worldGetMapAndState(pet.map)
          .state?.getNPCSpawner(pet.uuid)
          ?.getNPCAI(pet.uuid);

        if (!ai) {
          this.sendMessage(player, 'Could not get AI to reset agro!');
          return;
        }

        ai.resetAgro(true);

        messageSendLogToPlayer(player, {
          message: `Agro reset!`,
          from: pet.name,
        });
      });

      return;
    }

    player.pets.forEach((pet) => {
      const ai = worldGetMapAndState(pet.map)
        .state?.getNPCSpawner(pet.uuid)
        ?.getNPCAI(pet.uuid);

      if (!ai) {
        this.sendMessage(player, 'Could not get AI to reset agro!');
        return;
      }

      ai.focusTarget(target);

      messageSendLogToPlayer(player, {
        message: `Focusing targetting on ${target.name}!`,
        from: pet.name,
      });
    });
  }
}
