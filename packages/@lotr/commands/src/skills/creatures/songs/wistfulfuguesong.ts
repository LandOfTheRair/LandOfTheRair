import { hasEffect } from '@lotr/effects';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { Song } from './song';
import { effectRemoveByName } from '@lotr/effects-engine';

export class WistfulFugueSong extends Song {
  override aliases = ['song wistfulfuguesong'];
  override spellRef = 'WistfulFugueSong';

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (hasEffect(player, 'WistfulFugueSong')) {
      effectRemoveByName(player, 'WistfulFugueSong');
      this.sendMessage(player, 'You stop singing.');
      return;
    }

    super.execute(player, args);
  }
}
