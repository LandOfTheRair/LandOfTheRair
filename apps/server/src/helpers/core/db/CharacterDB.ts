import { dbCollectionGet, Player, PlayerStatistics } from '@lotr/db';
import { Injectable } from 'injection-js';

import { BaseService } from '../../../models/BaseService';

@Injectable()
export class CharacterDB extends BaseService {
  public async init() {
    const coll = dbCollectionGet(Player);
    coll.createIndex({ name: 1 });
    coll.createIndex({ _account: 1 });

    const stats = dbCollectionGet(PlayerStatistics);
    stats.createIndex({ name: 1 });
  }
}
