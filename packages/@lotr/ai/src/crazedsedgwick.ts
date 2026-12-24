import { isDead } from '@lotr/characters';
import { DamageClass } from '@lotr/interfaces';
import { worldGetMapAndState, worldPlayersInMap } from '@lotr/world';
import { thresholdsCross } from '@lotr/shared';
import { DefaultAIBehavior } from './default';
import {
  messageSendBannerToMap,
  messageSendSimple,
  messageSendToMap,
} from '@lotr/messages';
import { combatMagicalAttack } from '@lotr/core';

export class CrazedSedgwickAIBehavior extends DefaultAIBehavior {
  private blastMarks: boolean[] = [];

  private blast() {
    const npc = this.npc;

    const msgObject = {
      from: npc.name,
      message: 'HIYAAAAAAAAAH! Take THIS!',
      subClass: 'chatter',
    };
    messageSendToMap(npc.map, msgObject);

    messageSendBannerToMap(npc.map, {
      message: 'Stand on the shield plate!',
    });

    setTimeout(() => {
      if (isDead(npc)) return;

      const players = worldPlayersInMap(npc.map);
      players.forEach((p) => {
        if (p.x === 21 && p.y === 6) {
          messageSendSimple(
            p,
            "_A magical barrier protects you from Sedgwick's magic!_",
          );
          return;
        }

        combatMagicalAttack(this.game, npc, p, {
          damage: 1500,
          damageClass: DamageClass.Energy,
          atkMsg: 'You blast %0 with energy!',
          defMsg: '%0 blasted you with a wave of energy!',
        });
      });
    }, 5000);
  }

  override mechanicTick(): void {
    const npc = this.npc;
    const hpPercent = (npc.hp.current / npc.hp.maximum) * 100;

    // back at full health means the last fight is over, so the next one gets every blast
    if (hpPercent >= 100) this.blastMarks = [];

    if (thresholdsCross(this.blastMarks, 25, hpPercent)) {
      setTimeout(() => this.blast(), 3000);
    }
  }

  override damageTaken(): void {}

  override death(): void {
    const npc = this.npc;

    messageSendToMap(npc.map, {
      from: npc.name,
      message: 'CURSE YOU!',
    });
    messageSendToMap(npc.map, {
      message: 'You hear a lock click in the distance.',
    });

    const chestDoor = worldGetMapAndState(npc.map).map?.findInteractableByName(
      'Chest Door',
    );
    chestDoor.properties.requireLockpick = false;
  }
}
