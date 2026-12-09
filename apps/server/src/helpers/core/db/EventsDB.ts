import { Injectable } from 'injection-js';

import {
  DynamicEvent,
  dbCollectionGet,
  dbFindMany,
  dbSave,
  dbDelete,
} from '@lotr/db';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class EventsDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(DynamicEvent);
    coll.createIndex({ name: 1 });
  }

  public async loadEvents(): Promise<DynamicEvent[]> {
    return dbFindMany<DynamicEvent>(DynamicEvent, {});
  }

  public async createEvent(event: DynamicEvent) {
    await dbSave(event);
  }

  public async deleteEvent(event: DynamicEvent) {
    await dbDelete(event);
  }
}
