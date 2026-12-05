import type { IAccount } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import { lobbyAddUser, lobbyRemoveUser, lobbyUserCount } from './lobbystate';

const account = (username: string) =>
  ({ username, discordTag: `${username}-tag` }) as IAccount;

describe('lobbyAddUser', () => {
  it('counts a new user once', () => {
    const before = lobbyUserCount();
    lobbyAddUser('Alpha', account('Alpha'));

    expect(lobbyUserCount()).toBe(before + 1);

    lobbyRemoveUser('Alpha');
    expect(lobbyUserCount()).toBe(before);
  });

  it('does not count a second login for the same account', () => {
    const before = lobbyUserCount();
    lobbyAddUser('Beta', account('Beta'));
    lobbyAddUser('Beta', account('Beta'));

    expect(lobbyUserCount()).toBe(before + 1);

    lobbyRemoveUser('Beta');
    expect(lobbyUserCount()).toBe(before);
  });
});
