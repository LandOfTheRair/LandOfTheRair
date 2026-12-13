import { cloneDeep } from 'lodash';

import { getSkillLevel } from '@lotr/characters';
import {
  itemPropertyGet,
  itemPropertySet,
  itemReroll,
  spellGet,
  traitLevelValue,
} from '@lotr/content';
import { groundTrapsGet } from '@lotr/ground';
import type {
  ICharacter,
  IGroundItem,
  IItemEffect,
  IServerGame,
  ISimpleItem,
} from '@lotr/interfaces';
import { ItemClass, Skill } from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';
import { worldGetMapAndState } from '@lotr/world';
import { commandRegistryGet } from './commandregistry';
import { spellCast, spellRefGet } from './spellcast';

export function trapGet(
  map: string,
  x: number,
  y: number,
): IGroundItem | undefined {
  return groundTrapsGet(map, x, y)[0];
}

export function trapCanPlace(map: string, x: number, y: number): boolean {
  return !trapGet(map, x, y);
}

export function trapCanDisarm(user: ICharacter, trap: ISimpleItem): boolean {
  return getSkillLevel(user, Skill.Thievery) > (trap.mods.trapSetSkill ?? 1);
}

export function trapRemove(
  map: string,
  x: number,
  y: number,
  trap: IGroundItem,
) {
  worldGetMapAndState(map).state?.removeItemsFromGround(x, y, [trap]);
}

function trapSet(map: string, x: number, y: number, trap: ISimpleItem) {
  worldGetMapAndState(map).state?.addItemToGround(x, y, trap);
}

function trapEffectCast(
  game: IServerGame,
  target: ICharacter,
  trap: IGroundItem,
) {
  const trapEffect = itemPropertyGet(trap.item, 'trapEffect');
  if (!trapEffect) return;

  const mapState = worldGetMapAndState(target.map)?.state;
  if (!mapState) return;

  const caster = mapState.getCharacterByUUID(trap.item.mods.trapSetBy ?? '');

  const isAOE = (trapEffect.range ?? 0) > 0;
  if (isAOE) {
    commandRegistryGet(trapEffect.name).use(
      caster,
      undefined,
      {
        overrideEffect: { range: trapEffect.range, name: trapEffect.name },
      },
      { x: target.x, y: target.y, map: target.map },
    );
  } else {
    spellCast(game, trapEffect.name, caster, target, cloneDeep(trapEffect));
  }
}

export function trapTrigger(
  game: IServerGame,
  target: ICharacter,
  trap: IGroundItem,
) {
  const trapEffect = itemPropertyGet(trap.item, 'trapEffect');
  if (!trapEffect) return;

  if (
    trap.item.mods.trapSetBy === target.uuid &&
    !trapEffect.extra?.isPositive
  ) {
    return;
  }

  messageSendLogToPlayer(target, {
    message: 'You triggered a trap!',
  });
  trapEffectCast(game, target, trap);

  const trapUses = trap.item.mods.trapUses ?? 1;
  if (trapUses > 0) {
    itemPropertySet(trap.item, 'trapUses', trapUses - 1);
    if (trapUses - 1 <= 0) {
      trapRemove(target.map, target.x, target.y, trap);
    } else {
      worldGetMapAndState(target.map).state?.triggerGroundUpdateInRadius(
        target.x,
        target.y,
      );
    }
  }
}

export function trapPlace(
  x: number,
  y: number,
  placer: ICharacter,
  trap: ISimpleItem,
) {
  trap = itemReroll(trap, false);
  trap.mods.itemClass = ItemClass.TrapSet;
  trap.mods.trapSetBy = placer.uuid;
  trap.mods.trapSetSkill = getSkillLevel(placer, Skill.Thievery);
  trap.mods.trapUses = 1 + traitLevelValue(placer, 'ReusableTraps');

  const trapEffectData = itemPropertyGet(trap, 'trapEffect');
  if (!trapEffectData) return;

  const trapEffect: IItemEffect = cloneDeep(trapEffectData);

  trapEffect.potency *= 1 + traitLevelValue(placer, 'StrongerTraps');
  trapEffect.range = trapEffect.range ?? 0;
  trap.mods.trapEffect = trapEffect;

  const spellRef = spellRefGet(trapEffect.name);
  const calculatedValues = spellRef.getOverrideEffectInfo(
    placer,
    undefined,
    spellGet(trapEffect.name, 'T:PT')!,
    {},
  );
  const baseDuration = calculatedValues.effect?.duration ?? 10;
  const modifiedDuration =
    baseDuration * (1 + traitLevelValue(placer, 'LongerTrapEffects'));
  trapEffect.duration = modifiedDuration;

  if (trapEffect.range > 0) {
    trapEffect.range += traitLevelValue(placer, 'WiderTraps');
  }

  trapSet(placer.map, x, y, trap);
}
