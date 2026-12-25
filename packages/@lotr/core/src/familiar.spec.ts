import type { IPlayer } from '@lotr/interfaces';
import { GameServerResponse, LearnedSpell } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { familiarOptionsFor, familiarsShow } from './familiar';

const f = vi.hoisted(() => ({ log: [] as unknown[] }));

vi.mock('@lotr/characters', () => ({
  hasLearned: (c: IPlayer, spell: string) => !!c.learnedSpells[spell],
}));
vi.mock('@lotr/messages', () => ({
  messageSendLogToPlayer: (_: unknown, msg: { message: string }) =>
    f.log.push(`log:${msg.message}`),
}));
vi.mock('@lotr/transmission', () => ({
  transmissionSendResponseToAccount: (
    username: string,
    type: GameServerResponse,
    data: unknown,
  ) => f.log.push({ username, type, data }),
}));

const makePlayer = (learnedSpells: Record<string, LearnedSpell> = {}) =>
  ({ username: 'bob', learnedSpells }) as unknown as IPlayer;

beforeEach(() => {
  f.log = [];
});

describe('familiarOptionsFor', () => {
  it('lists only learned familiars, however they were learned', () => {
    const player = makePlayer({
      findfamiliarbear: LearnedSpell.FromTraits,
      findfamiliarshadowclones: LearnedSpell.FromItem,
      findfamiliarwolf: LearnedSpell.Unlearned,
      findfamiliar: LearnedSpell.FromTraits,
      teleport: LearnedSpell.FromTraits,
    });

    expect(familiarOptionsFor(player)).toEqual([
      { text: 'Bear', action: 'findfamiliar bear' },
      { text: 'Shadowclones', action: 'findfamiliar shadowclones' },
    ]);
  });

  it('handles a player with no learned spells', () => {
    expect(familiarOptionsFor(makePlayer())).toEqual([]);
    expect(
      familiarOptionsFor({ username: 'bob' } as unknown as IPlayer),
    ).toEqual([]);
  });
});

describe('familiarsShow', () => {
  it('tells the player when no familiars are known', () => {
    familiarsShow(makePlayer({ teleport: LearnedSpell.FromTraits }));
    expect(f.log).toEqual(['log:You do not know how to summon any familiars.']);
  });

  it('sends a dialog with the known familiars', () => {
    familiarsShow(makePlayer({ findfamiliarbear: LearnedSpell.FromTraits }));
    expect(f.log).toEqual([
      {
        username: 'bob',
        type: GameServerResponse.DialogChat,
        data: {
          message: 'Summon which familiar?',
          displayTitle: 'Find Familiar',
          options: [
            { text: 'None', action: 'noop' },
            { text: 'Bear', action: 'findfamiliar bear' },
          ],
        },
      },
    ]);
  });
});
