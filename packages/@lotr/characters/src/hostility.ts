import { hasEffect } from '@lotr/effects';
import type { ICharacter, INPC, IPlayer } from '@lotr/interfaces';
import { Allegiance, Hostility, Stat } from '@lotr/interfaces';
import { isHostileTo } from '@lotr/shared';
import { isPet } from './pet';
import { isPlayer } from './player';
import { getStat } from './stats';

interface TargettingOpts {
  allowTargettingNonHostile: boolean;
}

// hostility check: order is important
// important: updates to this _might_ need to be made to client/hostilityLevelFor()
export function targetCheckForHostility(
  me: ICharacter,
  target: ICharacter,
  targetOpts: Partial<TargettingOpts> = {},
): boolean {
  const allowTargettingNonHostile =
    targetOpts.allowTargettingNonHostile ?? false;

  const amIAPlayer = isPlayer(me);
  const amIAnNPC = amIAPlayer === false;

  const isTargetAPlayer = isPlayer(target);
  const isTargetAnNPC = isTargetAPlayer === false;

  const amIAPet = isPet(me);
  const myOwner = (me as INPC).owner;

  // I cannot be hostile with myself
  if (target === me) return false;

  // I cannot be hostile towards GMs
  if (target.allegiance === Allegiance.GM) return false;

  // if either of us are in the NeverAttack group, well, no hostility
  if (amIAnNPC && isTargetAnNPC) {
    const myMonsterGroup = (me as INPC).monsterGroup;
    const targetMonsterGroup = (target as INPC).monsterGroup;

    if (
      myMonsterGroup === 'NeverAttack' ||
      targetMonsterGroup === 'NeverAttack'
    ) {
      return false;
    }
  }

  // if I'm looking at a natural resource and I don't hate it, I'm not hostile to it
  if (
    target.allegiance === Allegiance.NaturalResource &&
    !me.allegianceReputation?.NaturalResource
  ) {
    return false;
  }

  // if either of us have agro for each other, true
  if (me.agro[target.uuid] || target.agro[me.uuid]) {
    return true;
  }

  // a good enough disguise wins over the enemy rules below
  if (
    hasEffect(target, 'Disguise') &&
    getStat(me, Stat.WIL) < getStat(target, Stat.CHA)
  ) {
    return false;
  }

  // pet logic is more limited, so we start with this
  if (amIAPet && myOwner) {
    //  I can't target my owner
    if (target === myOwner) return false;

    // if my owner is hostile to it, so am I
    return targetCheckForHostility(myOwner, target);
  }

  // player logic
  if (amIAPlayer) {
    // we can't be hostile towards our party members. das da rule.
    if ((me as IPlayer).partyName) {
      const myPartyName = (me as IPlayer).partyName;
      const targetPartyName = (target as IPlayer).partyName;

      if (myPartyName === targetPartyName) return false;
    }

    // if the npc isn't hostile to me by default, I won't be either
    const targetHostility: Hostility =
      (target as INPC).hostility ?? Hostility.OnHit;

    if (
      !allowTargettingNonHostile &&
      [Hostility.Never, Hostility.OnHit].includes(targetHostility)
    ) {
      return false;
    }

    // if they're an enemy, simply yes
    if (target.allegiance === Allegiance.Enemy) return true;

    // if they're always hostile, simply yes
    if (targetHostility === Hostility.Always) return true;
  }

  // npc logic
  if (amIAnNPC) {
    // if I'm an enemy, and they're a player, yes
    if (me.allegiance === Allegiance.Enemy && isTargetAPlayer) return true;

    if (
      (me as INPC).hostility === Hostility.Faction &&
      (isHostileTo(me, target.allegiance) || isHostileTo(target, me.allegiance))
    ) {
      return true;
    }

    // if we're always hostile, but in different groups, lets brawl
    const isSomeoneHostileAlways =
      (me as INPC).hostility === Hostility.Always ||
      (target as INPC).hostility === Hostility.Always;

    const areTargetsDifferentGroups =
      (me as INPC).monsterGroup !== (target as INPC).monsterGroup;

    if (isSomeoneHostileAlways && areTargetsDifferentGroups) {
      return true;
    }
  }

  // if we're the same allegiance, barring extenuating circumstances, we're not hostile
  if (me.allegiance === target.allegiance) {
    return false;
  }

  return false;
}
