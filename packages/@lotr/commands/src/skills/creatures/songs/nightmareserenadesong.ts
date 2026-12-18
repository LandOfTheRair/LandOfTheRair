import { hasEffect } from '@lotr/effects';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { Song } from './song';
import { effectRemoveByName } from '@lotr/effects-engine';

export class NightmareSerenadeSong extends Song {
  override aliases = ['song nightmareserenadesong'];
  override spellRef = 'NightmareSerenadeSong';

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (hasEffect(player, 'NightmareSerenadeSong')) {
      effectRemoveByName(player, 'NightmareSerenadeSong');
      this.sendMessage(player, 'You stop singing.');
      return;
    }

    super.execute(player, args);
  }
}
