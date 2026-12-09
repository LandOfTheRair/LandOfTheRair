import { sampleSize } from 'lodash';

import { isDead, targetCheckForHostility } from '@lotr/characters';
import type { ICharacter } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
import {
  worldGetMapAndState,
  worldMapStateGetForCharacter,
  worldNumStepsTo,
} from '@lotr/world';
import { visibilityCanSee } from './fov';
import { visibilityCanSeeThroughStealthOf } from './stealth';

export function targetMatchesSearch(
  target: ICharacter,
  findStr: string,
  includes = false,
): boolean {
  return (
    target.uuid === findStr ||
    target.name?.toLowerCase().startsWith((findStr || '').toLowerCase()) ||
    (includes &&
      target.name?.toLowerCase().includes((findStr || '').toLowerCase()))
  );
}

export function targetGetPossibleInViewRange(
  player: ICharacter,
  findStr: string,
  useSight = true,
): ICharacter[] {
  const state = worldMapStateGetForCharacter(player);
  if (!state) return [];

  const allTargets = state.getAllInRange(player, 4, [], useSight);
  const possTargets = allTargets.filter((target) => {
    if (isDead(target)) return false;

    const diffX = target.x - player.x;
    const diffY = target.y - player.y;

    if (useSight && !visibilityCanSee(player, diffX, diffY)) {
      return false;
    }

    // you can always see yourself
    if (
      useSight &&
      player !== target &&
      !visibilityCanSeeThroughStealthOf(player, target)
    ) {
      return false;
    }

    return targetMatchesSearch(target, findStr);
  });

  return possTargets;
}

export function targetGetFirstPossibleInViewRange(
  player: ICharacter,
  findStr: string,
  useSight = true,
): ICharacter | undefined {
  return targetGetPossibleInViewRange(player, findStr, useSight)[0];
}

export function targetGetPossibleAOE(
  caster: ICharacter | undefined,
  center: ICharacter | { x: number; y: number; map: string },
  radius = 0,
  maxTargets = 12,
): ICharacter[] {
  if (!center) return [];
  if ((center as ICharacter).name && isDead(center as ICharacter)) {
    return [];
  }

  const state = worldGetMapAndState(center.map)?.state;
  if (!state) return [];

  const allTargets = state.getAllInRangeForAOE(center, radius, []);
  const possTargets = allTargets.filter((target) => {
    if (isDead(target)) return false;

    if (
      caster &&
      !targetCheckForHostility(caster, target, {
        allowTargettingNonHostile: true,
      })
    ) {
      return false;
    }

    if (
      caster &&
      worldNumStepsTo(caster, target) !== distanceFrom(caster, target)
    ) {
      return false;
    }

    return true;
  });

  return sampleSize(possTargets, maxTargets);
}

export function targetGetPossibleFriendlyAOE(
  caster: ICharacter | undefined,
  center: ICharacter | { x: number; y: number; map: string },
  radius = 0,
  maxTargets = 12,
): ICharacter[] {
  if (!center) return [];
  if ((center as ICharacter).name && isDead(center as ICharacter)) {
    return [];
  }

  const state = worldGetMapAndState(center.map)?.state;
  if (!state) return [];

  const allTargets = state.getAllInRangeForAOE(center, radius, []);
  const possTargets = allTargets.filter((target) => {
    if (isDead(target)) return false;

    if (
      caster &&
      targetCheckForHostility(caster, target, {
        allowTargettingNonHostile: true,
      })
    ) {
      return false;
    }

    if (
      caster &&
      worldNumStepsTo(caster, target) !== distanceFrom(caster, target)
    ) {
      return false;
    }

    return true;
  });

  return sampleSize(possTargets, maxTargets);
}
