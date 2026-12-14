import { describe, expect, it } from 'vitest';
import { argsMergeObjectGet } from './userinput';

describe('argsMergeObjectGet', () => {
  it('parses numbers, booleans and words', () => {
    expect(argsMergeObjectGet('a=1 b=-2.5 c=true d=false e=word f=0')).toEqual({
      a: 1,
      b: -2.5,
      c: true,
      d: false,
      e: 'word',
      f: 0,
    });
  });

  it('sets nested paths and lets later keys win', () => {
    expect(argsMergeObjectGet('stats.str=5 stats.dex=2 stats.str=7')).toEqual({
      stats: { str: 7, dex: 2 },
    });
  });

  it('strips double quotes and keeps spaces inside quotes', () => {
    expect(argsMergeObjectGet('name="Big Rat" desc=\'a b\'')).toEqual({
      name: 'Big Rat',
      desc: "'a b'",
    });
  });

  it('skips keys without values and splits only on the first equals', () => {
    expect(argsMergeObjectGet('a= b c=x=y   d=4')).toEqual({ c: 'x', d: 4 });
    expect(argsMergeObjectGet('')).toEqual({});
  });
});
