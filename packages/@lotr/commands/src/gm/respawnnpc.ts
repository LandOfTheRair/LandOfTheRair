import { MacroCommand, worldGetMapAndState } from '@lotr/core';
import { castArray, isString } from 'lodash';
import type { IMacroCommandArgs, IPlayer, Rollable } from '@lotr/interfaces';

export class GMRespawnNPC extends MacroCommand {
  override aliases = ['@respawn'];
  override isGMCommand = true;
  override canBeInstant = false;
  override canBeFast = false;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const respawnish = args.stringArgs;

    if (!respawnish) {
      this.sendMessage(player, 'You need to specify a name to respawn.');
      return;
    }

    const mapState = worldGetMapAndState(player.map)?.state;
    if (!mapState) return;

    let didRespawn = false;

    const spawners = mapState.allSpawners;
    spawners.forEach((s) => {
      const npcIds: (Rollable | string)[] = s.allPossibleNPCSpawnsById;
      const npcsById = npcIds.filter((f) => {
        const npcId: string | undefined = isString(f) ? f : f.result;
        return npcId?.toLowerCase().includes(respawnish.toLowerCase());
      });

      const npcs = s.allPossibleNPCSpawns.filter((f) =>
        castArray(f.name ?? []).some((name) =>
          name.toLowerCase().includes(respawnish.toLowerCase()),
        ),
      );

      if (npcsById.length > 0) {
        didRespawn = true;

        s.forceSpawnNPC();
      }

      if (npcs.length > 0) {
        didRespawn = true;
        npcs.forEach((n) => {
          const activeNPC = s.allNPCS.find(
            (sn) =>
              castArray(n.name ?? []).includes(sn.name) && sn.hp.current > 0,
          );

          if (activeNPC) {
            this.sendMessage(
              player,
              `Could not respawn NPC at ${n.x},${n.y} - it isn't dead.`,
            );
            return;
          }

          this.sendMessage(player, `Force-respawning NPC at ${n.x},${n.y}.`);

          s.forceSpawnNPC({
            npcDef: n,
          });
        });
      }
    });

    if (!didRespawn) {
      this.sendMessage(player, `Could not find any NPCs to respawn.`);
    }
  }
}
