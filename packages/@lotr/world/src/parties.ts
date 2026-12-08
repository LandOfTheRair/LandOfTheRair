import type { IParty, IPartyMember, IPlayer } from '@lotr/interfaces';
import { distanceFrom } from '@lotr/shared';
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
