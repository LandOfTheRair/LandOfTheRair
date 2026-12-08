import type { IPlayer } from '@lotr/interfaces';
import { visibilityCalculateFOV } from '@lotr/visibility';
import { transmissionFOVPatchSend } from '@lotr/transmission';

// specifically calculate fov for players and update it afterwards
export function playerFOVCalculate(player: IPlayer, sendFOV = true): void {
  visibilityCalculateFOV(player);

  if (sendFOV) {
    transmissionFOVPatchSend(player);
  }
}
