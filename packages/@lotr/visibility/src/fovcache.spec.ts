import type { ICharacter } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import {
  fovInputsRecord,
  fovInputsUnchanged,
  fovSourcesChanged,
} from './fovcache';

const makeChar = () => ({ x: 5, y: 6 }) as ICharacter;

describe('fovcache', () => {
  it('is unchanged only after a record', () => {
    const char = makeChar();
    const state = {};

    expect(fovInputsUnchanged(char, state, 0)).toBe(false);
    expect(fovInputsUnchanged(char, state, 0)).toBe(false);

    fovInputsRecord(char, state, 0);
    expect(fovInputsUnchanged(char, state, 0)).toBe(true);
  });

  it('changes with position, flags or state', () => {
    const char = makeChar();
    const state = {};
    fovInputsRecord(char, state, 2);

    expect(fovInputsUnchanged(char, state, 3)).toBe(false);
    expect(fovInputsUnchanged(char, {}, 2)).toBe(false);

    char.x = 7;
    expect(fovInputsUnchanged(char, state, 2)).toBe(false);
    char.x = 5;
    char.y = 9;
    expect(fovInputsUnchanged(char, state, 2)).toBe(false);
  });

  it('changes when its own state reports changed sources', () => {
    const char = makeChar();
    const state = {};
    fovInputsRecord(char, state, 0);

    fovSourcesChanged({});
    expect(fovInputsUnchanged(char, state, 0)).toBe(true);

    fovSourcesChanged(state);
    expect(fovInputsUnchanged(char, state, 0)).toBe(false);
  });
});
