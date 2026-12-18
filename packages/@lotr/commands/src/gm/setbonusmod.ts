import { dbWorldMapBonusXPGet, dbWorldMapBonusXPToggle } from '@lotr/db';
import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';

export class GMSetBonusMod extends MacroCommand {
  override aliases = ['@setbonusmod', '@sbm'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (!args.stringArgs) {
      this.sendMessage(player, 'Syntax: MapName');
      return;
    }

    const [name] = args.arrayArgs;
    if (!name) return this.sendMessage(player, 'You must specify a map name.');

    dbWorldMapBonusXPToggle(name);

    const isSet = dbWorldMapBonusXPGet(name);

    this.sendMessage(
      player,
      `${name} map bonus XP/Skill gain set to ${isSet ? 'enabled' : 'disabled'}.`,
    );
  }
}
