import type { IPlayer } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { groundViewKey, MapState } from './mapstate';

let states: Record<string, { ground?: object }>;
let getGroundAround: ReturnType<typeof vi.fn>;

function makeMapState(name = 'Map'): MapState {
  const game = {
    playerManager: { getPlayerState: (p: IPlayer) => states[p.uuid] },
    groundManager: { getGroundAround },
    visibilityHelper: { canSeeThroughStealthOf: () => true },
  };
  return new MapState(game as any, { name } as any);
}

function addPlayer(mapState: MapState, uuid: string, x = 10, y = 10): IPlayer {
  const player = { uuid, x, y, map: 'Map' } as IPlayer;
  states[uuid] = {};
  mapState.addPlayer(player);
  return player;
}

beforeEach(() => {
  states = {};
  getGroundAround = vi.fn(() => ({}));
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
    expect(getGroundAround).toHaveBeenCalledTimes(1);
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
    getGroundAround.mockClear();

    mapState.triggerGroundUpdateAt([
      { x: 10, y: 10 },
      { x: 11, y: 11 },
    ]);

    expect(getGroundAround).toHaveBeenCalledTimes(1);
    expect(getGroundAround.mock.calls[0]).toEqual(['Map', 10, 10, 4]);
  });
});
