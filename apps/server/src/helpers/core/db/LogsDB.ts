import { Injectable } from 'injection-js';
import { LogEntry, dbCollectionGet } from '@lotr/db';

import { BaseService } from '../../../models/BaseService';

@Injectable()
export class LogsDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(LogEntry);

    // old TTL index on a string field, which never expired anything
    coll.dropIndex('message_1').catch(() => {});

    // logs last for 3 days
    coll.createIndex({ createdAt: 1 }, { expireAfterSeconds: 259200 });
  }
}
