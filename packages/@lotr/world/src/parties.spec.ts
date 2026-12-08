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
