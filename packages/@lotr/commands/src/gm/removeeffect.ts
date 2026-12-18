import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';
import { effectRemove } from '@lotr/effects-engine';

export class GMRemoveEffect extends MacroCommand {
  override aliases = ['@removeeffect', '@remeff', '@re'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const [creature, effect] = args.arrayArgs as [string, string];

    const target = targetGetFirstPossibleInViewRange(player, creature);
    if (!target) return this.youDontSeeThatPerson(player, creature);

    const effectData = target.effects._hash[effect];
    if (!effectData) {
      return this.sendMessage(player, 'Could not find that effect.');
    }

    effectRemove(target, effectData);
    delete target.effects._hash[effect];
  }
}
