import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dbCollectionByNameGet,
  dbConnect,
  dbDelete,
  dbFindMany,
  dbFindSingle,
  dbFindUser,
  dbRemoveSingle,
  dbSave,
} from './database';
import { Ground } from './models/orm/Ground';

const mongo = vi.hoisted(() => {
  const collection = {
    findOne: vi.fn(),
    find: vi.fn(),
    deleteOne: vi.fn(),
    replaceOne: vi.fn(),
    findOneAndDelete: vi.fn(),
  };
  const db = { collection: vi.fn(() => collection), command: vi.fn() };
  return { collection, db, dbNames: [] as string[] };
});

vi.mock('mongodb', () => ({
  MongoClient: class {
    connect = vi.fn();
    close = vi.fn();
    db(name: string) {
      mongo.dbNames.push(name);
      return mongo.db;
    }
  },
}));

vi.mock('@lotr/logger', () => ({ consoleLog: vi.fn(), consoleError: vi.fn() }));

describe('database', () => {
  beforeAll(async () => {
    process.env.DATABASE_URI = 'mongodb://test';
    delete process.env.DATABASE_NAME;
    await dbConnect('TEST');
  });

  beforeEach(() => {
    Object.values(mongo.collection).forEach((fn) => fn.mockReset());
    mongo.db.collection.mockClear();
  });

  it('pings admin and opens the default database', () => {
    expect(mongo.dbNames).toEqual(['admin', 'landoftherair2']);
    expect(mongo.db.command).toHaveBeenCalledWith({ ping: 1 });
  });

  it('looks up collections by entity and by name', async () => {
    mongo.collection.findOne.mockResolvedValue(null);

    await dbFindSingle(Ground, { map: 'a' });
    dbCollectionByNameGet('log-entry');

    expect(mongo.db.collection.mock.calls).toEqual([['ground'], ['log-entry']]);
  });

  it('copies a found document onto a new entity', async () => {
    mongo.collection.findOne.mockResolvedValue({ map: 'Rylt', savedAt: 3 });

    const found = await dbFindSingle<Ground>(Ground, { map: 'Rylt' });

    expect(found).toBeInstanceOf(Ground);
    expect(found).toMatchObject({ map: 'Rylt', savedAt: 3 });
    expect(mongo.collection.findOne).toHaveBeenCalledWith({ map: 'Rylt' });
  });

  it('returns null when nothing is found', async () => {
    mongo.collection.findOne.mockResolvedValue(null);

    expect(await dbFindSingle(Ground, {})).toBeNull();
  });

  it('copies every found document onto new entities', async () => {
    mongo.collection.find.mockReturnValue({
      toArray: () => Promise.resolve([{ map: 'a' }, { map: 'b' }]),
    });

    const found = await dbFindMany<Ground>(Ground, { partyName: 'p' });

    expect(found.map((g) => g instanceof Ground)).toEqual([true, true]);
    expect(found.map((g) => g.map)).toEqual(['a', 'b']);
    expect(mongo.collection.find).toHaveBeenCalledWith({ partyName: 'p' });
  });

  it('upserts the persist object by id', async () => {
    const ground = new Ground();
    ground._id = 'gid' as unknown as Ground['_id'];
    ground.map = 'Rylt';

    await dbSave(ground);

    expect(mongo.collection.replaceOne).toHaveBeenCalledWith(
      { _id: 'gid' },
      { createdAt: ground.createdAt, map: 'Rylt' },
      { upsert: true },
    );
  });

  it('deletes by id and removes by filter', async () => {
    const ground = new Ground();
    ground._id = 'gid' as unknown as Ground['_id'];

    await dbDelete(ground);
    await dbRemoveSingle(Ground, { map: 'x' });

    expect(mongo.collection.findOneAndDelete).toHaveBeenCalledWith({
      _id: 'gid',
    });
    expect(mongo.collection.deleteOne).toHaveBeenCalledWith({ map: 'x' });
  });

  it('finds users in the account collection', async () => {
    mongo.collection.findOne.mockResolvedValue({ username: 'bob' });

    expect(await dbFindUser('bob')).toEqual({ username: 'bob' });
    expect(mongo.db.collection).toHaveBeenCalledWith('account');
    expect(mongo.collection.findOne).toHaveBeenCalledWith({ username: 'bob' });
  });
});
