import type { IPlayer } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Visibility from '@lotr/visibility';
import { fovInputsRecord, fovInputsUnchanged } from '@lotr/visibility';

let states: Record<string, { ground?: object }>;

const groundAroundGet = vi.hoisted(() => vi.fn((..._: unknown[]) => ({})));

vi.mock('@lotr/visibility', async (importOriginal) => ({
  ...(await importOriginal<typeof Visibility>()),
  visibilityCanSeeThroughStealthOf: () => true,
}));
vi.mock('@lotr/world', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  worldPlayerStateGet: (p: IPlayer) => states[p.uuid],
}));
vi.mock('@lotr/ground', () => ({
  groundAroundGet,
}));

import { groundViewKey, MapState } from './mapstate';

function makeMapState(name = 'Map'): MapState {
  return new MapState({} as any, { name } as any);
}

function addPlayer(mapState: MapState, uuid: string, x = 10, y = 10): IPlayer {
  const player = { uuid, x, y, map: 'Map' } as IPlayer;
  states[uuid] = {};
  mapState.addPlayer(player);
  return player;
}

beforeEach(() => {
  states = {};
  groundAroundGet.mockClear();
});

describe('groundViewKey', () => {
  it('follows the character a player is taking over', () => {
    const player = { x: 1, y: 2 } as IPlayer;

    expect(groundViewKey('Map', player)).toBe('Map:1:2');
    player.takingOver = { x: 7, y: 8 } as any;
    expect(groundViewKey('Map', player)).toBe('Map:7:8');
  });
});

describe('MapState ground rebuilds', () => {
  it('keeps the ground object while the view does not move', () => {
    const mapState = makeMapState();
    const player = addPlayer(mapState, 'a');
    mapState.updateStateForPlayer(player);
    const ground = states.a!.ground;

    mapState.updateStateForPlayer(player);

    expect(states.a!.ground).toBe(ground);
    expect(groundAroundGet).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['a move', (p: IPlayer) => (p.x += 1)],
    ['a takeover', (p: IPlayer) => (p.takingOver = { x: 3, y: 3 } as any)],
  ])('rebuilds after %s', (_, change) => {
    const mapState = makeMapState();
    const player = addPlayer(mapState, 'a');
    mapState.updateStateForPlayer(player);
    const ground = states.a!.ground;

    change(player);
    mapState.updateStateForPlayer(player);

    expect(states.a!.ground).not.toBe(ground);
  });

  it('rebuilds every time while taking over, since the view can leave knowledge', () => {
    const mapState = makeMapState();
    const player = addPlayer(mapState, 'a');
    player.takingOver = { x: 30, y: 30 } as any;
    mapState.updateStateForPlayer(player);
    const ground = states.a!.ground;

    mapState.updateStateForPlayer(player);

    expect(states.a!.ground).not.toBe(ground);
  });

  it('rebuilds on a ground change in view, then keeps that object', () => {
    const mapState = makeMapState();
    const player = addPlayer(mapState, 'a');
    mapState.updateStateForPlayer(player);
    const ground = states.a!.ground;

    mapState.triggerGroundUpdateInRadius(12, 12);
    const changed = states.a!.ground;
    mapState.updateStateForPlayer(player);

    expect(changed).not.toBe(ground);
    expect(states.a!.ground).toBe(changed);
  });

  it('rebuilds for a new player state at the same spot', () => {
    const mapState = makeMapState();
    const player = addPlayer(mapState, 'a');
    mapState.updateStateForPlayer(player);

    states.a = {};
    mapState.updateStateForPlayer(player);

    expect(states.a.ground).toBeDefined();
  });

  it('rebuilds on another map at the same spot', () => {
    const player = addPlayer(makeMapState('Map'), 'a');
    makeMapState('Map').updateStateForPlayer(player);
    const ground = states.a!.ground;

    makeMapState('Other').updateStateForPlayer(player);

    expect(states.a!.ground).not.toBe(ground);
  });
});

describe('MapState.triggerGroundUpdateAt', () => {
  it('rebuilds each player who knows any point once', () => {
    const mapState = makeMapState();
    addPlayer(mapState, 'a', 10, 10);
    addPlayer(mapState, 'far', 100, 100);
    groundAroundGet.mockClear();

    mapState.triggerGroundUpdateAt([
      { x: 10, y: 10 },
      { x: 11, y: 11 },
    ]);

    expect(groundAroundGet).toHaveBeenCalledTimes(1);
    expect(groundAroundGet.mock.calls[0]).toEqual(['Map', 10, 10, 4]);
  });
});

