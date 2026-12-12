import { Injectable } from 'injection-js';

import { guildsAutoCreate, guildsLoad } from '@lotr/guilds';
import { BaseService } from '../../models/BaseService';

@Injectable()
export class GuildManager extends BaseService {
  public async init() {
    await guildsLoad();
    guildsAutoCreate();
  }
}
