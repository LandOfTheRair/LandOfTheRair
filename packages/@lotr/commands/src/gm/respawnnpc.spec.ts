import type { IMacroCommandArgs, IPlayer, IServerGame } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GMRespawnNPC } from './respawnnpc';

const t = vi.hoisted(() => ({ spawners: [] as unknown[] }));

vi.mock('@lotr/core', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  worldGetMapAndState: () => ({ state: { allSpawners: t.spawners } }),
}));

const makeSpawner = (
  npcIds: unknown[],
  npcDefs: unknown[] = [],
  allNPCS: unknown[] = [],
) => ({
  allPossibleNPCSpawnsById: npcIds,
  allPossibleNPCSpawns: npcDefs,
  allNPCS,
  forceSpawnNPC: vi.fn(),
});

const command = new GMRespawnNPC({} as IServerGame);
const sendMessage = vi.spyOn(
  command as unknown as { sendMessage: (p: IPlayer, m: string) => void },
  'sendMessage',
);
const respawn = (stringArgs: string) =>
  command.execute(
    { map: 'Test' } as IPlayer,
    {
      stringArgs,
    } as IMacroCommandArgs,
  );

beforeEach(() => {
  sendMessage.mockReset();
});

describe('GMRespawnNPC by id', () => {
  it('respawns spawners with plain string ids, like lairs', () => {
    const lair = makeSpawner(['Tower Lich']);
    t.spawners = [lair];
    respawn('lich');
    expect(lair.forceSpawnNPC).toHaveBeenCalledOnce();
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('respawns spawners with rollable ids', () => {
    const spawner = makeSpawner([{ result: 'Tower Lich', chance: 1 }]);
    t.spawners = [spawner];
    respawn('LICH');
    expect(spawner.forceSpawnNPC).toHaveBeenCalledOnce();
  });

  it('reports when nothing matches', () => {
    const spawner = makeSpawner(['Tower Lich', { result: 'Rat', chance: 1 }]);
    t.spawners = [spawner];
    respawn('dragon');
    expect(spawner.forceSpawnNPC).not.toHaveBeenCalled();
    expect(sendMessage).toHaveBeenCalledWith(
      expect.anything(),
      'Could not find any NPCs to respawn.',
    );
  });
});

describe('GMRespawnNPC by name', () => {
  it.each([['Guard Bob'], [['Guard Bob', 'Guard Rob']]])(
    'respawns a dead NPC named %j',
    (name) => {
      const npcDef = { name, x: 3, y: 4 };
      const spawner = makeSpawner(
        [],
        [npcDef],
        [{ name: 'Guard Bob', hp: { current: 0 } }],
      );
      t.spawners = [spawner];
      respawn('bob');
      expect(spawner.forceSpawnNPC).toHaveBeenCalledExactlyOnceWith({ npcDef });
      expect(sendMessage).toHaveBeenCalledWith(
        expect.anything(),
        'Force-respawning NPC at 3,4.',
      );
    },
  );

  it.each([['Guard Bob'], [['Guard Rob', 'Guard Bob']]])(
    'leaves a living NPC named %j alone',
    (name) => {
      const spawner = makeSpawner(
        [],
        [{ name, x: 3, y: 4 }],
        [{ name: 'Guard Bob', hp: { current: 10 } }],
      );
      t.spawners = [spawner];
      respawn('bob');
      expect(spawner.forceSpawnNPC).not.toHaveBeenCalled();
      expect(sendMessage).toHaveBeenCalledWith(
        expect.anything(),
        "Could not respawn NPC at 3,4 - it isn't dead.",
      );
    },
  );
});
