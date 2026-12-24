import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dbGroundRemove,
  dbGroundsRemoveByParty,
  dbGroundsSave,
} from './grounds';
import { Ground } from './models/orm/Ground';

const groundStore = vi.hoisted(() => ({
  deleteOne: vi.fn(),
  deleteMany: vi.fn(),
  execute: vi.fn(),
  ops: [] as unknown[][],
  collections: [] as unknown[],
  consoleError: vi.fn(),
}));

vi.mock('@lotr/logger', () => ({ consoleError: groundStore.consoleError }));

vi.mock('./database', () => ({
  dbCollectionGet: (entity: unknown) => {
    groundStore.collections.push(entity);
    return {
      deleteOne: groundStore.deleteOne,
      deleteMany: groundStore.deleteMany,
      initializeUnorderedBulkOp: () => ({
        find: (filter: unknown) => ({
          upsert: () => ({
            updateOne: (update: unknown) =>
              groundStore.ops.push([filter, update]),
          }),
        }),
        execute: groundStore.execute,
      }),
    };
  },
}));

const makeTestGround = (map: string): Ground => {
  const ground = new Ground();
  ground.map = map;
  ground.ground = { [map]: {} } as Ground['ground'];
  ground.spawners = [];
  ground.treasureChests = {};
  return ground;
};

describe('ground db', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    groundStore.ops = [];
    groundStore.collections = [];
  });

  it('removes one ground by map and all grounds by party', async () => {
    groundStore.deleteOne.mockResolvedValue('one');
    groundStore.deleteMany.mockResolvedValue('many');

    expect(await dbGroundRemove('Rylt')).toBe('one');
    expect(await dbGroundsRemoveByParty('party')).toBe('many');

    expect(groundStore.collections).toEqual([Ground, Ground]);
    expect(groundStore.deleteOne).toHaveBeenCalledWith({ map: 'Rylt' });
    expect(groundStore.deleteMany).toHaveBeenCalledWith({ partyName: 'party' });
  });

  it('does nothing for an empty list', async () => {
    expect(await dbGroundsSave([])).toBeUndefined();
    expect(groundStore.collections).toEqual([]);
    expect(groundStore.execute).not.toHaveBeenCalled();
  });

  it('upserts each ground by map with its chests, party and save time', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    groundStore.execute.mockResolvedValue('done');
    const first = makeTestGround('Rylt');
    const second = makeTestGround('Yzalt');
    second.partyName = 'party';
    second.treasureChests = { 'Chest 1': true };

    expect(await dbGroundsSave([first, second])).toBe('done');
    expect(groundStore.ops).toEqual([
      [
        { map: 'Rylt' },
        {
          $set: {
            ground: first.ground,
            spawners: first.spawners,
            treasureChests: {},
            savedAt: 1234,
          },
        },
      ],
      [
        { map: 'Yzalt' },
        {
          $set: {
            ground: second.ground,
            spawners: second.spawners,
            treasureChests: { 'Chest 1': true },
            partyName: 'party',
            savedAt: 1234,
          },
        },
      ],
    ]);
    vi.mocked(Date.now).mockRestore();
  });

  it('logs and swallows a failed bulk save', async () => {
    const error = new Error('bulk failed');
    groundStore.execute.mockRejectedValue(error);

    expect(await dbGroundsSave([makeTestGround('Rylt')])).toBeUndefined();
    expect(groundStore.consoleError).toHaveBeenCalledWith(
      'GroundSave',
      error,
      expect.stringContaining('error saving the ground'),
    );
  });
});
