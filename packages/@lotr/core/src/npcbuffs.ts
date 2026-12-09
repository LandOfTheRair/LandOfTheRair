import { characterPermanentStatGain, getBaseStat } from '@lotr/characters';
import { coreAttributeStats, settingGameGet } from '@lotr/content';
import { effectAdd } from '@lotr/effects-engine';
import type { INPC } from '@lotr/interfaces';
import { Currency, Stat } from '@lotr/interfaces';
import { sample } from 'lodash';

// attributes buff npcs in random ways
export function npcAddAttribute(npc: INPC): void {
  const { attribute, stats, effects } = sample(coreAttributeStats())!;
  npc.name = `${attribute} ${npc.name}`;

  const attrMult = settingGameGet('npcgen', 'attrMult') ?? 2;

  npc.level += attrMult;
  npc.skillOnKill *= attrMult;
  npc.giveXp.min *= attrMult;
  npc.giveXp.max *= attrMult;

  stats.forEach(({ stat, boost }) => {
    characterPermanentStatGain(npc, stat as Stat, boost);
  });

  effects.forEach((effect) => {
    const effectData = {
      extra: effect.extra || {},
      duration: -1,
    };

    effectAdd(npc, '', effect.name, {
      effect: effectData,
    });
  });
}

// elite npcs are random and stronger
export function npcMakeElite(npc: INPC): void {
  npc.name = `elite ${npc.name}`;

  const buffStats: Stat[] = [
    Stat.STR,
    Stat.AGI,
    Stat.DEX,
    Stat.INT,
    Stat.WIS,
    Stat.WIL,
    Stat.CON,
    Stat.CHA,
    Stat.LUK,
    Stat.HP,
    Stat.MP,
    Stat.HPRegen,
    Stat.MPRegen,
  ];

  buffStats.forEach((stat) => {
    characterPermanentStatGain(
      npc,
      stat as Stat,
      Math.round(getBaseStat(npc, stat) / 3),
    );
  });

  const eliteLevelBonusDivisor =
    settingGameGet('npcgen', 'eliteLevelBonusDivisor') ?? 10;
  const eliteMult = settingGameGet('npcgen', 'eliteMult') ?? 4;

  npc.level += Math.max(1, Math.floor(npc.level / eliteLevelBonusDivisor));
  npc.skillOnKill *= eliteMult;
  npc.currency[Currency.Gold] = (npc.currency[Currency.Gold] || 0) * eliteMult;
  npc.giveXp.min *= eliteMult;
  npc.giveXp.max *= eliteMult;
}
