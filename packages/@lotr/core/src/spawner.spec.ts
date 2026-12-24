import type { INPC } from '@lotr/interfaces';
import { sortBy } from 'lodash';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Spawner, spawnerIsEliteDue } from './spawner';

type SpawnerOpts = ConstructorParameters<typeof Spawner>[3];

interface World {
  seen: Set<string>;
  players: number;
  tickEffects: ReturnType<typeof vi.fn>;
  aiTick: ReturnType<typeof vi.fn>;
  mapState: { owedSpawnsThisTick: number } & Record<string, unknown>;
  characters: Record<string, { agro: Record<string, number> }>;
}

let world: World;
let npcCount = 0;

vi.mock('@lotr/effects-engine', () => ({
  effectsTick: (npc: INPC) => world.tickEffects(npc),
}));
vi.mock('@lotr/world', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  worldEventStatGet: () => 0,
  worldEventIsActive: () => true,
}));

function makeNPC(x = 0, y = 0, agro: Record<string, number> = {}): INPC {
  return {
    uuid: `npc${npcCount++}`,
    x,
    y,
    agro,
    hp: { current: 10 },
    effects: { debuff: [] },
  } as any;
}

function makeSpawner(opts: SpawnerOpts = {}): Spawner {
  const game = {};
  const mapRef = { canSpawnCreatures: true, disableCreatureRespawn: false };

  const spawner = new Spawner(
    game as any,
    mapRef as any,
    world.mapState as any,
    {
      x: 50,
      y: 50,
      respawnRate: 2,
      maxCreatures: 5,
      ...opts,
    },
  );

  vi.spyOn(spawner as any, 'createNPC').mockImplementation(() => {
    const npc = makeNPC();
    (spawner as any).npcs.push(npc);
    return npc;
  });

  return spawner;
}

const internals = (spawner: Spawner) => spawner as any;

// a spawner that has reached maxCreatures once, as every spawner does after startup
function makeFilledSpawner(opts: SpawnerOpts = {}): Spawner {
  const spawner = makeSpawner(opts);
  internals(spawner).hasFilled = true;
  return spawner;
}
const npcsOf = (spawner: Spawner): INPC[] => internals(spawner).npcs;

function addNPC(spawner: Spawner, npc: INPC): void {
  internals(spawner).npcs.push(npc);
  internals(spawner).npcAI[npc.uuid] = {
    tick: world.aiTick,
    mechanicTick: () => {},
  };
}

// a map steadyTick resets the owed spawn budget before its spawners tick
function tickMap(spawners: Spawner[], times = 1): void {
  for (let i = 0; i < times; i++) {
    world.mapState.owedSpawnsThisTick = 0;
    spawners.forEach((s) => s.steadyTick());
  }
}

beforeEach(() => {
  world = {
    seen: new Set(),
    players: 0,
    tickEffects: vi.fn(),
    aiTick: vi.fn(),
    characters: {},
    mapState: {
      owedSpawnsThisTick: 0,
      isThereAnyKnowledgeForXY: (x: number, y: number) =>
        world.seen.has(`${x},${y}`),
      getAllPlayersInRange: () => Array(world.players).fill({}),
      getCharacterByUUID: (uuid: string) => world.characters[uuid],
    },
  };
});

