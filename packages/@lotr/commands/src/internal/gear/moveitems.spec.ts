import type { IPlayer, IServerGame } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MoveItems } from './moveitems';

const makePlayer = () =>
  ({
    name: 'Hero',
    items: { buyback: [], equipment: {} },
    lockers: { lockers: { bank: { items: [] } } },
    accountLockers: { lockers: {} },
  }) as unknown as IPlayer;

const moveItems = new MoveItems({} as IServerGame);
const sendMessage = vi.spyOn(
  moveItems as unknown as { sendMessage: (p: IPlayer, m: string) => void },
  'sendMessage',
);

beforeEach(() => {
  sendMessage.mockReset();
});

describe('MoveItems from an empty slot', () => {
  it('refuses a buyback move', () => {
    const player = makePlayer();
    moveItems.handleO(player, 'R', 'O:0', '');
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith(
      player,
      "You don't have an item there!",
    );
    expect(player.items.equipment).toEqual({});
  });

  it('refuses a locker move', () => {
    const player = makePlayer();
    moveItems.handleW(player, 'R', 'W:bank:0', '');
    expect(sendMessage).toHaveBeenCalledExactlyOnceWith(
      player,
      "You don't have an item there!",
    );
    expect(player.items.equipment).toEqual({});
  });
});
