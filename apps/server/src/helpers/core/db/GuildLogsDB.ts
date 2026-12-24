import { dbCollectionGet, GuildLogEntry } from '@lotr/db';
import { Injectable } from 'injection-js';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class GuildLogsDB extends BaseService {
  public async init() {
    dbCollectionGet(GuildLogEntry).createIndex({ guildId: 1 });
  }
}
