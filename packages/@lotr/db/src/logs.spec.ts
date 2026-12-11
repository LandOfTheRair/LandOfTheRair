import { ObjectId } from 'mongodb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dbLogEntryAdd } from './logs';
import { LogEntry } from './models/orm/LogEntry';

const logStore = vi.hoisted(() => ({ save: vi.fn() }));

vi.mock('./database', () => ({ dbSave: logStore.save }));

describe('log db', () => {
  beforeEach(() => vi.clearAllMocks());

  it('saves a log entry with its data', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);

    await dbLogEntryAdd('npc died', { at: 'here' });

    const [entry] = logStore.save.mock.calls[0];
    expect(entry).toBeInstanceOf(LogEntry);
    expect(entry._id).toBeInstanceOf(ObjectId);
    expect(entry).toMatchObject({
      timestamp: 1234,
      message: 'npc died',
      extraData: { at: 'here' },
    });
    vi.mocked(Date.now).mockRestore();
  });

  it('defaults extra data to an empty object', async () => {
    await dbLogEntryAdd('tick');
    expect(logStore.save.mock.calls[0][0].extraData).toEqual({});
  });

  it('waits for the save and passes failures up', async () => {
    logStore.save.mockRejectedValueOnce(new Error('down'));
    await expect(dbLogEntryAdd('x')).rejects.toThrow('down');
  });
});
