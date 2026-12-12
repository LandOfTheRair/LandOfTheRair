import type { IPlayer } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { lockerOpen } from './locker';

const l = vi.hoisted(() => ({
  sent: [] as unknown[],
  shared: false,
}));

vi.mock('@lotr/premium', () => ({
  premiumHasSharedLocker: () => l.shared,
}));
vi.mock('@lotr/transmission', () => ({
  wsSendToSocket: (username: string, data: unknown) =>
    l.sent.push({ username, data }),
}));

const makePlayer = (lockers?: Record<string, unknown>) =>
  ({
    username: 'bob',
    lockers: { lockers },
    accountLockers: { lockers: { Shared1: {}, Shared2: {} } },
  }) as unknown as IPlayer;

beforeEach(() => {
  l.sent = [];
  l.shared = false;
});

describe('lockerOpen', () => {
  it('creates the locker and sends the sorted list', () => {
    const bob = makePlayer();
    lockerOpen(bob, 'Town');
    expect(bob.lockers.lockers).toEqual({ Town: { items: [] } });
    expect(l.sent).toEqual([
      {
        username: 'bob',
        data: {
          action: GameAction.LockerActionShow,
          lockerName: 'Town',
          showLockers: ['Materials', 'Town'],
          playerLockers: bob.lockers.lockers,
          accountLockers: bob.accountLockers.lockers,
        },
      },
    ]);
  });

  it('keeps an existing locker and drops ids with spaces', () => {
    const town = { items: [{ uuid: 'a' }] };
    const bob = makePlayer({ Town: town, 'Bad Id': {}, Cave: {} });
    lockerOpen(bob, 'Town');
    expect(bob.lockers.lockers).toEqual({ Town: town, Cave: {} });
    expect(bob.lockers.lockers['Town']).toBe(town);
    expect((l.sent[0] as any).data.showLockers).toEqual([
      'Materials',
      'Cave',
      'Town',
    ]);
  });

  it('lists shared lockers first when the player has them', () => {
    l.shared = true;
    lockerOpen(makePlayer({ Cave: {} }), 'Town');
    expect((l.sent[0] as any).data.showLockers).toEqual([
      'Materials',
      'Shared2',
      'Shared1',
      'Cave',
      'Town',
    ]);
  });

  it('refuses to create a shared locker', () => {
    expect(() => lockerOpen(makePlayer({}), 'Shared1')).toThrow(
      'Trying to ensure a shared locker exists',
    );
    expect(l.sent).toEqual([]);
  });
});
