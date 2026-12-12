import { Injectable } from 'injection-js';

import { movementSettingsLoad } from '@lotr/core';
import type { IMovementHelper } from '@lotr/interfaces';
import { BaseService } from '../../models/BaseService';

@Injectable()
export class MovementHelper extends BaseService implements IMovementHelper {
  init() {
    movementSettingsLoad();
  }
}
