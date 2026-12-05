import type { ICharacter } from '@lotr/interfaces';

interface FOVInputs {
  state: object;
  x: number;
  y: number;
  version: number;
  flags: number;
}

// keyed by object so characters get no new key (players are diffed and saved whole)
const versions = new WeakMap<object, number>();
const recorded = new WeakMap<ICharacter, FOVInputs>();

// every runtime darkness or opacity change on a map calls this
export function fovSourcesChanged(state: object): void {
  versions.set(state, (versions.get(state) ?? 0) + 1);
}

export function fovInputsUnchanged(
  character: ICharacter,
  state: object,
  flags: number,
): boolean {
  const last = recorded.get(character);
  return (
    last?.state === state &&
    last.x === character.x &&
    last.y === character.y &&
    last.version === (versions.get(state) ?? 0) &&
    last.flags === flags
  );
}

export function fovInputsRecord(
  character: ICharacter,
  state: object,
  flags: number,
): void {
  recorded.set(character, {
    state,
    x: character.x,
    y: character.y,
    version: versions.get(state) ?? 0,
    flags,
  });
}
