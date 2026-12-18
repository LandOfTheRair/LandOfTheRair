import { Injectable } from 'injection-js';
import { cloneDeep } from 'lodash';

import { spellGetAll } from '@lotr/content';
import { SpellCommand, commandRegistryAdd } from '@lotr/core';
import { consoleDebug } from '@lotr/logger';
import { BaseService } from '../../models/BaseService';
import * as Commands from '@lotr/commands';

@Injectable()
export class CommandHandler extends BaseService {
  // load all skills
  public init() {
    const baseSpellList = cloneDeep(spellGetAll());

    Object.values(Commands)
      .map((x) => new x(this.game))
      .forEach((command) => {
        const dataRef = (command as SpellCommand).spellDataRef;
        const spellRef = (command as SpellCommand).spellRef;
        if (dataRef) {
          delete baseSpellList[dataRef];
        }

        if (spellRef) {
          delete baseSpellList[spellRef];
        }

        commandRegistryAdd(command);
      });

    const remainingSpellsByName = Object.keys(baseSpellList).sort();
    remainingSpellsByName.forEach((spellName) => {
      let message = 'free-cast';

      const spellCommand = new SpellCommand(this.game);
      spellCommand.spellRef = spellName;
      spellCommand.requiresLearn = true;
      spellCommand.isAutomaticSpell = true;

      if (baseSpellList[spellName].spellMeta?.noHostileTarget) {
        message = 'ally-only';
        spellCommand.canTargetSelf = true;
        spellCommand.targetsFriendly = true;
      }

      if (baseSpellList[spellName].spellMeta?.targetsCaster) {
        message = 'self-only';
        spellCommand.canTargetSelf = true;
        spellCommand.targetsFriendly = true;
        spellCommand.noPlayerArgs = true;
      }

      consoleDebug(
        `CommandHandler:SpellInit`,
        `Initializing autospell ${spellName} (${message})...`,
      );

      spellCommand.aliases = [
        spellName.toLowerCase(),
        `cast ${spellName.toLowerCase()}`,
      ];

      commandRegistryAdd(spellCommand);
    });
  }
}
