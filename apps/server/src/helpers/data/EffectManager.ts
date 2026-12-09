import { Injectable } from 'injection-js';

import { effectRefRegister } from '@lotr/effects-engine';
import { BaseService } from '../../models/BaseService';
import * as allEffectRefs from '../game/effects';

@Injectable()
export class EffectManager extends BaseService {
  // initialize all of the effect metas we have available
  public async init() {
    Object.keys(allEffectRefs).forEach((eff) => {
      effectRefRegister(eff, new allEffectRefs[eff](this.game));
    });
  }
}
