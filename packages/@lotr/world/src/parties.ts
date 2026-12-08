import type { IParty, IPartyMember, IPlayer } from '@lotr/interfaces';
import {
  distanceFrom,
  getMultiplierBasedOnLevelDifference,
  getMultiplierBasedOnPartySize,
} from '@lotr/shared';
import { worldPlayerGet } from './worldstate';

const parties: Record<string, IParty> = {};
const partyMembers: Record<string, IPartyMember> = {};

export function worldPartyAdd(party: IParty): void {
  parties[party.name] = party;
}

export function worldPartyRemove(party: IParty): void {
  delete parties[party.name];
}

export function worldPartyGet(partyName: string): IParty | undefined {
  return parties[partyName];
}

export function worldPartyNames(): string[] {
  return Object.keys(parties);
}

export function worldPartyMemberAdd(member: IPartyMember): void {
  partyMembers[member.username] = member;
}

export function worldPartyMemberRemove(member: IPartyMember): void {
  delete partyMembers[member.username];
}

export function worldPartyMemberGet(
  username: string,
): IPartyMember | undefined {
  return partyMembers[username];
}

export function worldPartyMemberUsernames(): string[] {
  return Object.keys(partyMembers);
}

export function worldPartyMembersInRange(player: IPlayer): IPlayer[] {
  const partyMember = worldPartyMemberGet(player.username);
  if (!partyMember) return [];

  const party = worldPartyGet(partyMember.partyName);
  if (!party) return [];

  return party.members
    .map((partyMemberUsername) => worldPlayerGet(partyMemberUsername))
    .filter((partyPlayer) => {
      if (!partyPlayer) return false;
      if (player.map !== partyPlayer.map) return false;
      if (player.username === partyPlayer.username) return false;

      return distanceFrom(player, partyPlayer) < 7;
    }) as IPlayer[];
}

export function worldPartyIsInParty(player: IPlayer): boolean {
  return !!worldPartyMemberGet(player.username);
}

export function worldPartyIsInSameParty(
  player: IPlayer,
  otherPlayer: IPlayer,
): boolean {
  const left = worldPartyMemberGet(player.username);
  const right = worldPartyMemberGet(otherPlayer.username);

  return !!(left && right && left.partyName === right.partyName);
}

export function worldPartyIsLeader(player: IPlayer): boolean {
  const partyMember = worldPartyMemberGet(player.username);
  if (!partyMember) return false;

  const party = worldPartyGet(partyMember.partyName);
  if (!party) return false;

  return party.members[0] === player.username;
}

export function worldPartyNameOf(player: IPlayer): string {
  const partyMember = worldPartyMemberGet(player.username);
  if (!partyMember) return '';

  return partyMember.partyName;
}

export function worldPartyMemberFromPlayer(
  player: IPlayer,
  partyName: string,
): IPartyMember {
  return {
    baseClass: player.baseClass,
    hpPercent: player.hp.current / player.hp.maximum,
    mpPercent: player.mp.current / player.mp.maximum,
    level: player.level,
    map: player.map,
    name: player.name,
    partyName,
    username: player.username,
    x: player.x,
    y: player.y,
    z: player.z,
  };
}

export function worldPartyCreate(leader: IPlayer, partyName: string): void {
  const party: IParty = {
    name: partyName,
    members: [leader.username],
    highestLevel: leader.level,
    lowestLevel: leader.level,
    levelDifference: 0,
  };

  const leaderMember = worldPartyMemberFromPlayer(leader, partyName);
  leader.partyName = partyName;

  worldPartyAdd(party);
  worldPartyMemberAdd(leaderMember);
}

export function worldPartyGiveLeader(newLeader: IPlayer): void {
  const partyMember = worldPartyMemberGet(newLeader.username);
  if (!partyMember) return;

  const party = worldPartyGet(partyMember.partyName);
  if (!party) return;

  party.members = party.members.filter((x) => x !== newLeader.username);
  party.members.unshift(newLeader.username);
}

export function worldPartyXPMultiplier(player: IPlayer): number {
  const partyMember = worldPartyMemberGet(player.username);
  if (!partyMember) return 1;

  const party = worldPartyGet(partyMember.partyName);
  if (!party) return 1;

  return (
    getMultiplierBasedOnLevelDifference(party.levelDifference) *
    getMultiplierBasedOnPartySize(party.members.length)
  );
}

export function worldPartyRecalculateLevels(party: IParty): void {
  const partyLevels = party.members.map(
    (x) => worldPartyMemberGet(x)?.level ?? 1,
  );

  party.lowestLevel = Math.min(...partyLevels);
  party.highestLevel = Math.max(...partyLevels);
  party.levelDifference = party.highestLevel - party.lowestLevel;
}
