import { settingGetMaxExp } from '@lotr/content';
import type { IPlayer } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { premiumXpGained } from '@lotr/premium';
import { cleanNumber } from '@lotr/shared';
import { worldEventStatGet } from '@lotr/world';
import { getStat } from './stats';
import { isDead } from './status';
import { trinketExpGain } from './trinket';

export function playerExpGain(player: IPlayer, xpGained: number): void {
  if (player.gainingAXP && xpGained > 0) return;
  if (isDead(player) && xpGained > 0) return;

  if (xpGained > 0) {
    const xpGainBoostPercent =
      getStat(player, Stat.XPBonusPercent) +
      worldEventStatGet(Stat.XPBonusPercent);
    xpGained += Math.floor((xpGainBoostPercent / 100) * xpGained);
    xpGained = premiumXpGained(player, xpGained);
    xpGained = cleanNumber(xpGained, 0, {
      floor: true,
    });
  }

  player.exp = Math.max(Math.floor(player.exp + xpGained), 1);
  player.exp = Math.min(player.exp, settingGetMaxExp());

  trinketExpGain(player, xpGained);
}

export function playerExpLose(player: IPlayer, xpLost: number): void {
  playerExpGain(player, -xpLost);
}
