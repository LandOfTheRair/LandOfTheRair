import { corpsesSearch } from '@lotr/ground';
import { worldGetMapAndState, interactionChestOpen } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { ItemClass, ObjectType } from '@lotr/interfaces';
import type { Player } from '@lotr/db';
import { LookCommand } from './look';

export class SearchCommand extends LookCommand {
  override aliases = ['search'];
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const mapData = worldGetMapAndState(player.map);
    if (!mapData.map || !mapData.state) return;

    const corpses =
      mapData.state.getItemsFromGround(player.x, player.y, ItemClass.Corpse) ||
      [];

    const uuids = corpses
      .filter((x) => (x.item.mods?.searchItems?.length ?? 0) > 0)
      .map((x) => x.item.uuid);
    if (uuids.length > 0) {
      corpsesSearch(uuids);
    }

    const chest = mapData.map.getInteractableOfTypeAt(
      player.x,
      player.y,
      ObjectType.TreasureChest,
    );
    if (chest) {
      interactionChestOpen(player, chest);
    }

    super.execute(player, args);

    const gold =
      mapData.state.getItemsFromGround(player.x, player.y, ItemClass.Coin) ||
      [];
    if (gold.length > 0) {
      this.game.commandHandler.doCommand(
        player as Player,
        { command: '~GtS', args: 'Coin' },
        args.callbacks,
      );
      this.sendChatMessage(
        player,
        `You looted ${(gold[0].item.mods.value ?? 0).toLocaleString()} gold.`,
      );
    }
  }
}
