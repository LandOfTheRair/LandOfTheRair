import { traitLevelValue } from '@lotr/content';
import {
  SpellCommand,
  worldMapStateGetForCharacter,
  combatPhysicalAttack,
} from '@lotr/core';
import type {
  ICharacter,
  IMacroCommandArgs,
  IPlayer,
  PhysicalAttackArgs,
} from '@lotr/interfaces';
import { targetGetPossibleAOE } from '@lotr/visibility';
import { effectAdd } from '@lotr/effects-engine';

export class Sweep extends SpellCommand {
  override aliases = ['sweep', 'art sweep'];
  override requiresLearn = true;

  override mpCost() {
    return 0;
  }

  override canCastSpell() {
    return true;
  }

  override range(char: ICharacter) {
    return 0;
  }

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    this.use(player, player, { attackRange: 0 });
  }

  override use(
    user: ICharacter,
    target: ICharacter,
    opts: PhysicalAttackArgs = {},
  ): void {
    const state = worldMapStateGetForCharacter(user);
    if (!state) return;

    const foundTargets = targetGetPossibleAOE(user, user, 0, 8);

    if (foundTargets.length === 0) {
      this.sendMessage(user, 'You kick around wildly, hitting no one!');
      return;
    }

    const damageMult = 1 + traitLevelValue(user, 'StrongSweep');

    foundTargets.forEach((chosenTarget, i) => {
      combatPhysicalAttack(this.game, user, chosenTarget, {
        ...opts,
        isKick: true,
        damageMult,
        numAttacks: foundTargets.length,
        attackNum: i,
      });
    });

    const defensePenalty = 25;
    if (defensePenalty > 0) {
      effectAdd(user, user, 'LoweredDefenses', {
        effect: { extra: { potency: defensePenalty } },
      });
    }
  }
}
