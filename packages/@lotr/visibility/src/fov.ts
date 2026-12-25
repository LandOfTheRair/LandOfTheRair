import { get, setWith } from 'lodash';

import { hasEffect } from '@lotr/effects';
import type { ICharacter } from '@lotr/interfaces';
import { FOVVisibility } from '@lotr/interfaces';
import { worldGetMapAndState } from '@lotr/world';
import { darknessIsDarkAt } from './darkness';
import { fovInputsRecord, fovInputsUnchanged } from './fovcache';

// calculate a fov for a character and set it
export function visibilityCalculateFOV(character: ICharacter): void {
  const { map, state } = worldGetMapAndState(character.map);
  if (!map) return;

  const flags =
    (hasEffect(character, 'Blind') ? 1 : 0) +
    (hasEffect(character, 'DarkVision') ? 2 : 0) +
    (hasEffect(character, 'WallSight') ? 4 : 0);
  if (state && fovInputsUnchanged(character, state, flags)) return;

  const affected = {};

  const dist = 4;

  // blind OR dark and no darkvision
  if (
    hasEffect(character, 'Blind') ||
    (darknessIsDarkAt(character.map, character.x, character.y) &&
      !hasEffect(character, 'DarkVision'))
  ) {
    for (let xx = character.x - dist; xx <= character.x + dist; xx++) {
      for (let yy = character.y - dist; yy <= character.y + dist; yy++) {
        setWith(
          affected,
          [xx - character.x, yy - character.y],
          FOVVisibility.CantSee,
          Object,
        );
      }
    }

    // no dark, calculate fov
  } else {
    map.fovCalculator.compute(
      character.x,
      character.y,
      dist,
      (x: number, y: number) =>
        get(affected, [x - character.x, y - character.y]) >=
        FOVVisibility.CanSee,
      (x: number, y: number) => {
        if (
          darknessIsDarkAt(character.map, x, y) &&
          hasEffect(character, 'DarkVision')
        ) {
          setWith(
            affected,
            [x - character.x, y - character.y],
            FOVVisibility.CanSeeButDark,
            Object,
          );
        } else {
          setWith(
            affected,
            [x - character.x, y - character.y],
            FOVVisibility.CanSee,
            Object,
          );
        }
      },
    );

    if (!hasEffect(character, 'DarkVision')) {
      for (let xx = character.x - dist; xx <= character.x + dist; xx++) {
        for (let yy = character.y - dist; yy <= character.y + dist; yy++) {
          if (!darknessIsDarkAt(character.map, xx, yy)) continue;
          setWith(
            affected,
            [xx - character.x, yy - character.y],
            FOVVisibility.CantSee,
            Object,
          );
        }
      }
    }
  }

  if (hasEffect(character, 'WallSight')) {
    for (let xx = character.x - dist; xx <= character.x + dist; xx++) {
      for (let yy = character.y - dist; yy <= character.y + dist; yy++) {
        setWith(
          affected,
          [xx - character.x, yy - character.y],
          FOVVisibility.CanSee,
          Object,
        );
      }
    }
  }

  character.fov = affected;
  if (state) fovInputsRecord(character, state, flags);
}

// whether or not someone can see a spot in their FOV
export function visibilityCanSee(
  char: ICharacter,
  xOffset: number,
  yOffset: number,
): boolean {
  return get(char.fov, [xOffset, yOffset]) >= FOVVisibility.CanSee;
}

export function visibilityIsVisibleTo(
  ref: ICharacter,
  target: ICharacter,
  useSight = true,
): boolean {
  if (ref.map !== target.map) return false;
  if (!ref.fov && useSight) return false;

  if (ref.fov && useSight) {
    const offsetX = target.x - ref.x;
    const offsetY = target.y - ref.y;
    return visibilityCanSee(ref, offsetX, offsetY);
  }

  return true;
}

export function visibilityIsTargetInViewRange(
  player: ICharacter,
  target: ICharacter,
  useSight = true,
): boolean {
  const diffX = target.x - player.x;
  const diffY = target.y - player.y;

  if (useSight && !visibilityCanSee(player, diffX, diffY)) {
    return false;
  }

  return true;
}
