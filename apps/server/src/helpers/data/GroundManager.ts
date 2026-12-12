import { Injectable } from 'injection-js';
import { groundLoad, groundSettingsLoad } from '@lotr/ground';
import { BaseService } from '../../models/BaseService';

@Injectable()
export class GroundManager extends BaseService {
  // load ground
  public async init() {
    await groundLoad();
    groundSettingsLoad();
  }
}
