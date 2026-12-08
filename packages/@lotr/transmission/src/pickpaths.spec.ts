import { pick } from 'lodash';
import { describe, expect, it } from 'vitest';
import { pickPaths, pickPathsCompile } from './pickpaths';

const KEYS = [
  'uuid',
  'hp',
  'items.equipment',
  'items.equipment.leftHand',
  'items.equipment.rightHand',
  'effects',
  'totalStats.stealth',
  'totalStats.perception',
];

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

// random shapes that hit missing, null, undefined, primitive, function and array values along each path
function randomObject(
  rand: () => number,
  depth: number,
): Record<string, unknown> {
  const oddValues = [undefined, null, 7, 'text', () => 1, [1, 2]];
  const obj: Record<string, unknown> = {};
  const names = [
    'uuid',
    'hp',
    'items',
    'equipment',
    'leftHand',
    'rightHand',
    'effects',
    'totalStats',
    'stealth',
    'perception',
  ];
  names.forEach((name) => {
    if (rand() >= 0.6) return;

    const roll = rand();
    if (roll < 0.45) {
      obj[name] = oddValues[Math.floor(roll / 0.075)];
    } else {
      obj[name] = depth === 0 ? { leaf: true } : randomObject(rand, depth - 1);
    }
  });
  return obj;
}

// same keys in the same order, and leaves are the same references
function expectSameShape(actual: unknown, expected: unknown) {
  if (typeof expected !== 'object' || expected === null) {
    expect(actual).toBe(expected);
    return;
  }

  expect(Object.keys(actual as object)).toEqual(Object.keys(expected));
  Object.keys(expected).forEach((key) =>
    expectSameShape((actual as any)[key], (expected as any)[key]),
  );
}

describe('pickPaths', () => {
  const paths = pickPathsCompile(KEYS);

  it('matches lodash pick on random shapes', () => {
    const rand = seededRandom(42);
    for (let i = 0; i < 500; i++) {
      const obj = randomObject(rand, 3);
      expectSameShape(pickPaths(obj, paths), pick(obj, KEYS));
    }
  });

  it('keeps leaf references instead of copying them', () => {
    const equipment = { rightHand: { name: 'sword' } };
    const effects = { buff: [] };
    const result = pickPaths({ items: { equipment }, effects }, paths) as any;

    expect(result.items.equipment).toBe(equipment);
    expect(result.effects).toBe(effects);
  });

  it('keeps keys that are present but undefined', () => {
    const result = pickPaths({ uuid: undefined }, paths);

    expect('uuid' in result).toBe(true);
    expect(pickPaths(undefined, paths)).toEqual(pick(undefined, KEYS));
  });

  it('nests into a picked function the same way lodash does', () => {
    const equipment = Object.assign(() => 1, { leftHand: 5 });
    const obj = { items: { equipment } };

    expectSameShape(pickPaths(obj, paths), pick(obj, KEYS));
  });
});
