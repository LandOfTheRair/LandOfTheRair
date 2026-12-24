import { describe, expect, it } from 'vitest';
import {
  lobbyAccountIsBusy,
  lobbyAccountRunExclusive,
  lobbyAccountWorkSettled,
  lobbyAccountWorkTrack,
} from './accountbusy';

const deferred = () => {
  let resolve!: () => void;
  let reject!: (e: Error) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const settledFlag = (username: string) => {
  const flag = { done: false };
  lobbyAccountWorkSettled(username).then(() => (flag.done = true));
  return flag;
};

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('lobbyAccountWorkSettled', () => {
  it('resolves at once with nothing tracked', async () => {
    await lobbyAccountWorkSettled('nobody');
  });

  it('waits for every tracked piece of work, failed or not', async () => {
    const first = deferred();
    const second = deferred();
    first.promise.catch(() => undefined);
    lobbyAccountWorkTrack('bob', first.promise);
    lobbyAccountWorkTrack('bob', second.promise);
    const bob = settledFlag('bob');
    const amy = settledFlag('amy');

    first.reject(new Error('save failed'));
    await flush();
    expect(amy.done).toBe(true);
    expect(bob.done).toBe(false);

    second.resolve();
    await flush();
    expect(bob.done).toBe(true);
  });

  it('waits for work tracked while it was waiting', async () => {
    const first = deferred();
    const second = deferred();
    lobbyAccountWorkTrack('bob', first.promise);
    const bob = settledFlag('bob');
    first.promise.then(() => lobbyAccountWorkTrack('bob', second.promise));

    first.resolve();
    await flush();
    expect(bob.done).toBe(false);

    second.resolve();
    await flush();
    expect(bob.done).toBe(true);
  });

  it('holds an exclusive run until tracked work is done', async () => {
    const save = deferred();
    const order: string[] = [];
    lobbyAccountWorkTrack('bob', save.promise);
    const running = lobbyAccountRunExclusive('bob', async () => {
      order.push('run');
    });

    await flush();
    expect(order).toEqual([]);

    order.push('saved');
    save.resolve();
    await running;
    expect(order).toEqual(['saved', 'run']);
  });

  it('waits for work tracked right after an exclusive run', async () => {
    const save = deferred();
    const join = async () => {
      await lobbyAccountRunExclusive('bob', async () => undefined);
      lobbyAccountWorkTrack('bob', save.promise);
    };
    const joining = join();
    const bob = settledFlag('bob');

    await joining;
    await flush();
    expect(bob.done).toBe(false);

    save.resolve();
    await flush();
    expect(bob.done).toBe(true);
  });

  it('waits for an exclusive run', async () => {
    const run = deferred();
    const running = lobbyAccountRunExclusive('bob', () => run.promise);
    const bob = settledFlag('bob');

    await flush();
    expect(bob.done).toBe(false);

    run.resolve();
    await running;
    await flush();
    expect(bob.done).toBe(true);
  });
});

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
