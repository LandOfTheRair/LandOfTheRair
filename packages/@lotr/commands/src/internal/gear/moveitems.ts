import { MacroCommand, worldGetMapAndState } from '@lotr/core';
import { characterRecalculateEverything } from '@lotr/equipment';
import type { IMacroCommandArgs, IPlayer } from '@lotr/interfaces';
import { itemMove } from './moves/move';

const origins = [
  'R', // right hand
  'L', // left hand
  'E', // equipment
  'B', // belt
  'S', // sack
  'D', // demimagicpouch
  'C', // coin
  'G', // ground
  'M', // merchant
  'O', // obtainagain (buyback)
  'W', // wardrobe (locker)
  'K', // kollection (materials)
];

const validDestinations: Record<string, string[]> = {
  E: ['B', 'S', 'L', 'R', 'G', 'W', 'D'],
  B: ['L', 'R', 'S', 'E', 'G', 'M', 'W', 'D'],
  S: ['L', 'R', 'B', 'E', 'G', 'M', 'W', 'K', 'D'],
  L: ['R', 'E', 'B', 'S', 'G', 'M', 'W', 'K', 'D'],
  R: ['L', 'E', 'B', 'S', 'G', 'M', 'W', 'K', 'D'],
  C: ['R', 'L', 'G'],
  G: ['R', 'L', 'E', 'B', 'S', 'W', 'K', 'D'],
  M: ['R', 'L', 'B', 'S', 'D'],
  O: ['R', 'L', 'B', 'S', 'D'],
  W: ['R', 'L', 'B', 'S', 'E', 'G', 'D'],
  K: ['R', 'L', 'S', 'G', 'D'],
  D: ['R', 'L', 'S', 'B', 'G', 'E', 'W', 'M', 'K'],
};

const needsSourceSlot = ['G', 'M', 'O', 'W', 'K'];

const allAliases = origins.flatMap((o) =>
  validDestinations[o]!.map((sub) => `${o}t${sub}`),
);

type SlotFlags = Record<string, boolean>;

export class MoveItems extends MacroCommand {
  override aliases = allAliases;
  override canBeFast = true;
  override canBeInstant = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    const [src, dest] = args.calledAlias.split(' ')[0]!.split('t') as [
      string,
      string,
    ];

    if (!origins.includes(src)) {
      return this.sendMessage(player, 'Invalid item move origin.');
    }

    const [srcSlot, destSlot] = args.arrayArgs as [string, string];
    const notify = (message: string) => this.sendMessage(player, message);

    if (
      !validDestinations[src]!.includes(dest) ||
      (!srcSlot && needsSourceSlot.includes(src))
    ) {
      notify('Invalid item move destination.');
    } else {
      const { game } = this;
      itemMove({ game, player, src, srcSlot, dest, destSlot, notify });
    }

    this.doPostChecks(player, src, dest);
  }

  private doPostChecks(
    player: IPlayer,
    srcSlot: string,
    destSlot: string,
  ): void {
    const updatePlayerSlots: SlotFlags = { E: true, L: true, R: true };
    const updateGroundSlots: SlotFlags = { G: true };
    const updateEquipmentSlots: SlotFlags = { R: true, L: true, E: true };

    const state = worldGetMapAndState(player.map)?.state;
    if (!state) return;

    if (updatePlayerSlots[srcSlot] || updatePlayerSlots[destSlot]) {
      state.triggerPlayerUpdateInRadius(player.x, player.y);
    }
    if (updateGroundSlots[srcSlot] || updateGroundSlots[destSlot]) {
      state.triggerGroundUpdateInRadius(player.x, player.y);
    }

    if (updateEquipmentSlots[srcSlot] || updateEquipmentSlots[destSlot]) {
      characterRecalculateEverything(player);
    }
  }
}