describe('Spawner effect sleep', () => {
  it('skips effects only for unseen npcs with no agro', () => {
    const spawner = makeSpawner({ maxCreatures: 0 });
    const unseen = makeNPC(1, 1);
    const seen = makeNPC(2, 2);
    const hunted = makeNPC(3, 3, { player: 5 });
    world.seen.add('2,2');
    [unseen, seen, hunted].forEach((npc) => addNPC(spawner, npc));

    spawner.steadyTick();

    expect(world.tickEffects.mock.calls.map(([npc]) => npc)).toEqual([
      seen,
      hunted,
    ]);
  });

  it('drops the agro of an npc nobody has seen for a minute', () => {
    const spawner = makeSpawner({ maxCreatures: 0 });
    const hunted = makeNPC(3, 3, { player: 5 });
    world.characters.player = { agro: { [hunted.uuid]: 5, other: 1 } };
    addNPC(spawner, hunted);

    for (let i = 0; i < 60; i++) spawner.steadyTick();
    expect(world.tickEffects).toHaveBeenCalledTimes(60);
    expect(hunted.agro).toEqual({ player: 5 });

    spawner.steadyTick();
    spawner.steadyTick();
    expect(world.tickEffects).toHaveBeenCalledTimes(60);
    expect(hunted.agro).toEqual({});
    expect(world.characters.player.agro).toEqual({ other: 1 });
  });

  it('keeps agro while a timed debuff is still running', () => {
    const spawner = makeSpawner({ maxCreatures: 0 });
    const hunted = makeNPC(3, 3, { player: 5 });
    hunted.effects.debuff = [{ endsAt: 5 }] as any;
    addNPC(spawner, hunted);

    for (let i = 0; i < 70; i++) spawner.steadyTick();
    expect(hunted.agro).toEqual({ player: 5 });
    expect(world.tickEffects).toHaveBeenCalledTimes(70);
  });

  it('starts the count again once the npc is seen', () => {
    const spawner = makeSpawner({ maxCreatures: 0 });
    const hunted = makeNPC(3, 3, { player: 5 });
    addNPC(spawner, hunted);

    for (let i = 0; i < 40; i++) spawner.steadyTick();
    world.seen.add('3,3');
    spawner.steadyTick();
    world.seen.delete('3,3');
    for (let i = 0; i < 40; i++) spawner.steadyTick();

    expect(hunted.agro).toEqual({ player: 5 });
  });

  it('ticks every npc of a spawner that ignores knowledge', () => {
    const spawner = makeSpawner({ maxCreatures: 0, respectKnowledge: false });
    addNPC(spawner, makeNPC(1, 1));
    addNPC(spawner, makeNPC(2, 2));

    spawner.steadyTick();

    expect(world.tickEffects).toHaveBeenCalledTimes(2);
  });

  it('ticks effects of a sleeping npc before its ai once it is seen', () => {
    const spawner = makeSpawner({ maxCreatures: 0 });
    const npc = makeNPC(1, 1);
    addNPC(spawner, npc);
    spawner.steadyTick();
    expect(world.tickEffects).not.toHaveBeenCalled();

    world.seen.add('1,1');
    world.aiTick.mockImplementation(() =>
      expect(world.tickEffects).toHaveBeenCalledTimes(1),
    );
    spawner.npcTick();
    spawner.npcTick();

    expect(world.aiTick).toHaveBeenCalledTimes(2);
    expect(world.tickEffects).toHaveBeenCalledTimes(1);
  });

  it('puts a new npc to sleep after the rest are already asleep', () => {
    const spawner = makeSpawner({ maxCreatures: 0 });
    const [first, second] = [makeNPC(1, 1), makeNPC(2, 2)];
    addNPC(spawner, first);
    tickMap([spawner], 2);

    addNPC(spawner, second);
    tickMap([spawner]);

    expect([...internals(spawner).sleepingNPCs]).toEqual([
      first.uuid,
      second.uuid,
    ]);
  });

  it('forgets a sleeping npc when it is removed', () => {
    const spawner = makeSpawner({ maxCreatures: 0 });
    const npc = makeNPC(1, 1);
    addNPC(spawner, npc);
    spawner.steadyTick();

    world.mapState.removeNPC = () => {};
    internals(spawner).removeNPC(npc);

    expect(internals(spawner).sleepingNPCs.size).toBe(0);
  });
});

describe('Spawner deferred respawn', () => {
  it('fills to max on time with nobody near, then defers', () => {
    const spawner = makeSpawner({ respawnRate: 2, maxCreatures: 2 });

    tickMap([spawner], 6);
    expect(npcsOf(spawner)).toHaveLength(2);
    npcsOf(spawner).pop();
    tickMap([spawner], 3);

    expect(npcsOf(spawner)).toHaveLength(1);
    expect(internals(spawner).deferredSpawns).toBe(1);
  });

  it('owes spawns at the normal pace while nobody is near, up to the cap', () => {
    const spawner = makeFilledSpawner({ respawnRate: 2, maxCreatures: 3 });

    tickMap([spawner], 3);
    expect(internals(spawner).deferredSpawns).toBe(1);
    tickMap([spawner], 3);
    expect(internals(spawner).deferredSpawns).toBe(2);
    tickMap([spawner], 30);

    expect(internals(spawner).deferredSpawns).toBe(3);
    expect(npcsOf(spawner)).toHaveLength(0);
  });

  it('pays one owed spawn per tick once a player is near', () => {
    const spawner = makeFilledSpawner({ respawnRate: 2, maxCreatures: 3 });
    tickMap([spawner], 30);

    world.players = 1;
    tickMap([spawner]);
    expect(npcsOf(spawner)).toHaveLength(1);
    tickMap([spawner], 2);

    expect(npcsOf(spawner)).toHaveLength(3);
    expect(internals(spawner).deferredSpawns).toBe(0);
  });

  it('pays at most three owed spawns per map tick', () => {
    const spawners = [1, 2, 3, 4, 5].map(() => makeFilledSpawner());
    tickMap(spawners, 30);

    world.players = 1;
    tickMap(spawners);

    expect(spawners.map((s) => npcsOf(s).length)).toEqual([1, 1, 1, 0, 0]);
  });

  it('spawns on time with a player near and nothing owed', () => {
    const spawner = makeFilledSpawner({ respawnRate: 2 });
    world.players = 1;

    tickMap([spawner], 3);

    expect(npcsOf(spawner)).toHaveLength(1);
    expect(internals(spawner).deferredSpawns).toBe(0);
  });

  it('drops owed spawns once the spawner is full', () => {
    const spawner = makeFilledSpawner({ respawnRate: 2, maxCreatures: 2 });
    tickMap([spawner], 30);
    addNPC(spawner, makeNPC());
    addNPC(spawner, makeNPC());

    world.players = 1;
    tickMap([spawner]);

    expect(npcsOf(spawner)).toHaveLength(2);
    expect(internals(spawner).deferredSpawns).toBe(0);
  });

  it.each([
    ['alwaysSpawn', { alwaysSpawn: true }],
    ['shouldSerialize', { shouldSerialize: true }],
    ['requireDeadToRespawn', { requireDeadToRespawn: true }],
    ['paths', { paths: ['a'] }],
    ['removeWhenNoNPCs', { removeWhenNoNPCs: true }],
    ['npcCreateCallback', { npcCreateCallback: () => {} }],
    ['respectKnowledge false', { respectKnowledge: false }],
    ['requireEvent', { requireEvent: 'Event' }],
  ])('spawns on time with nobody near when it has %s', (_, opts) => {
    const spawner = makeFilledSpawner({
      respawnRate: 2,
      ...(opts as SpawnerOpts),
    });

    tickMap([spawner], 3);

    expect(npcsOf(spawner)).toHaveLength(1);
    expect(internals(spawner).deferredSpawns).toBe(0);
  });
});

