import { settingGameGet } from '@lotr/content';
import { hasEffect } from '@lotr/effects';
import type { ICharacter, IPlayer } from '@lotr/interfaces';
import { premiumAxpGained } from '@lotr/premium';
import { cleanNumber } from '@lotr/shared';
import { isDead } from './status';

export function playerCalcAXPReward(char: ICharacter): number {
  if (hasEffect(char, 'Dangerous')) return 10;
  if ((char.name ?? '').includes('elite ')) return 5;
  return 1;
}

export function playerAxpGain(player: IPlayer, axpGained: number): void {
  if (!player.gainingAXP && axpGained > 0) return;
  if (isDead(player) && axpGained > 0) return;

  axpGained = premiumAxpGained(player, axpGained);
  axpGained = cleanNumber(axpGained, 0, {
    floor: true,
  });
  player.axp = Math.max(Math.floor(player.axp + axpGained), 0);
}

export function playerAncientLevelUpTry(player: IPlayer): void {
  const maxPerLevel = settingGameGet('character', 'axpPerLevel') ?? 500;

  while (player.axp > maxPerLevel) {
    player.axp -= maxPerLevel;
    player.ancientLevel += 1;
    player.traits.ap += 1;
  }
}
