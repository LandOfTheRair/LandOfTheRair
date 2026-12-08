import { compare, deepClone, generate, observe } from 'fast-json-patch';
import { describe, expect, it } from 'vitest';
import { pickPathsCompile } from './pickpaths';
import {
  stateScopePick,
  stateScopeRun,
  stateWatcherCreate,
  stateWatcherDiff,
} from './statediff';
import { playerPatchModify, playerPatchShouldSend } from './transmission.patch';

function seededRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

type Rand = () => number;
type Entry = Record<string, any>;

const pick = <T>(rand: Rand, list: T[]): T =>
  list[Math.floor(rand() * list.length)] as T;

function makeShared(rand: Rand) {
  return {
    hp: { current: Math.floor(rand() * 100), maximum: 100 },
    effects: { buff: [{ name: 'a', ticks: 3 }], _hash: { a: true } },
    items: { equipment: { rightHand: { name: 'sword', mods: { c: 1 } } } },
  };
}

function makeEntry(rand: Rand, uuid: string, shared: Entry): Entry {
  return {
    uuid,
    x: Math.floor(rand() * 10),
    dir: pick(rand, ['n', 's']),
    hp: shared.hp,
    effects: shared.effects,
    items: shared.items,
    ...(rand() < 0.2 ? { gone: undefined } : {}),
    ...(rand() < 0.3
      ? { totalStats: { stealth: Math.floor(rand() * 3) } }
      : {}),
  };
}

// mutates shared refs in place, the way live characters change between rebuilds
function mutateShared(rand: Rand, shared: Entry) {
  const roll = rand();
  const equipment = shared.items.equipment;
  if (roll < 0.25) shared.hp.current = Math.floor(rand() * 100);
  else if (roll < 0.4) shared.effects.buff.push({ name: 'b', ticks: 1 });
  else if (roll < 0.5) shared.effects.buff.pop();
  else if (roll < 0.6) shared.effects._hash = { b: rand() < 0.5 };
  else if (roll < 0.7) equipment.rightHand = { name: 'sword', mods: { c: 1 } };
  else if (roll < 0.73 && equipment.rightHand?.mods) {
    equipment.rightHand.mods.c += 1;
  } else if (roll < 0.75) delete equipment.rightHand;
  else if (roll < 0.8) equipment.rightHand = { name: 'axe' };
}

function makeCorpse(rand: Rand): Entry {
  const searchItems = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];
  return {
    expiresAt: Math.floor(rand() * 100),
    item: {
      name: 'corpse',
      mods: { tansFor: 'x', corpseLevel: 1, searchItems },
    },
  };
}

// live ground tiles by absolute x,y, shared by every viewer that can see them
function makeTiles(rand: Rand): Record<string, Entry> {
  const tiles: Record<string, Entry> = {};
  for (let i = 0; i < 6; i++) {
    tiles[`${i % 3},${Math.floor(i / 3)}`] =
      rand() < 0.5
        ? { Corpse: [makeCorpse(rand)] }
        : { Box: [{ item: { name: 'box', mods: { c: 1 } } }] };
  }
  return tiles;
}

// changes a live tile in place, the way the ground manager does
function mutateTile(rand: Rand, tile: Entry) {
  const roll = rand();
  const list: Entry[] = tile.Corpse ?? tile.Box;
  if (roll < 0.25) list.push(makeCorpse(rand));
  else if (roll < 0.4) list.pop();
  else if (roll < 0.6 && list[0]) list[0].expiresAt = Math.floor(rand() * 100);
  else if (roll < 0.8 && tile.Corpse?.[0]) {
    tile.Corpse[0].item.mods.searchItems.pop();
  } else tile.Coin = [{ item: { name: 'gold', mods: { value: 1 } } }];
}

// rebuilds ground the way getGroundAround does: new column maps over the live tiles
function rebuildGround(rand: Rand, tiles: Record<string, Entry>): Entry {
  const ground: Entry = {};
  Object.keys(tiles).forEach((key) => {
    if (rand() < 0.3) return;
    const [x, y] = key.split(',') as [string, string];
    ground[x] ??= {};
    ground[x][y] = tiles[key];
  });
  return ground;
}

