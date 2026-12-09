import { healToFull, isDead } from '@lotr/characters';
import { worldGetMapAndState } from '@lotr/core';
import type { ICharacter, INPC, IStatusEffect } from '@lotr/interfaces';
import {
  Alignment,
  Allegiance,
  Hostility,
  MonsterClass,
} from '@lotr/interfaces';
import { Effect } from '../../../../models';
import { messageSendLogToRadius } from '@lotr/messages';
import { effectAdd } from '@lotr/effects-engine';

export class ZombieScratch extends Effect {
  public override apply(char: ICharacter) {
    messageSendLogToRadius(char, 4, {
      from: char.name,
      message: "Aaaah! Help me! I've been scratched!",
    });
  }

  public override unapply(char: ICharacter, effect: IStatusEffect) {
    if (isDead(char)) return;
    const npc = char as INPC;

    messageSendLogToRadius(char, 4, {
      message: `${char.name} undergoes a horrific transformation!`,
    });

    healToFull(char);
    const ai = worldGetMapAndState(char.map)
      .state?.getNPCSpawner(char.uuid)
      ?.getNPCAI(char.uuid);
    ai?.resetAgro(true);

    if (effect.sourceUUID) {
      const mapState = worldGetMapAndState(char.map)?.state;
      const caster = mapState?.getCharacterByUUID(effect.sourceUUID);

      if (caster) {
        this.game.characterHelper.clearAgro(caster, char);
      }
    }

    npc.name = 'zombie';
    npc.allegiance = Allegiance.Enemy;
    npc.hostility = Hostility.Always;
    npc.sprite = 1465;
    npc.alignment = Alignment.Evil;
    npc.monsterClass = MonsterClass.Undead;
    npc.monsterGroup = 'Zombie';
    npc.allegianceReputation = {
      [Allegiance.Enemy]: -101,
      [Allegiance.None]: -101,
      [Allegiance.Pirates]: -101,
      [Allegiance.Townsfolk]: -101,
      [Allegiance.Royalty]: -101,
      [Allegiance.Adventurers]: -101,
      [Allegiance.Wilderness]: -101,
      [Allegiance.Underground]: -101,
      [Allegiance.NaturalResource]: 0,
      [Allegiance.GM]: 0,
    };

    npc.npcId = 'Halloween Zombie';
    npc.usableSkills.push(
      { result: 'ShredTenPercent', chance: 5 } as any,
      { result: 'HalloweenZombieScratch', chance: 5 } as any,
    );
    npc.drops = npc.drops || [];
    npc.drops.push(
      { result: 'Halloween Zombie Brain', chance: 1, maxChance: 4 },
      { result: 'Halloween Pumpkin Shield', chance: 1, maxChance: 15000 },
      { result: 'Halloween Moon Boots', chance: 1, maxChance: 75000 },
    );

    effectAdd(npc, '', 'DecayingCorpse');
  }
}
