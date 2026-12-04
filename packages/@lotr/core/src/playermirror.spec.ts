import type { IPlayer } from '@lotr/interfaces';
import type { Operation } from 'fast-json-patch';
import { generate, observe } from 'fast-json-patch';
import { describe, expect, it } from 'vitest';
import type { PlayerMirror } from './playermirror';
import { playerMirrorCreate, playerMirrorDiff } from './playermirror';
import { patchShouldSend } from './transmission.patch';

// shaped like a mongo ObjectId: an own field, and json that differs from its keys
class FakeId {
  constructor(public id: string) {}
  toJSON() {
    return this.id;
  }
}

type Player = Record<string, any>;

function makePlayer(): Player {
  return {
    _id: new FakeId('p1'),
    _items: new FakeId('i1'),
    createdAt: new Date(1000),
    name: 'Bot',
    hp: { current: 50, maximum: 100 },
    joinedAt: new Date(2000),
    items: {
      _id: new FakeId('i1'),
      createdAt: new Date(3000),
      equipment: { rightHand: { name: 'sword', mods: { condition: 5 } } },
      sack: { items: [{ name: 'a' }, { name: 'b' }] },
    },
    effects: { _hash: { Sated: true }, buff: [] },
  };
}

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const MUTATIONS: Array<(p: Player, n: number) => void> = [
  (p, n) => (p.hp.current = n),
  (p, n) => {
    if (p.items.equipment.rightHand) {
      p.items.equipment.rightHand.mods.condition = n;
    }
  },
  (p, n) => p.items.sack.items.push({ name: `x${n}` }),
  (p) => p.items.sack.items.shift(),
  (p, n) => (p.effects._hash[`e${n}`] = true),
  (p, n) => (p.effects.buff = [{ name: `b${n}` }]),
  (p) => delete p.items.equipment.rightHand,
  (p, n) => (p.items.equipment.rightHand = { name: `s${n}`, mods: {} }),
  (p, n) => (p.name = `Bot${n}`),
  (p, n) => p.joinedAt.setTime(n),
  (p, n) => (p._id = new FakeId(`p${n}`)),
  (p) => delete p._items,
  (p) => (p.items = { ...p.items }),
  (p, n) => (p.items = { ...p.items, _id: new FakeId(`i${n}`) }),
];

const sent = (ops: Operation[]) => ops.filter((op) => patchShouldSend(op));

// the old diff re-patches every shared leaf on every call
const unshared = (ops: Operation[], mirror: PlayerMirror) =>
  ops.filter(
    (op) =>
      !mirror.shared.some((leaf) => op.path === `/${leaf.path.join('/')}`),
  );

const watchBoth = (player: Player) => ({
  observer: observe(player),
  mirror: playerMirrorCreate(player as IPlayer),
});

describe('playerMirrorDiff', () => {
  it('keeps re-patching a date whose patch is sent, as the old diff does', () => {
    const { observer, mirror } = watchBoth(makePlayer());

    const ops = [
      { op: 'replace', path: '/joinedAt', value: new Date(2000).toJSON() },
    ];
    expect(unshared(generate(observer), mirror)).toEqual(ops);
    expect(playerMirrorDiff(mirror)).toEqual(ops);
  });

  it('finds no changes on an unchanged player with ids and dates', () => {
    const player = makePlayer();
    delete player.joinedAt;
    const { observer, mirror } = watchBoth(player);

    expect(generate(observer).length).toBeGreaterThan(0);
    expect(playerMirrorDiff(mirror)).toEqual([]);
    expect(playerMirrorDiff(mirror)).toEqual([]);
  });

  it('only shares leaves whose patches are dropped', () => {
    const { mirror } = watchBoth(makePlayer());

    expect(mirror.shared.map((leaf) => leaf.path.join('/')).sort()).toEqual([
      '_id',
      '_items',
      'createdAt',
      'items/_id',
      'items/createdAt',
    ]);
  });

  it.each([7, 8, 9])(
    'matches observe and generate over random mutations (seed %i)',
    (seed) => {
      const rand = seededRandom(seed);
      const player = makePlayer();
      const { observer, mirror } = watchBoth(player);
      const ids = [player._id, player._items, player.items._id];

      for (let step = 0; step < 500; step++) {
        const mutate = MUTATIONS[Math.floor(rand() * MUTATIONS.length)]!;
        mutate(player, step);

        const before = generate(observer);
        const after = playerMirrorDiff(mirror);
        expect(after).toEqual(unshared(before, mirror));
        expect(sent(after)).toEqual(sent(before));
      }

      expect(mirror.shared.length).toBeLessThan(5);
      ids.forEach((id) => expect(Object.keys(id)).toEqual(['id']));
    },
  );

  it.each([
    ['null', null],
    ['a hex string', 'p2'],
    ['a plain object', { id: 'p3' }],
    ['a new id', new FakeId('p4')],
  ])('falls back to the old diff when an id is replaced with %s', (_, next) => {
    const player = makePlayer();
    const oldId = player._id;
    const { observer, mirror } = watchBoth(player);
    generate(observer);

    player._id = next;
    expect(playerMirrorDiff(mirror)).toEqual(
      unshared(generate(observer), mirror),
    );
    player.hp.current = 1;
    expect(playerMirrorDiff(mirror)).toEqual(
      unshared(generate(observer), mirror),
    );

    expect(mirror.shared).toHaveLength(4);
    expect(oldId).toEqual(new FakeId('p1'));
    expect(Object.keys(oldId)).toEqual(['id']);
  });

  it('falls back when an id is removed or its parent is replaced', () => {
    const player = makePlayer();
    const oldItemsId = player.items._id;
    const { observer, mirror } = watchBoth(player);
    generate(observer);

    delete player._items;
    player.items = { ...player.items, _id: new FakeId('i2') };
    expect(playerMirrorDiff(mirror)).toEqual(
      unshared(generate(observer), mirror),
    );
    player.items = { equipment: {} };
    expect(playerMirrorDiff(mirror)).toEqual(
      unshared(generate(observer), mirror),
    );

    expect(mirror.shared).toHaveLength(2);
    expect(Object.keys(oldItemsId)).toEqual(['id']);
  });
});
