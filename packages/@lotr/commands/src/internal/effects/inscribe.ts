import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { cleanNumber } from '@lotr/shared';
import { characterRecalculateEverything } from '@lotr/equipment';

// matches the slot count in the client's rune codex
const RUNE_SLOTS = 10;

export class InscribeCommand extends MacroCommand {
  override aliases = ['inscribe'];

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    if (player.combatTicks > 0) {
      this.sendMessage(player, 'You cannot inscribe in combat!');
      return;
    }

    const [slot, ...scroll] = args.arrayArgs as [string, ...string[]];

    const slotNum = cleanNumber(+slot, -1);
    const scrollName = scroll.join(' ');

    if (!Number.isInteger(slotNum) || slotNum < 0 || slotNum >= RUNE_SLOTS) {
      this.sendMessage(player, 'That is not a valid rune slot!');
      return;
    }

    if (!player.learnedRunes.includes(scrollName)) {
      this.sendMessage(player, 'You have not learned that rune!');
      return;
    }

    const levelReq = 5 + 5 * slotNum;
    if (player.level < levelReq) {
      this.sendMessage(player, 'You are not high enough level to do that!');
      return;
    }

    if (player.runes.includes(scrollName)) {
      this.sendMessage(player, 'You cannot inscribe the same rune twice!');
      return;
    }

    player.runes[slotNum] = scrollName;
    for (let i = 0; i < player.runes.length; i++) {
      player.runes[i] = player.runes[i] ?? (null as unknown as string);
    }

    characterRecalculateEverything(player);
  }
}
