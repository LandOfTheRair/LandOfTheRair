import { Injectable } from 'injection-js';

import { DynamicEvent, dbCollectionGet } from '@lotr/db';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class EventsDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(DynamicEvent);
    coll.createIndex({ name: 1 });
  }
}
