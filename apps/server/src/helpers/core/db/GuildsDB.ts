import { Injectable } from 'injection-js';

import { Guild, dbCollectionGet } from '@lotr/db';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class GuildsDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(Guild);
    coll.createIndex({ tag: 1 }, { unique: true });
    coll.createIndex({ name: 1 }, { unique: true });
  }
}
