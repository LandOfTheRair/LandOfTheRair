import { describe, expect, it } from 'vitest';
import { rawJSONStringify } from './rawjson';

describe('rawJSONStringify', () => {
  it('matches JSON.stringify when nothing is raw', () => {
    const data = { action: 'a "b"', n: 1, gone: undefined, none: null };
    expect(rawJSONStringify(data)).toBe(JSON.stringify(data));
    expect(rawJSONStringify({})).toBe('{}');
  });

  it('puts raw fields in after the others, as if they were never text', () => {
    const map = { tiles: [1, 2], name: 'A "b"' };
    expect(
      rawJSONStringify({
        action: 'set',
        rawJSON: { map: JSON.stringify(map) },
      }),
    ).toBe(JSON.stringify({ action: 'set', map }));
  });

  it('handles a message with only raw fields', () => {
    expect(rawJSONStringify({ rawJSON: { a: '1', b: '[2]' } })).toBe(
      '{"a":1,"b":[2]}',
    );
  });
});
