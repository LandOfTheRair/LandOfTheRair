import { ObjectId } from 'mongodb';
import { dbFindMany, dbRemoveSingle, dbSave } from './database';
import { Guild } from './models/orm/Guild';
import { GuildLogEntry } from './models/orm/GuildLogEntry';

export async function dbGuildDelete(guild: Guild): Promise<void> {
  return dbRemoveSingle<Guild>(Guild, {
    _id: new ObjectId(guild._id),
  });
}

export async function dbGuildLogAdd(
  guild: Guild,
  action: string,
  actor: string,
) {
  const entry = new GuildLogEntry();
  entry._id = new ObjectId();
  entry.timestamp = Date.now();

  entry.guildId = guild._id;
  entry.guildName = guild.name;
  entry.guildTag = guild.tag;
  entry.action = action;
  entry.actor = actor;

  await dbSave(entry);
}

export async function dbGuildLogsGet(guild: Guild) {
  return dbFindMany<GuildLogEntry>(GuildLogEntry, {
    guildId: guild._id,
  });
}
