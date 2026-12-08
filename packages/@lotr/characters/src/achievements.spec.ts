import type { IPlayer } from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = vi.hoisted(() => ({
  data: {} as Record<string, any>,
  earnable: new Set<string>(),
  inRange: [] as any[],
  sent: [] as { username: string; data: any }[],
}));

vi.mock('@lotr/content', () => ({
  achievementAll: () => state.data,
  achievementGet: (name: string) => state.data[name],
  achievementHas: (char: IPlayer, name: string) =>
    !!char.achievements.achievements[name],
  achievementHasEarned: (_: IPlayer, ach: any) => state.earnable.has(ach.name),
}));

vi.mock('@lotr/transmission', () => ({
  wsSendToSocket: (username: string, data: any) =>
    state.sent.push({ username, data }),
}));

vi.mock('@lotr/world', () => ({
  worldPartyMembersInRange: () => state.inRange,
}));

import {
  achievementEarn,
  achievementsCheckAll,
  achievementUnearn,
} from './achievements';

const player = (username: string) =>
  ({ username, achievements: { achievements: {} } }) as unknown as IPlayer;

beforeEach(() => {
  state.data = {
    Solo: { name: 'Solo' },
    Shared: { name: 'Shared', shareWithParty: true },
  };
  state.earnable = new Set();
  state.inRange = [];
  state.sent = [];
});

describe('achievementEarn', () => {
  it('records and announces an achievement once', () => {
    const me = player('me');
    achievementEarn(me, 'Solo');
    achievementEarn(me, 'Solo');
    achievementEarn(me, 'Missing');

    expect(Object.keys(me.achievements.achievements)).toEqual(['Solo']);
    expect(state.sent).toEqual([
      {
        username: 'me',
        data: {
          type: GameServerResponse.SendAchievement,
          achievement: state.data.Solo,
        },
      },
    ]);
  });

  it('shares party achievements with members in range', () => {
    const me = player('me');
    const friend = player('friend');
    state.inRange = [friend];

    achievementEarn(me, 'Solo');
    expect(friend.achievements.achievements.Solo).toBeUndefined();

    achievementEarn(me, 'Shared');
    expect(friend.achievements.achievements.Shared).toBeDefined();
  });
});

describe('achievementsCheckAll', () => {
  it('earns only the achievements whose requirements are met', () => {
    const me = player('me');
    state.earnable.add('Shared');
    achievementsCheckAll(me);

    expect(Object.keys(me.achievements.achievements)).toEqual(['Shared']);
  });
});

it('achievementUnearn removes an achievement', () => {
  const me = player('me');
  achievementEarn(me, 'Solo');
  achievementUnearn(me, 'Solo');
  expect(me.achievements.achievements.Solo).toBeUndefined();
});
