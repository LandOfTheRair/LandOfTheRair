import type {
  ICharacter,
  IMapScript,
  INPC,
  IServerGame,
} from '@lotr/interfaces';
import { ItemSlot } from '@lotr/interfaces';
import { messageSendSimple } from '@lotr/messages';
import { effectAdd } from '@lotr/effects-engine';
import { worldGetMapAndState } from '@lotr/world';
import { commandRegistryGet } from '../commandregistry';
import { npcDieFake } from '../npcdeath';

export class RisanMinesScript implements IMapScript {
  readonly name = 'RisanMines';

  private ventCooldowns: Record<string, number> = {};

  setup() {}

  events() {}

  handleEvent(
    game: IServerGame,
    event: string,
    { trigger }: { trigger: ICharacter },
  ) {
    if (event === 'on:crazedmist') {
      if (this.ventCooldowns[trigger.x + ' ' + trigger.y]! > Date.now()) return;

      this.ventCooldowns[trigger.x + ' ' + trigger.y] = Date.now() + 5000;

      messageSendSimple(trigger, 'You feel a rush of heat!');

      commandRegistryGet('FireMist').use(
        trigger,
        trigger,
        {
          overrideEffect: { range: 1, name: 'FireMist', potency: 350 },
        },
        { x: trigger.x, y: trigger.y, map: trigger.map },
      );

      worldGetMapAndState('RisanMines')
        .state?.getAllInRange(trigger, 1, [], false)
        .forEach((creature) => {
          this.applyDebuff(game, creature);

          if ((creature as INPC).npcId === 'Risan Miner') {
            this.transformMiner(game, creature as INPC);
          }
        });
    }
  }

  private applyDebuff(game: IServerGame, char: ICharacter) {
    effectAdd(char, '', 'MinerFever');
  }

  private transformMiner(game: IServerGame, npc: INPC) {
    npcDieFake(npc);
    worldGetMapAndState('RisanMines')
      .state?.getNPCSpawner(npc.uuid)
      ?.forceSpawnNPC({
        npcId: 'Risan Crazed Miner',
        spawnLoc: { x: npc.x, y: npc.y },
        createCallback: (spawned) => {
          spawned.items.equipment[ItemSlot.LeftHand] =
            npc.items.equipment[ItemSlot.LeftHand];
          spawned.items.equipment[ItemSlot.RightHand] =
            npc.items.equipment[ItemSlot.RightHand];
        },
      });
  }
}
