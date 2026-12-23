import { cloneDeep, sortBy } from 'lodash';
import { traitLevelAdd, traitRunesLearnedOnly } from '@lotr/characters';
import { traitGet, traitLevel, traitTreeGet } from '@lotr/content';
import { effectRemoveSimilar } from '@lotr/effects-engine';
import { characterRecalculateEverything } from '@lotr/equipment';
import { messageSendLogToPlayer } from '@lotr/messages';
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
  traitLevelAdd(player, trait, 1);

  if (doRecalculate) {
    // last, recalculate stats because lots of traits affect stats
    characterRecalculateEverything(player);
  }
}

// how many prerequisites sit above this trait in its tree
function traitRequirementDepth(baseClass: BaseClass, trait: string): number {
  const requires = traitInTreeGet(baseClass, trait)?.requires;
  return requires ? 1 + traitRequirementDepth(baseClass, requires) : 0;
}

// ancient traits survive a reset, and prerequisites have to be learned first
function traitBuildLearnOrder(
  baseClass: BaseClass,
  traits: Record<string, number>,
): string[] {
  const resetTraits = Object.keys(traits).filter(
    (trait) => !traitInTreeGet(baseClass, trait)?.isAncient,
  );

  return sortBy(resetTraits, (trait) =>
    traitRequirementDepth(baseClass, trait),
  );
}

// build management
export function traitBuildSave(player: IPlayer, buildSlot: number): void {
  player.traits.savedBuilds[buildSlot] = {
    name: `Build ${buildSlot + 1}`,
    traits: cloneDeep(player.traits.traitsLearned),
    runes: cloneDeep(player.runes),
  };

  messageSendLogToPlayer(player, {
    message: `Saved ${player.traits.savedBuilds[buildSlot].name}!`,
  });
}

export function traitBuildHas(player: IPlayer, buildSlot: number): boolean {
  return !!player.traits.savedBuilds[buildSlot];
}

export function traitBuildLoad(player: IPlayer, buildSlot: number): void {
  if (!traitBuildHas(player, buildSlot)) return;

  traitsReset(player);

  const loadBuild = player.traits.savedBuilds[buildSlot]!;
  messageSendLogToPlayer(player, {
    message: `Loading ${loadBuild.name}...`,
  });

  traitBuildLearnOrder(player.baseClass, loadBuild.traits).forEach((trait) => {
    for (let i = 0; i < loadBuild.traits[trait]!; i++) {
      traitLearn(player, trait, false);
    }
  });

  if (loadBuild.runes) {
    player.runes = traitRunesLearnedOnly(player, loadBuild.runes);
  }

  characterRecalculateEverything(player);
}

export function traitBuildRename(
  player: IPlayer,
  buildSlot: number,
  name: string,
): void {
  if (!traitBuildHas(player, buildSlot)) return;

  player.traits.savedBuilds[buildSlot]!.name = name;
}
