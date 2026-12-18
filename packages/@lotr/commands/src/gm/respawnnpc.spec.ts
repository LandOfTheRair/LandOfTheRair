import type { IMacroCommandArgs, IPlayer, IServerGame } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GMRespawnNPC } from './respawnnpc';

const t = vi.hoisted(() => ({ spawners: [] as unknown[] }));

vi.mock('@lotr/core', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  worldGetMapAndState: () => ({ state: { allSpawners: t.spawners } }),
}));

const makeSpawner = (npcIds: unknown[]) => ({
  allPossibleNPCSpawnsById: npcIds,
  allPossibleNPCSpawns: [],
  allNPCS: [],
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
