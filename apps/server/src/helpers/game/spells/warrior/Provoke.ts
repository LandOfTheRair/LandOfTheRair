import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { MessageType } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { messageSendLogToPlayer, messageSendSimple } from '@lotr/messages';
import { agroAdd } from '@lotr/core';

export class Provoke extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster || !target) return;

    messageSendSimple(caster, `You provoked ${target.name}!`);

    messageSendLogToPlayer(
      target,
      {
        message: `${caster.name} provoked you!`,
        setTarget: caster.uuid,
      },
      [MessageType.Miscellaneous],
    );

    target.lastTargetUUID = caster.uuid;

    agroAdd(
      caster,
      target,
      this.game.spellManager.getPotency(
        caster,
        target,
        spellCastArgs.spellData,
      ),
    );
  }
}
