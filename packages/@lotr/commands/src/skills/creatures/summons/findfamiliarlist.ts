import { MacroCommand, familiarsShow } from '@lotr/core';
import type { IPlayer } from '@lotr/interfaces';

export class FindFamiliarList extends MacroCommand {
  override aliases = ['findfamiliar'];

  override execute(player: IPlayer) {
    familiarsShow(player);
  }
}
