import { groundItemsGet } from '@lotr/ground';
import { traitLevel } from '@lotr/content';
import type { ICharacter, SpellCastArgs } from '@lotr/interfaces';
import { ItemClass, SoundEffect, Stat } from '@lotr/interfaces';
import { Spell } from '../../../../models/world/Spell';
import { messageSendSimple } from '@lotr/messages';
import {
  worldPlayerGet,
  commandRegistryGet,
  worldPlayerMapStateRefresh,
  playerRestore,
} from '@lotr/core';
import { characterPermanentStatGain } from '@lotr/characters';
import { effectAdd } from '@lotr/effects-engine';

export class Revive extends Spell {
  override cast(
    caster: ICharacter | undefined,
    target: ICharacter | undefined,
    spellCastArgs: SpellCastArgs,
  ): void {
    if (!caster) return;

    let didRevive = false;

    const corpses = groundItemsGet(
      caster.map,
      caster.x,
      caster.y,
      ItemClass.Corpse,
    );
    corpses.forEach((corpse) => {
      if (!corpse.item.mods.corpseUsername || didRevive) return;

      const player = worldPlayerGet(corpse.item.mods.corpseUsername);
      if (!player) return;

      messageSendSimple(
        player,
        `${caster.name} revived you!`,
        SoundEffect.SpellSpecialRevive,
      );
      messageSendSimple(
        caster,
        `You revived ${player.name}!`,
        SoundEffect.SpellSpecialRevive,
      );

      playerRestore(this.game, player, {
        map: caster.map,
        x: caster.x,
        y: caster.y,
      });
      characterPermanentStatGain(player, Stat.CON, 1);

      didRevive = true;

      effectAdd(player, '', 'EtherSickness');

      if (traitLevel(caster, 'SnapHeal') && traitLevel(caster, 'Cure')) {
        commandRegistryGet('Cure').use(caster, player);
      }

      worldPlayerMapStateRefresh(player);
    });

    if (!didRevive) {
      messageSendSimple(caster, 'There are no corpses here to revive.');
    }
  }
}
