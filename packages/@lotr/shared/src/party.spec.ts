import { describe, expect, it } from 'vitest';
import { cleanPartyName } from './party';

describe('cleanPartyName', () => {
  it('trims padding', () => {
    expect(cleanPartyName('  Fellows  ')).toBe('Fellows');
  });

  it('cuts names to 15 characters', () => {
    expect(cleanPartyName('TheVeryLongPartyName')).toBe('TheVeryLongPart');
  });
});
