import type { IMacroCommandArgs, IPlayer, IServerGame } from '@lotr/interfaces';
import { Allegiance } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GMAllegiance } from './allegiance';

const command = new GMAllegiance({} as IServerGame);
const sendMessage = vi.spyOn(
  command as unknown as { sendMessage: (p: IPlayer, m: string) => void },
  'sendMessage',
);

const setAllegiance = (stringArgs: string) => {
  const player = { allegiance: Allegiance.None } as IPlayer;
  command.execute(player, { stringArgs } as IMacroCommandArgs);
  return player.allegiance;
};

beforeEach(() => {
  sendMessage.mockReset();
});

describe('GMAllegiance', () => {
  it('sets a valid allegiance', () => {
    expect(setAllegiance('Pirates')).toBe(Allegiance.Pirates);
  });

  it.each(['constructor', 'toString', '__proto__', 'pirates'])(
    'rejects %s',
    (input) => {
      expect(setAllegiance(input)).toBe(Allegiance.None);
      expect(sendMessage).toHaveBeenCalledWith(
        expect.anything(),
        'That is not a valid allegiance.',
      );
    },
  );
});
