import { has } from 'lodash';
import { mana, takeDamage } from '@lotr/characters';
import {
  worldGetMapAndState,
  teleport,
  teleportLocationsShow,
  spellCooldownReset,
} from '@lotr/core';
import type { ICharacter, IPlayer, SpellCastArgs } from '@lotr/interfaces';
import { SoundEffect } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { Spell } from '../../spell';
import { messageSendLogToPlayer } from '@lotr/messages';

export class Teleport extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    const map = worldGetMapAndState(caster.map)?.map;
    if (!map) return;

    if (!map.canTeleport(caster as IPlayer)) {
      messageSendLogToPlayer(caster, {
        message: 'Something distracts your focus.',
      });

      spellCooldownReset(caster, 'Teleport');
      return;
    }

    const location = spellCastArgs.originalArgs?.stringArgs;
    if (!location) {
      mana(caster, spellCastArgs.originalArgs?.mpSpent ?? 0);
      teleportLocationsShow(caster as IPlayer);

      spellCooldownReset(caster, 'Teleport');
      return;
    }

    const locations = (caster as IPlayer).teleportLocations;
    const teleportLocation = has(locations, [location])
      ? locations[location]
      : undefined;
    if (!teleportLocation) {
      this.sendMessage(caster, {
        message: 'You do not know a location with that name!',
      });

      spellCooldownReset(caster, 'Teleport');
      return;
    }

    takeDamage(caster, caster.hp.current - 1);
    this.sendMessage(caster, {
      message: 'Your vision blurs as you travel through the rift.',
      sfx: SoundEffect.SpellSpecialTeleport,
    });
    teleport(this.game, caster as Player, teleportLocation);
  }
}
