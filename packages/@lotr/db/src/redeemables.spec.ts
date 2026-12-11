import { ObjectId } from 'mongodb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Redeemable } from './models/orm/Redeemable';
import {
  dbRedeemableClaimRelease,
  dbRedeemableClaimReserve,
  dbRedeemableCreate,
} from './redeemables';

const redeemStore = vi.hoisted(() => ({
  updateOne: vi.fn(),
  save: vi.fn(),
  collections: [] as unknown[],
}));

vi.mock('./database', () => ({
  dbCollectionGet: (entity: unknown) => {
    redeemStore.collections.push(entity);
    return { updateOne: redeemStore.updateOne };
  },
  dbSave: redeemStore.save,
}));

const makeTestRedeemable = (maxUses?: number): Redeemable => {
  const redeemable = new Redeemable();
  redeemable._id = new ObjectId();
  redeemable.maxUses = maxUses as number;
  return redeemable;
};

describe('redeemable db', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    redeemStore.collections = [];
  });

  it('creates a gold code with a fresh id, time and code', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);

    const entry = await dbRedeemableCreate({ gold: 50 });

    expect(entry).toBeInstanceOf(Redeemable);
    expect(entry._id).toBeInstanceOf(ObjectId);
    expect(entry).toMatchObject({ timestamp: 1234, claimedBy: [], gold: 50 });
    expect(entry.code).toMatch(/^[0-9A-F]{5}(-[0-9A-F]{5}){3}$/);
    expect(entry.item).toBeUndefined();
    expect(redeemStore.save).toHaveBeenCalledWith(entry);
    vi.mocked(Date.now).mockRestore();
  });

  it('copies every given option', async () => {
    const item = { name: 'Thing' } as Redeemable['item'];
    const entry = await dbRedeemableCreate({
      forAccountName: 'bob',
      expiresAt: 99,
      maxUses: 3,
      item,
    });

    expect(entry).toMatchObject({
      forAccountName: 'bob',
      expiresAt: 99,
      maxUses: 3,
      item,
    });
    expect(entry.gold).toBeUndefined();
  });

  it('refuses a code that gives nothing, without saving', async () => {
    await expect(dbRedeemableCreate({ maxUses: 1 })).rejects.toThrow(
      'Invalid redeemable; would result in nothing.',
    );
    expect(redeemStore.save).not.toHaveBeenCalled();
  });

  it('waits for the save and passes failures up', async () => {
    redeemStore.save.mockRejectedValueOnce(new Error('dupe code'));
    await expect(dbRedeemableCreate({ gold: 1 })).rejects.toThrow('dupe code');
  });

  it('reserves a claim atomically with a use cap', async () => {
    const redeemable = makeTestRedeemable(3);
    redeemStore.updateOne.mockResolvedValue({ modifiedCount: 1 });

    expect(await dbRedeemableClaimReserve(redeemable, 'bob')).toBe(true);
    expect(redeemStore.collections).toEqual([Redeemable]);
    expect(redeemStore.updateOne).toHaveBeenCalledWith(
      {
        _id: redeemable._id,
        claimedBy: { $ne: 'bob' },
        'claimedBy.2': { $exists: false },
      },
      { $push: { claimedBy: 'bob' } },
    );
  });

  it('reserves without a cap for unlimited codes', async () => {
    redeemStore.updateOne.mockResolvedValue({ modifiedCount: 0 });

    expect(await dbRedeemableClaimReserve(makeTestRedeemable(-1), 'bob')).toBe(
      false,
    );
    expect(await dbRedeemableClaimReserve(makeTestRedeemable(), 'bob')).toBe(
      false,
    );
    for (const [filter] of redeemStore.updateOne.mock.calls) {
      expect(Object.keys(filter)).toEqual(['_id', 'claimedBy']);
    }
  });

  it('releases a claim', async () => {
    const redeemable = makeTestRedeemable();
    redeemStore.updateOne.mockRejectedValueOnce(new Error('down'));
    await expect(dbRedeemableClaimRelease(redeemable, 'bob')).rejects.toThrow(
      'down',
    );

    await dbRedeemableClaimRelease(redeemable, 'bob');
    expect(redeemStore.updateOne).toHaveBeenLastCalledWith(
      { _id: redeemable._id },
      { $pull: { claimedBy: 'bob' } },
    );
  });
});
