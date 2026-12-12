import { traitGet, traitLevel, traitTreeGet } from '@lotr/content';
import { effectRemoveSimilar } from '@lotr/effects-engine';
import { characterRecalculateEverything } from '@lotr/equipment';
import type { BaseClass, IPlayer, ITraitTreeTrait } from '@lotr/interfaces';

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

// get the specific trait in the tree
export function traitInTreeGet(
  baseClass: BaseClass,
  trait: string,
): ITraitTreeTrait | undefined {
  return traitTreeGet(baseClass)!.allTreeTraits[trait];
}

// whether or not the player can learn the trait
export function traitCanLearn(player: IPlayer, trait: string): boolean {
  const traitRef = traitInTreeGet(player.baseClass, trait);
  if (!traitRef) return false;

  return (
    (traitRef.isAncient ? player.traits.ap > 0 : player.traits.tp > 0) &&
    (player.traits.traitsLearned[trait] ?? 0) < traitRef.maxLevel &&
    player.level >= traitRef.requiredLevel &&
    (traitRef.requires
      ? traitLevel(player, traitRef.requires) >=
        traitInTreeGet(player.baseClass, traitRef.requires)!.maxLevel
      : true)
  );
}

// learn a trait! very easy. increment a number, decrement a diff one
export function traitLearn(
  player: IPlayer,
  trait: string,
  doRecalculate = true,
): void {
  if (!traitCanLearn(player, trait)) return;

  const traitRef = traitGet(trait, `LT:${player.name}`);
  if (!traitRef) return;

  if (traitRef.isAncient) {
    player.traits.ap--;
  } else {
    player.traits.tp--;
  }

  player.traits.traitsLearned[trait] = player.traits.traitsLearned[trait] || 0;
  player.traits.traitsLearned[trait]++;

  if (doRecalculate) {
    // last, recalculate stats because lots of traits affect stats
    characterRecalculateEverything(player);
  }
}
