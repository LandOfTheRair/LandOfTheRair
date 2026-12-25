import { describe, expect, it } from 'vitest';
import { spellNameFromCommand } from './spellcommand';

describe('spellNameFromCommand', () => {
  it('reads the spell from a pending command', () => {
    expect(spellNameFromCommand('#cast firemist')).toBe('firemist');
    expect(spellNameFromCommand('#FireMist')).toBe('firemist');
    expect(spellNameFromCommand(' #cast light ')).toBe('light');
  });

  it('ignores commands that already have args', () => {
    expect(spellNameFromCommand('#cast firemist w')).toBe(undefined);
    expect(spellNameFromCommand('#cast firemist 1 0')).toBe(undefined);
  });

  it('ignores text without the command marker', () => {
    expect(spellNameFromCommand('light')).toBe(undefined);
    expect(spellNameFromCommand('cast light')).toBe(undefined);
    expect(spellNameFromCommand('')).toBe(undefined);
  });
});
