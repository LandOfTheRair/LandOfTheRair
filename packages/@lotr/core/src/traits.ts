import { traitGet } from '@lotr/content';
import { effectRemoveSimilar } from '@lotr/effects-engine';
import { characterRecalculateEverything } from '@lotr/equipment';
import type { IPlayer } from '@lotr/interfaces';

export function traitsReset(player: IPlayer): void {
  // unlearn them all (unless ancient) and recalculate the max tp
  Object.keys(player.traits.traitsLearned).forEach((trait) => {
    const traitRef = traitGet(trait, `RT:${player.name}`);
    if (!traitRef) return;
    if (traitRef.isAncient) return;

    delete player.traits.traitsLearned[trait];
  });

  player.traits.tp = (player.level || 1) + 1;

  // remove effects that might cause problems
  effectRemoveSimilar(player, 'Stance', '', true);

  // last, recalculate stats because lots of traits affect stats
  characterRecalculateEverything(player);
}