describe('MapState nearby character effects', () => {
  const makeEffects = () => ({
    buff: [{ effectName: 'a' }],
    debuff: [],
    incoming: [{ effectName: 'b' }],
    outgoing: [],
    _hash: { a: { effectName: 'a' }, b: { effectName: 'b' } },
  });
  const entryOf = (viewer: string, group: string, uuid: string) =>
    (states[viewer] as any)[group][uuid];

  it('sends only _hash of a nearby player, by reference', () => {
    const mapState = makeMapState();
    const viewer = addPlayer(mapState, 'a');
    const other = addPlayer(mapState, 'b', 11, 11);
    other.effects = makeEffects() as any;

    mapState.updateStateForPlayer(viewer);

    const entry = entryOf('a', 'players', 'b');
    expect(entry.effects).toEqual({ _hash: other.effects._hash });
    expect(entry.effects._hash).toBe(other.effects._hash);
  });

  it('sends only _hash of a nearby npc, by reference', () => {
    const mapState = makeMapState();
    const viewer = addPlayer(mapState, 'a');
    const npc = { uuid: 'n', x: 11, y: 11, effects: makeEffects() } as any;
    mapState.addNPC(npc, {} as any);

    mapState.updateStateForPlayer(viewer);

    const entry = entryOf('a', 'npcs', 'n');
    expect(entry.effects).toEqual({ _hash: npc.effects._hash });
    expect(entry.effects._hash).toBe(npc.effects._hash);
  });

  it('leaves out effects for a character without _hash', () => {
    const mapState = makeMapState();
    const viewer = addPlayer(mapState, 'a');
    const npc = { uuid: 'n', x: 11, y: 11, effects: { buff: [] } } as any;
    mapState.addNPC(npc, {} as any);

    mapState.updateStateForPlayer(viewer);

    expect(entryOf('a', 'npcs', 'n')).not.toHaveProperty('effects');
  });
});

describe('MapState FOV sources', () => {
  const char = { x: 3, y: 3 } as any;

  it('reports a change on triggerAndSendUpdateWithFOV', () => {
    const mapState = makeMapState();
    fovInputsRecord(char, mapState, 0);

    mapState.triggerAndSendUpdateWithFOV(3, 3);

    expect(fovInputsUnchanged(char, mapState, 0)).toBe(false);
  });

  it('reports a change on setDoorState', () => {
    const door = { x: 64, y: 128 };
    const mapState = new MapState(
      {} as any,
      { findDoorById: () => door } as any,
    );
    fovInputsRecord(char, mapState, 0);

    mapState.setDoorState(1, true);

    expect(door).toMatchObject({ density: false, opacity: false });
    expect(fovInputsUnchanged(char, mapState, 0)).toBe(false);
  });
});

describe('MapState player knowledge', () => {
  it('reports knowledge only where a player is still around', () => {
    const mapState = makeMapState();
    const state = mapState as any;
    state.playerKnowledgePositions = { 5: { 5: { a: true }, 6: {} } };

    expect(mapState.isThereAnyKnowledgeForXY(5, 5)).toBe(true);
    expect(mapState.isThereAnyKnowledgeForXY(5, 6)).toBe(false);
    expect(mapState.isThereAnyKnowledgeForXY(5, 7)).toBe(false);
    expect(mapState.isThereAnyKnowledgeForXY(9, 9)).toBe(false);
  });

  const tilesOf = (mapState: MapState, uuid: string) => {
    const tiles: string[] = [];
    for (let x = 0; x < 80; x++) {
      for (let y = 0; y < 80; y++) {
        if (mapState.getPlayerKnowledgeForXY(x, y)?.[uuid]) {
          tiles.push(`${x},${y}`);
        }
      }
    }
    return tiles;
  };

  const squareAt = (cx: number, cy: number) => {
    const tiles: string[] = [];
    for (let x = cx - 8; x <= cx + 8; x++) {
      for (let y = cy - 8; y <= cy + 8; y++) tiles.push(`${x},${y}`);
    }
    return tiles.sort();
  };

  const addWalker = (
    mapState: MapState,
    uuid: string,
    x: number,
    y: number,
  ) => {
    const player = addPlayer(mapState, uuid, x, y);
    player.username = uuid;
    return player;
  };

  const moveTo = (
    mapState: MapState,
    player: IPlayer,
    x: number,
    y: number,
  ) => {
    const old = { oldX: player.x, oldY: player.y };
    player.x = x;
    player.y = y;
    mapState.moveNPCOrPlayer(player, old);
  };

  it.each([
    ['a step', 21, 20],
    ['a diagonal step', 21, 21],
    ['a teleport', 45, 40],
  ])('covers the square around the new tile after %s', (_, x, y) => {
    const mapState = makeMapState();
    const player = addWalker(mapState, 'a', 20, 20);

    moveTo(mapState, player, x, y);

    expect(tilesOf(mapState, 'a').sort()).toEqual(squareAt(x, y));
  });

  it('leaves an overlapping player alone', () => {
    const mapState = makeMapState();
    const mover = addWalker(mapState, 'a', 20, 20);
    addWalker(mapState, 'b', 25, 25);

    moveTo(mapState, mover, 21, 20);

    expect(tilesOf(mapState, 'b').sort()).toEqual(squareAt(25, 25));
  });

  it('follows a teleport that happens mid-walk', () => {
    const mapState = makeMapState();
    const player = addWalker(mapState, 'a', 20, 20);

    // the walk steps onto a teleport, which moves the player before the walk reports its own move
    player.x = 21;
    moveTo(mapState, player, 50, 50);
    mapState.moveNPCOrPlayer(player, { oldX: 20, oldY: 20 });

    expect(tilesOf(mapState, 'a').sort()).toEqual(squareAt(50, 50));
  });

  it.each([
    ['after moves', (p: IPlayer) => p],
    [
      'when x/y moved without a move',
      (p: IPlayer) => Object.assign(p, { x: 22 }),
    ],
  ])('removes every tile %s', (_, change) => {
    const mapState = makeMapState();
    const player = addWalker(mapState, 'a', 20, 20);
    moveTo(mapState, player, 21, 21);

    mapState.removePlayer(change(player));

    expect(tilesOf(mapState, 'a')).toEqual([]);
  });
});
