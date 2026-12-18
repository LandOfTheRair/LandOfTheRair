import { merge } from 'lodash';

import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { targetGetFirstPossibleInViewRange } from '@lotr/visibility';
import { characterRecalculateEverything } from '@lotr/equipment';
import { argsMergeObjectGet } from '@lotr/shared';

export class GMModCreature extends MacroCommand {
  override aliases = ['@modcreature', '@modc'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const [creature, ...drill] = args.arrayArgs as [string, ...string[]];

    const target = targetGetFirstPossibleInViewRange(player, creature);
    if (!target) return this.youDontSeeThatPerson(player, creature);

    const formattedArgs = argsMergeObjectGet(drill.join(' '));
    merge(target, formattedArgs);

    characterRecalculateEverything(target);

    this.sendMessage(
      player,
      `Modified ${target.name}: ${JSON.stringify(formattedArgs)}`,
    );
  }
}