// rebuilds players/npcs the way mapstate does: new maps, some entries kept, added, removed or reordered
function rebuild(
  rand: Rand,
  state: Entry,
  shared: Record<string, Entry>,
  tiles: Record<string, Entry>,
) {
  ['players', 'npcs'].forEach((key) => {
    if (rand() < 0.5) return;

    const uuids = Object.keys(shared).filter(() => rand() < 0.7);
    if (rand() < 0.5) uuids.reverse();
    state[key] = Object.fromEntries(
      uuids.map((uuid) => [uuid, makeEntry(rand, uuid, shared[uuid]!)]),
    );
  });

  if (rand() < 0.4) state.ground = rebuildGround(rand, tiles);
  if (rand() < 0.2) state.openDoors = { 1: rand() < 0.5 };
}

// runs viewers over random rebuilds and in-place mutations, checking every diff against fast-json-patch
function checkAgainstGenerate(seed: number, viewers: number, scoped: boolean) {
  const rand = seededRandom(seed);
  for (let run = 0; run < 30; run++) {
    const shared: Record<string, Entry> = {};
    for (let i = 0; i < 6; i++) shared[`u${i}`] = makeShared(rand);
    const tiles = makeTiles(rand);

    // a fresh PlayerState has no keys until its first rebuild
    const states: Entry[] = Array.from({ length: viewers }, () => ({}));
    const observers = states.map((state) => observe(state));
    const watchers = states.map((state) => stateWatcherCreate(state));
    const lastGround: unknown[] = states.map(() => undefined);

    for (let step = 0; step < 50; step++) {
      // ground only changes in place on steps where it is rebuilt, the way mapstate keeps it
      const groundRebuilt = rand() < 0.5;
      states.forEach((state) => {
        if (step > 0 && rand() < 0.4) rebuild(rand, state, shared, tiles);
        if (groundRebuilt && state.ground) state.ground = { ...state.ground };
      });
      for (let m = 0; m < 3; m++) {
        mutateShared(rand, pick(rand, Object.values(shared)));
        if (groundRebuilt) mutateTile(rand, pick(rand, Object.values(tiles)));
      }

      const diffAll = () =>
        watchers.forEach((watcher, i) => {
          const kept = lastGround[i] === states[i]!.ground ? ['ground'] : [];
          lastGround[i] = states[i]!.ground;
          expect(stateWatcherDiff(watcher, kept)).toEqual(
            generate(observers[i]!),
          );
        });
      if (scoped) stateScopeRun(diffAll);
      else diffAll();
    }
  }
}

