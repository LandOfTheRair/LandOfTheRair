import { Injectable } from 'injection-js';

import { dbWorldSettingsLoad } from '@lotr/db';
import { BaseService } from '../../../models/BaseService';

@Injectable()
export class WorldDB extends BaseService {
  public async init() {
    await dbWorldSettingsLoad();
  }
}
