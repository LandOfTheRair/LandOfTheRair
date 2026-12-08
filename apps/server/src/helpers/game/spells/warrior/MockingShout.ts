import { worldMapStateGetForCharacter } from '@lotr/core';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { messageSendSimple } from '@lotr/messages';

export class MockingShout extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    messageSendSimple(caster, 'You mock your foes!');

    const state = worldMapStateGetForCharacter(caster);
    if (!state) return;

    state
      .getAllHostilesWithoutVisibilityTo(caster, 4)
      .forEach((foundTarget) => {
        messageSendSimple(foundTarget, `${caster.name} is mocking you!`);
        this.game.characterHelper.addAgro(
          caster,
          foundTarget,
          this.game.spellManager.getPotency(
            caster,
            target,
            spellCastArgs.spellData,
          ),
        );
      });
  }
}
