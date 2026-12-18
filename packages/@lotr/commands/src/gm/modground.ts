import { isNumber, merge } from 'lodash';

import { MacroCommand, worldGetMapAndState } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer, ItemClass } from '@lotr/interfaces';
import { argsMergeObjectGet } from '@lotr/shared';

export class GMModGround extends MacroCommand {
  override aliases = ['@modground', '@modg', '@mg'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const [itemClass, arraySlot, mods] = args.arrayArgs as [
      ItemClass,
      string,
      string,
    ];

    const state = worldGetMapAndState(player.map).state;
    const ground = state?.getEntireGround(player.x, player.y);
    if (!ground) {
      this.sendMessage(player, 'No ground here!');
      return;
    }

    let examineTarget: unknown = ground;

    if (itemClass) {
      examineTarget = ground[itemClass];
    }

    if (isNumber(+arraySlot) && !isNaN(+arraySlot)) {
      examineTarget = ground[itemClass][+arraySlot];
    }

    if (!mods) {
      this.sendMessage(player, 'Syntax: X=Y Z=A');
      return;
    }

    const formattedArgs = argsMergeObjectGet(mods);
    merge(examineTarget, formattedArgs);
    state?.triggerGroundUpdateInRadius(player.x, player.y);

    this.sendMessage(
      player,
      `Modified groundItem: ${JSON.stringify(formattedArgs)}`,
    );
  }
}
