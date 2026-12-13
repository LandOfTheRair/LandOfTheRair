import { Injectable } from 'injection-js';
import { cloneDeep } from 'lodash';

import { spellGetAll } from '@lotr/content';
import { spellRefAdd, spellSettingsLoad } from '@lotr/core';
import { BaseService } from '../../models/BaseService';
import { Spell } from '../../models/world/Spell';
import * as allSpellRefs from '../game/spells';

@Injectable()
export class SpellManager extends BaseService {
  // initialize all of the spells that exist
  public init() {
    const baseSpellList = cloneDeep(spellGetAll());

    Object.keys(allSpellRefs).forEach((spell) => {
      spellRefAdd(spell, new allSpellRefs[spell](this.game));
      delete baseSpellList[spell];
    });

    Object.keys(baseSpellList).forEach((otherSpellName) => {
      spellRefAdd(otherSpellName, new Spell(this.game));
    });

    spellSettingsLoad();
  }
}
