import { describe, expect, it } from 'vitest';
import { lobbyAccountIsBusy, lobbyAccountRunExclusive } from './accountbusy';

describe('lobbyAccountRunExclusive', () => {
  it('refuses a second run for the same account until the first ends', async () => {
    let finish!: (value: string) => void;
    const first = lobbyAccountRunExclusive(
      'bob',
      () => new Promise<string>((resolve) => (finish = resolve)),
    );

    expect(lobbyAccountIsBusy('bob')).toBe(true);
    expect(await lobbyAccountRunExclusive('bob', async () => 'b')).toBe(
      undefined,
    );
    expect(await lobbyAccountRunExclusive('amy', async () => 'c')).toBe('c');

    finish('a');
    expect(await first).toBe('a');
    expect(lobbyAccountIsBusy('bob')).toBe(false);
    expect(await lobbyAccountRunExclusive('bob', async () => 'd')).toBe('d');
  });

  it('frees the account when the run fails', async () => {
    const failing = lobbyAccountRunExclusive('bob', async () => {
      throw new Error('nope');
    });

    await expect(failing).rejects.toThrow('nope');
    expect(lobbyAccountIsBusy('bob')).toBe(false);
  });
});
