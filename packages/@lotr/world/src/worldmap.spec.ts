import { describe, expect, it } from 'vitest';
import { worldMapIsDungeon } from './worldmap';

describe('worldMapIsDungeon', () => {
  it('matches maps with -Dungeon in the name', () => {
    expect(worldMapIsDungeon('Rylt-Dungeon')).toBe(true);
    expect(worldMapIsDungeon('Rylt-Dungeon2')).toBe(true);
    expect(worldMapIsDungeon('Rylt')).toBe(false);
    expect(worldMapIsDungeon('Dungeon')).toBe(false);
  });
});
