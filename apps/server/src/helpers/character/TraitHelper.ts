import { Injectable } from 'injection-js';
import { cloneDeep } from 'lodash';

import type { IPlayer } from '@lotr/interfaces';

import { traitRunesLearnedOnly } from '@lotr/characters';
import { traitGet, traitLevel } from '@lotr/content';
import { BaseService } from '../../models/BaseService';
import { messageSendLogToPlayer } from '@lotr/messages';
import { characterRecalculateEverything } from '@lotr/equipment';
import { traitLearn, traitsReset } from '@lotr/core';

@Injectable()
export class TraitHelper extends BaseService {
  public init() {}

  // unlearn a trait! it's the opposite of the above.
  public unlearnTrait(player: IPlayer, trait: string): void {
    if (!traitLevel(player, trait)) return;

    const traitRef = traitGet(trait, `ULT:${player.name}`);
    if (!traitRef) return;

    if (traitRef.isAncient) {
      player.traits.ap++;
    } else {
      player.traits.tp++;
    }
    player.traits.traitsLearned[trait]--;

    // last, recalculate stats because lots of traits affect stats
    characterRecalculateEverything(player);
  }

  // build management
  public saveBuild(player: IPlayer, buildSlot: number): void {
    player.traits.savedBuilds[buildSlot] = {
      name: `Build ${buildSlot + 1}`,
      traits: cloneDeep(player.traits.traitsLearned),
      runes: cloneDeep(player.runes),
    };

    messageSendLogToPlayer(player, {
      message: `Saved ${player.traits.savedBuilds[buildSlot].name}!`,
    });
  }

  public hasBuild(player: IPlayer, buildSlot: number): boolean {
    return !!player.traits.savedBuilds[buildSlot];
  }

  public loadBuild(player: IPlayer, buildSlot: number): void {
    if (!this.hasBuild(player, buildSlot)) return;

    traitsReset(player);

    const loadBuild = player.traits.savedBuilds[buildSlot];
    messageSendLogToPlayer(player, {
      message: `Loading ${loadBuild.name}...`,
    });

    Object.keys(loadBuild.traits).forEach((trait) => {
      for (let i = 0; i < loadBuild.traits[trait]; i++) {
        traitLearn(player, trait, false);
      }
    });

    if (loadBuild.runes) {
      player.runes = traitRunesLearnedOnly(player, loadBuild.runes);
    }

    characterRecalculateEverything(player);
  }

  public renameBuild(player: IPlayer, buildSlot: number, name: string): void {
    if (!this.hasBuild(player, buildSlot)) return;

    player.traits.savedBuilds[buildSlot].name = name;
  }
}
