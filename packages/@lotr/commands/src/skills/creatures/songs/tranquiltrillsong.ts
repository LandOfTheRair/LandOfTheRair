import { hasEffect } from '@lotr/effects';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { Song } from './song';
import { effectRemoveByName } from '@lotr/effects-engine';

export class TranquilTrillSong extends Song {
  override aliases = ['song tranquiltrillsong'];
  override spellRef = 'TranquilTrillSong';

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (hasEffect(player, 'TranquilTrillSong')) {
      effectRemoveByName(player, 'TranquilTrillSong');
      this.sendMessage(player, 'You stop singing.');
      return;
    }

    super.execute(player, args);
  }
}
