import type { IMapScript } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import { worldMapScriptAdd, worldMapScriptGet } from './mapscripts';

describe('map scripts', () => {
  it('finds scripts by name', () => {
    const script = { name: 'Mine' } as IMapScript;
    expect(worldMapScriptGet('Mine')).toBeUndefined();
    worldMapScriptAdd(script);
    expect(worldMapScriptGet('Mine')).toBe(script);
    expect(worldMapScriptGet('Other')).toBeUndefined();
  });
});
