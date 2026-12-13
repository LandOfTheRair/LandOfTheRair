import { isPlayer } from '@lotr/characters';
import {
  transmissionMovementPatchSend,
  playerStatusReset,
  teleportCharacterXYSet,
  combatPhysicalAttack,
} from '@lotr/core';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { Spell } from '../../../../models/world/Spell';

export class RiftSlash extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster || !target) return;

    teleportCharacterXYSet(caster, target.x, target.y);
    if (isPlayer(caster)) {
      playerStatusReset(caster as Player, { sendFOV: false });
      transmissionMovementPatchSend(caster as Player);
    }

    combatPhysicalAttack(this.game, caster, target);
  }
}
