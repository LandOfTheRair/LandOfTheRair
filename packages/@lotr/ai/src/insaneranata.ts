import { hasEffect } from '@lotr/effects';
import type { ICharacter, INPC } from '@lotr/interfaces';
import { sample } from 'lodash';

import { isDead } from '@lotr/characters';
import { worldGetMapAndState, worldMapStateGetForCharacter } from '@lotr/world';
import { DefaultAIBehavior } from './default';
import {
  messageSendBannerToMap,
  messageSendBannerToPlayer,
  messageSendToMap,
} from '@lotr/messages';
import { effectAdd, effectRemoveByName } from '@lotr/effects-engine';
import { agroAdd } from '@lotr/core';

export class InsaneRanataAIBehavior extends DefaultAIBehavior {
  private spawnTicks: boolean[] = [];
  private agroTicks: boolean[] = [];
  private insanes: INPC[] = [];

  public get livingInsanes(): INPC[] {
    return this.insanes.filter((ac: INPC) => !isDead(ac)).filter(Boolean);
  }

  override mechanicTick(): void {
    const npc = this.npc;

    for (let i = 1; i < 20; i++) {
      if (
        npc.hp.current < npc.hp.maximum * ((i * 5) / 100) &&
        !this.spawnTicks[i]
      ) {
        this.spawnTicks[i] = true;
        this.spawnInsanes();
      }
    }

    for (let i = 1; i < 10; i++) {
      if (
        npc.hp.current < npc.hp.maximum * ((i * 10) / 100) &&
        !this.agroTicks[i]
      ) {
        this.agroTicks[i] = true;
        this.fixateOnRandom();
      }
    }

    if (hasEffect(npc, 'Invulnerable') && this.livingInsanes.length === 0) {
      effectRemoveByName(npc, 'Invulnerable');
    }
  }

  override damageTaken(): void {}

  override death(): void {
    const npc = this.npc;

    messageSendToMap(npc.map, {
      from: npc.name,
      message: 'No! Not like this! I have so many more experiments!',
    });
    messageSendToMap(npc.map, {
      message: 'You hear a lock click in the distance.',
    });

    const chestDoor = worldGetMapAndState(npc.map).map?.findInteractableByName(
      'Chest Door',
    );
    chestDoor.properties.requireLockpick = false;
  }

  private fixateOnRandom() {
    const npc = this.npc;

    this.resetAgro(true);

    const hostiles =
      worldMapStateGetForCharacter(npc)?.getAllHostilesInRange(npc, 4) ?? [];
    if (hostiles.length === 0) {
      messageSendToMap(npc.map, {
        from: npc.name,
        message: 'Oh? Have you all run away? Do not anger me!',
      });
      return;
    }

    const target = sample(hostiles) as ICharacter;
    agroAdd(npc, target, 100000);

    messageSendToMap(npc.map, {
      from: npc.name,
      message: `Gwahahaha, ${target.name}, you are my next target!`,
    });
    messageSendBannerToPlayer(target, {
      message: "You're Ranata's next target!",
    });
  }

  private spawnInsanes() {
    const npc = this.npc;

    effectAdd(npc, npc, 'Invulnerable');
    messageSendToMap(npc.map, {
      from: npc.name,
      message: 'Gwahahaha, come forth, my experiments!',
    });

    messageSendBannerToMap(npc.map, {
      message: 'Kill the experiments to make Ranata vulnerable!',
    });

    const spawner = worldGetMapAndState(npc.map).state?.getNPCSpawnerByName(
      'Insane Spawner',
    );
    for (let i = 0; i < 5; i++) {
      const ins = spawner?.forceSpawnNPC();
      if (ins) {
        this.insanes.push(ins);
      }
    }
  }
}
