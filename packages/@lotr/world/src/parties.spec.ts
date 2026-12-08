import type { IParty, IPartyMember, IPlayer } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import {
  worldPartyAdd,
  worldPartyGet,
  worldPartyMemberAdd,
  worldPartyMemberGet,
  worldPartyMemberRemove,
  worldPartyMembersInRange,
  worldPartyMemberUsernames,
  worldPartyNames,
  worldPartyRemove,
  worldPartyCreate,
  worldPartyGiveLeader,
  worldPartyIsInParty,
  worldPartyIsInSameParty,
  worldPartyIsLeader,
  worldPartyMemberFromPlayer,
  worldPartyNameOf,
  worldPartyRecalculateLevels,
  worldPartyXPMultiplier,
} from './parties';
import { worldPlayerAdd } from './worldstate';

const player = (username: string, x: number, map = 'Town') => {
  const p = { username, x, y: 0, map } as IPlayer;
  worldPlayerAdd(p);
  return p;
};

const member = (username: string, partyName = 'Crew') =>
  ({ username, partyName }) as IPartyMember;

describe('world party registries', () => {
  it('adds, finds and removes parties and members', () => {
    const party = { name: 'Solo', members: ['s'] } as IParty;
    worldPartyAdd(party);
    worldPartyMemberAdd(member('s', 'Solo'));

    expect(worldPartyGet('Solo')).toBe(party);
    expect(worldPartyNames()).toContain('Solo');
    expect(worldPartyMemberGet('s')?.partyName).toBe('Solo');
    expect(worldPartyMemberUsernames()).toContain('s');

    worldPartyRemove(party);
    worldPartyMemberRemove(member('s'));
    expect(worldPartyGet('Solo')).toBeUndefined();
    expect(worldPartyMemberGet('s')).toBeUndefined();
  });

  it('finds other online members on the same map within 7 tiles', () => {
    const me = player('me', 0);
    const near = player('near', 6);
    player('far', 7);
    player('away', 1, 'Cave');
    worldPartyAdd({
      name: 'Crew',
      members: ['me', 'near', 'far', 'away', 'offline'],
    } as IParty);
    ['me', 'near', 'far', 'away'].forEach((u) =>
      worldPartyMemberAdd(member(u)),
    );

    expect(worldPartyMembersInRange(me)).toEqual([near]);
    expect(worldPartyMembersInRange(player('loner', 0))).toEqual([]);
  });
});

const hero = (username: string, level: number) =>
  ({
    username,
    name: username.toUpperCase(),
    level,
    baseClass: 'Warrior',
    hp: { current: 50, maximum: 100 },
    mp: { current: 10, maximum: 40 },
    map: 'Town',
    x: 1,
    y: 2,
    z: 3,
  }) as unknown as IPlayer;

describe('world party queries', () => {
  it('formats a player as a party member', () => {
    expect(worldPartyMemberFromPlayer(hero('fmt', 4), 'P')).toEqual({
      baseClass: 'Warrior',
      hpPercent: 0.5,
      mpPercent: 0.25,
      level: 4,
      map: 'Town',
      name: 'FMT',
      partyName: 'P',
      username: 'fmt',
      x: 1,
      y: 2,
      z: 3,
    });
  });

  it('creates a party led by its creator and answers membership questions', () => {
    const lead = hero('lead', 10);
    const other = hero('other', 30);
    const outsider = hero('outsider', 1);
    worldPartyCreate(lead, 'Band');
    worldPartyCreate(other, 'Rivals');

    expect(lead.partyName).toBe('Band');
    expect(worldPartyGet('Band')).toEqual({
      name: 'Band',
      members: ['lead'],
      highestLevel: 10,
      lowestLevel: 10,
      levelDifference: 0,
    });
    expect(worldPartyIsInParty(lead)).toBe(true);
    expect(worldPartyIsInParty(outsider)).toBe(false);
    expect(worldPartyIsLeader(lead)).toBe(true);
    expect(worldPartyIsLeader(outsider)).toBe(false);
    expect(worldPartyNameOf(lead)).toBe('Band');
    expect(worldPartyNameOf(outsider)).toBe('');
    expect(worldPartyIsInSameParty(lead, other)).toBe(false);
    expect(worldPartyIsInSameParty(lead, outsider)).toBe(false);

    const second = hero('second', 1);
    worldPartyGet('Band')!.members.push('second');
    worldPartyMemberAdd(worldPartyMemberFromPlayer(second, 'Band'));
    expect(worldPartyIsInSameParty(lead, second)).toBe(true);
    expect(worldPartyIsLeader(second)).toBe(false);

    worldPartyGiveLeader(second);
    expect(worldPartyGet('Band')!.members).toEqual(['second', 'lead']);
    expect(worldPartyIsLeader(second)).toBe(true);
    worldPartyGiveLeader(outsider);
  });

  it('recalculates levels and scales xp by spread and size', () => {
    const a = hero('xa', 5);
    worldPartyCreate(a, 'Xp');
    const party = worldPartyGet('Xp')!;
    ['xb', 'xc', 'xd', 'xe'].forEach((u, i) => {
      party.members.push(u);
      worldPartyMemberAdd(worldPartyMemberFromPlayer(hero(u, 5 + i * 4), 'Xp'));
    });
    party.members.push('ghost');

    worldPartyRecalculateLevels(party);
    expect(party.lowestLevel).toBe(1);
    expect(party.highestLevel).toBe(17);
    expect(party.levelDifference).toBe(16);

    expect(worldPartyXPMultiplier(a)).toBeCloseTo(0.25 * 0.6);
    expect(worldPartyXPMultiplier(hero('solo', 1))).toBe(1);
  });
});
