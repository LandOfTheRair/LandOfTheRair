import { has } from 'lodash';
import { mana, takeDamage } from '@lotr/characters';
import { worldGetMapAndState } from '@lotr/core';
import type { ICharacter, IPlayer, SpellCastArgs } from '@lotr/interfaces';
import { SoundEffect } from '@lotr/interfaces';
import type { Player } from '../../../../models';
import { Spell } from '../../../../models/world/Spell';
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

      this.game.spellManager.resetCooldown(caster, 'Teleport');
      return;
    }

    const location = spellCastArgs.originalArgs?.stringArgs;
    if (!location) {
      mana(caster, 100);
      this.game.teleportHelper.showTeleports(caster as IPlayer);

      this.game.spellManager.resetCooldown(caster, 'Teleport');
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

      this.game.spellManager.resetCooldown(caster, 'Teleport');
      return;
    }

    takeDamage(caster, caster.hp.current - 1);
    this.sendMessage(caster, {
      message: 'Your vision blurs as you travel through the rift.',
      sfx: SoundEffect.SpellSpecialTeleport,
    });
    this.game.teleportHelper.teleport(caster as Player, teleportLocation);
  }
}