describe('spawnerIsEliteDue', () => {
  it('is due at the cap whatever the roll', () => {
    expect(spawnerIsEliteDue(50, 50, 73)).toBe(true);
    expect(spawnerIsEliteDue(51, 50, 100)).toBe(true);
  });

  it('is due on a roll of 1 before the cap', () => {
    expect(spawnerIsEliteDue(1, 50, 1)).toBe(true);
  });

  it('is not due before the cap on any other roll', () => {
    expect(spawnerIsEliteDue(49, 50, 2)).toBe(false);
    expect(spawnerIsEliteDue(1, 50, 100)).toBe(false);
  });
});

describe('Spawner respawn timer desync', () => {
  const spawnTicks = (spawner: Spawner, ticks: number): number[] => {
    const at: number[] = [];
    for (let tick = 1; tick <= ticks; tick++) {
      const before = npcsOf(spawner).length;
      tickMap([spawner]);
      if (npcsOf(spawner).length > before) at.push(tick);
    }
    return at;
  };

  it('starts somewhere in the respawn timer and leaves the elite tick alone', () => {
    const spawner = makeSpawner({ respawnRate: 10 });
    spawner.desyncRespawnTimer();

    expect(internals(spawner).currentTick).toBeGreaterThanOrEqual(0);
    expect(internals(spawner).currentTick).toBeLessThanOrEqual(10);
    expect(internals(spawner).currentEliteTick).toBe(0);
  });

  it.each([
    ['no respawn rate', { respawnRate: 0 }],
    ['requireDeadToRespawn', { requireDeadToRespawn: true }],
    ['requireEvent', { requireEvent: 'Event' }],
    ['an initial spawn that fills it', { initialSpawn: 5, maxCreatures: 5 }],
  ])('keeps its timer at 0 with %s', (_, opts) => {
    const spawner = makeSpawner({ respawnRate: 10, ...(opts as SpawnerOpts) });
    spawner.desyncRespawnTimer();

    expect(internals(spawner).currentTick).toBe(0);
  });

  it('spawns first after the rest of its timer, then on the usual cadence', () => {
    for (let i = 0; i < 20; i++) {
      const spawner = makeSpawner({ respawnRate: 4, maxCreatures: 100 });
      spawner.desyncRespawnTimer();
      const start = internals(spawner).currentTick;

      expect(spawnTicks(spawner, 20)).toEqual(
        [0, 1, 2, 3].map((n) => 5 - start + n * 5).filter((t) => t <= 20),
      );
    }
  });

  it('spreads spawners with the same rate over several ticks', () => {
    const spawners = Array.from({ length: 100 }, () =>
      makeSpawner({ respawnRate: 7, maxCreatures: 100 }),
    );
    spawners.forEach((s) => s.desyncRespawnTimer());

    const firstTicks = spawners.map((s) => spawnTicks(s, 8)[0]);

    // 100 draws over 8 first ticks miss one about 0.0002% of the time
    expect(sortBy([...new Set(firstTicks)])).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  });
});
