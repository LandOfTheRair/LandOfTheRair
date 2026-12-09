import { Injectable } from 'injection-js';
import { BaseService } from '../../../models/BaseService';
import { Ground, dbCollectionGet } from '@lotr/db';

@Injectable()
export class GroundDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(Ground);
    coll.createIndex({ map: 1, partyName: 1 }, { unique: true });
  }
}
