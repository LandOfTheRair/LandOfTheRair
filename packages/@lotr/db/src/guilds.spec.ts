import { ObjectId } from 'mongodb';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { dbGuildDelete, dbGuildLogAdd, dbGuildLogsGet } from './guilds';
import { Guild } from './models/orm/Guild';
import { GuildLogEntry } from './models/orm/GuildLogEntry';

const guildStore = vi.hoisted(() => ({
  findMany: vi.fn(),
  removeSingle: vi.fn(),
  save: vi.fn(),
}));

vi.mock('./database', () => ({
  dbFindMany: guildStore.findMany,
  dbRemoveSingle: guildStore.removeSingle,
  dbSave: guildStore.save,
}));

const makeTestGuild = (): Guild => {
  const guild = new Guild();
  guild._id = new ObjectId();
  guild.name = 'Testers';
  guild.tag = 'TST';
  return guild;
};

describe('guild db', () => {
  beforeEach(() => vi.clearAllMocks());

  it('deletes a guild by its object id', async () => {
    const guild = makeTestGuild();
    guild._id = guild._id.toHexString() as unknown as ObjectId;
    guildStore.removeSingle.mockResolvedValue('removed');

    expect(await dbGuildDelete(guild)).toBe('removed');
    const [entity, filter] = guildStore.removeSingle.mock.calls[0];
    expect(entity).toBe(Guild);
    expect(filter._id).toBeInstanceOf(ObjectId);
    expect(filter._id.toHexString()).toBe(guild._id);
  });

  it('saves a log entry for the guild and waits for it', async () => {
    vi.spyOn(Date, 'now').mockReturnValue(1234);
    const guild = makeTestGuild();

    await dbGuildLogAdd(guild, 'Created guild.', 'Tester');

    const [entry] = guildStore.save.mock.calls[0];
    expect(entry).toBeInstanceOf(GuildLogEntry);
    expect(entry._id).toBeInstanceOf(ObjectId);
    expect(entry).toMatchObject({
      timestamp: 1234,
      guildId: guild._id,
      guildName: 'Testers',
      guildTag: 'TST',
      action: 'Created guild.',
      actor: 'Tester',
    });
    vi.mocked(Date.now).mockRestore();

    guildStore.save.mockRejectedValueOnce(new Error('save failed'));
    await expect(dbGuildLogAdd(guild, 'x', 'y')).rejects.toThrow('save failed');
  });

  it('loads log entries for one guild', async () => {
    const guild = makeTestGuild();
    const entries = [new GuildLogEntry()];
    guildStore.findMany.mockResolvedValue(entries);

    expect(await dbGuildLogsGet(guild)).toBe(entries);
    expect(guildStore.findMany).toHaveBeenCalledWith(GuildLogEntry, {
      guildId: guild._id,
    });
  });
});
