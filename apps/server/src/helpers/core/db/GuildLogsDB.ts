import { Injectable } from 'injection-js';
import type { Guild } from '@lotr/db';
import { ObjectId, GuildLogEntry, dbSave, dbFindMany } from '@lotr/db';

import { BaseService } from '../../../models/BaseService';

@Injectable()
export class GuildLogsDB extends BaseService {
  public async init() {}

  public async addLogEntry(guild: Guild, action: string, actor: string) {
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

  public async getEntriesForGuild(guild: Guild) {
    return dbFindMany<GuildLogEntry>(GuildLogEntry, {
      guildId: guild._id,
    });
  }
}
