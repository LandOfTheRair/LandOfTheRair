import type { IPlayer, IPlayerState } from '@lotr/interfaces';

const playerStates: Record<string, IPlayerState> = {};

export function worldPlayerStateGet(player: IPlayer): IPlayerState | undefined {
  return playerStates?.[player?.username];
}

export function worldPlayerStateSet(
  username: string,
  state: IPlayerState,
): void {
  playerStates[username] = state;
}

export function worldPlayerStateRemove(username: string): void {
  delete playerStates[username];
}
