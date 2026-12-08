import { getStat, perceptionGet } from '@lotr/characters';
import { settingClassConfigGet, traitLevel } from '@lotr/content';
import { worldGetMapAndState } from '@lotr/world';
import { hasEffect } from '@lotr/effects';
import type { ICharacter, INPC, IPlayer } from '@lotr/interfaces';
import { Allegiance, Stat } from '@lotr/interfaces';
import { darknessIsDarkAt } from './darkness';

// whether or not this spot is hideable (near a wall, or in dark)
export function visibilityCanContinueHidingAtSpot(char: ICharacter): boolean {
  const map = worldGetMapAndState(char.map)?.map;
  if (!map) return false;

  if (darknessIsDarkAt(char.map, char.x, char.y)) return true;
  if (!map.checkIfCanHideAt(char.x, char.y)) return false;

  return true;
}

// whether or not someone can hide
export function visibilityCanHide(char: ICharacter): boolean {
  if (hasEffect(char, 'Revealed')) return false;
  if (hasEffect(char, 'Hidden')) return false;
  if (hasEffect(char, 'Singing') && !traitLevel(char, 'Shadowsong')) {
    return false;
  }

  const requiresMPToHide = settingClassConfigGet<'requiresMPToHide'>(
    char.baseClass,
    'requiresMPToHide',
  );

  if (requiresMPToHide && char.mp.current <= 0) return false;

  if (!visibilityCanContinueHidingAtSpot(char)) return false;

  return true;
}

// the reason you can't hide
export function visibilityReasonUnableToHide(char: ICharacter): string {
  if (hasEffect(char, 'Revealed')) {
    return 'You cannot hide right now!';
  }
  if (hasEffect(char, 'Hidden')) {
    return 'You are already hidden!';
  }

  const requiresMPToHide = settingClassConfigGet<'requiresMPToHide'>(
    char.baseClass,
    'requiresMPToHide',
  );

  if (requiresMPToHide && char.mp.current <= 0) {
    return 'You do not have the energy to hide!';
  }

  if (!visibilityCanContinueHidingAtSpot(char)) return 'You cannot hide here!';

  return '';
}

// whether or not someone can see through another characters potential stealth
export function visibilityCanSeeThroughStealthOf(
  char: ICharacter,
  hiding: ICharacter,
): boolean {
  if (!char || !hiding) return false;

  // if the looker is a GM, they can see everything
  if (char.allegiance === Allegiance.GM) return true;

  // some creatures appear *only* for certain others (thanksgiving, etc)
  if (
    (hiding as INPC).onlyVisibleTo &&
    (hiding as INPC).onlyVisibleTo !== char.uuid
  ) {
    return false;
  }

  // if in same party, they can always see each other
  if (
    (hiding as IPlayer).partyName &&
    (char as IPlayer).partyName === (hiding as IPlayer).partyName
  ) {
    return true;
  }

  // if the hider is invisible and the seer does not have truesight, they are not visible
  if (hasEffect(hiding, 'Invisibility') && !hasEffect(char, 'TrueSight')) {
    return false;
  }

  // nothing can see shadowmeld
  if (hasEffect(hiding, 'Shadowmeld')) return false;

  // last are stealth checks, if you have hidden it triggers the perception/stealth checks
  if (hasEffect(hiding, 'Hidden')) {
    // perception is simple: stats + level. thieves get a multiplier
    const perception = perceptionGet(char);

    // stealth is also simple: stats + level + skill. thieves get a multiplier
    const stealth = getStat(hiding, Stat.Stealth);

    const canSee = perception > stealth;

    return canSee;
  }

  return true;
}