describe('stateWatcherDiff', () => {
  it('matches fast-json-patch generate on random state sequences', () => {
    checkAgainstGenerate(7, 1, false);
  });

  it('matches generate for several viewers sharing refs in one scope per tick', () => {
    checkAgainstGenerate(11, 3, true);
  });

  it('makes no ops for a kept key and keeps the mirror object', () => {
    const tile = { Box: [{ item: { name: 'box' } }] };
    const state: Entry = { ground: { 5: { 6: tile } } };
    const watcher = stateWatcherCreate(state);
    stateWatcherDiff(watcher);
    const mirrorGround = watcher.mirror.ground;

    tile.Box.pop();

    expect(stateWatcherDiff(watcher, ['ground'])).toEqual([]);
    expect(watcher.mirror.ground).toBe(mirrorGround);
  });

  it('still adds a kept key the mirror does not have', () => {
    const state: Entry = {};
    const watcher = stateWatcherCreate(state);
    state.ground = { 5: {} };

    expect(stateWatcherDiff(watcher, ['ground'])).toEqual([
      { op: 'add', path: '/ground', value: { 5: {} } },
    ]);
  });

  it('skips walking object fields that did not change', () => {
    const equipment = { rightHand: { name: 'sword' } };
    const state = { players: { a: { x: 1, items: { equipment } } } };
    const watcher = stateWatcherCreate(state);
    stateWatcherDiff(watcher);

    const mirrorItems = (watcher.mirror.players as any).a.items;
    state.players.a = { x: 2, items: { equipment } };

    expect(stateWatcherDiff(watcher)).toEqual([
      { op: 'replace', path: '/players/a/x', value: 2 },
    ]);
    expect((watcher.mirror.players as any).a.items).toBe(mirrorItems);
  });

  it('keeps the mirror equal to live through the real patch pipeline', () => {
    const corpse = makeCorpse(() => 0.5);
    const state: Entry = { ground: {} };
    const watcher = stateWatcherCreate(state);
    stateWatcherDiff(watcher);
    const live = () => JSON.parse(JSON.stringify(state));
    const send = () =>
      stateWatcherDiff(watcher)
        .filter((op) => playerPatchShouldSend(op))
        .map((op) => playerPatchModify(op));

    state.ground = { 5: { 6: { Corpse: [corpse] } } };
    const [added] = send();
    expect(added!.value[6].Corpse[0].item.mods.searchItems).toEqual([1]);
    expect(watcher.mirror).toEqual(live());

    expect(send()).toEqual([]);
    expect(watcher.mirror).toEqual(live());

    corpse.item.mods.searchItems.pop();
    const before = deepClone(watcher.mirror);
    expect(stateWatcherDiff(watcher)).toEqual(compare(before, live()));
    expect(watcher.mirror).toEqual(live());
  });

  it('re-sends a field the mirror lost instead of trusting the stored json', () => {
    const state = { players: { a: { hp: { v: 1 } } } };
    const watcher = stateWatcherCreate(state);
    stateWatcherDiff(watcher);
    delete (watcher.mirror.players as any).a.hp;

    expect(stateWatcherDiff(watcher)).toEqual([
      { op: 'add', path: '/players/a/hp', value: { v: 1 } },
    ]);
  });

  it('catches a change made between two scopes', () => {
    const hp = { v: 1 };
    const state = { players: { a: { hp } } };
    const watcher = stateWatcherCreate(state);
    stateScopeRun(() => stateWatcherDiff(watcher));

    hp.v = 2;
    let ops: unknown[] = [];
    stateScopeRun(() => {
      ops = stateWatcherDiff(watcher);
    });

    expect(ops).toEqual([{ op: 'replace', path: '/players/a/hp/v', value: 2 }]);
  });

  // values that don't survive a JSON round trip make generate repeat an op every tick; the new diff sends it once
  it.each([
    ['NaN', () => NaN],
    ['a Date', () => new Date(0)],
    ['undefined in an array', () => [1, undefined]],
  ])('does not repeat ops for %s', (_, makeValue) => {
    const state: Entry = { players: { a: { hp: { v: 1 } } } };
    const observer = observe(state);
    const watcher = stateWatcherCreate(state);
    generate(observer);
    stateWatcherDiff(watcher);

    state.players.a.hp.v = makeValue();
    expect(stateWatcherDiff(watcher)).toEqual(generate(observer));

    expect(generate(observer).length).toBeGreaterThan(0);
    expect(stateWatcherDiff(watcher)).toEqual([]);
  });
});

describe('stateScopePick', () => {
  const paths = pickPathsCompile(['x', 'items.equipment']);
  const character = { x: 1, items: { equipment: { rightHand: 'sword' } } };

  it('shares one pick per character inside a scope', () => {
    stateScopeRun(() => {
      const first = stateScopePick(character, paths);
      expect(stateScopePick(character, paths)).toBe(first);
    });
  });

  it('picks fresh outside a scope and in each new scope', () => {
    const outside = stateScopePick(character, paths);
    expect(stateScopePick(character, paths)).not.toBe(outside);

    let inFirst: object = {};
    stateScopeRun(() => {
      inFirst = stateScopePick(character, paths);
    });
    stateScopeRun(() => {
      expect(stateScopePick(character, paths)).not.toBe(inFirst);
    });
  });

  it('returns an empty pick for a missing character, like pickPaths', () => {
    stateScopeRun(() => {
      expect(stateScopePick(undefined, paths)).toEqual({});
    });
  });

  it('keeps the outer scope alive through a nested run', () => {
    stateScopeRun(() => {
      const first = stateScopePick(character, paths);
      stateScopeRun(() => undefined);
      expect(stateScopePick(character, paths)).toBe(first);
    });
  });

  it('ends the scope even when the run throws', () => {
    expect(() =>
      stateScopeRun(() => {
        throw new Error('boom');
      }),
    ).toThrow('boom');
    expect(stateScopePick(character, paths)).not.toBe(
      stateScopePick(character, paths),
    );
  });
});
