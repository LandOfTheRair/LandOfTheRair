import { groundsPartyRemove } from '@lotr/ground';
import type { IParty, IPartyMember, IPlayer } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import { messageSendSimple } from '@lotr/messages';
import { wsSendToSocket } from '@lotr/transmission';
import {
  worldPartyGet,
  worldPartyMemberAdd,
  worldPartyMemberFromPlayer,
  worldPartyMemberGet,
  worldPartyMemberRemove,
  worldPartyMemberUsernames,
  worldPartyNames,
  worldPartyRecalculateLevels,
  worldPartyRemove,
  worldPlayerGet,
} from '@lotr/world';
import type { LoggerTimer } from 'logger-timer';
import { agroClear } from './agro';

// send a party update to the whole party
function partyUpdateSend(party: IParty): void {
  const partyMembers = party.members.reduce(
    (prev, cur) => {
      prev[cur] = worldPartyMemberGet(cur);
      return prev;
    },
    {} as Record<string, IPartyMember | undefined>,
  );

  party.members.forEach((member) => {
    wsSendToSocket(member, {
      action: GameAction.PartyUpdate,
      party,
      partyMembers,
    });
  });
}

// update a party member with their latest
function partyMemberUpdate(username: string): void {
  const member = worldPlayerGet(username);
  if (!member) return;

  worldPartyMemberAdd(
    worldPartyMemberFromPlayer(
      member,
      worldPartyMemberGet(username)!.partyName,
    ),
  );
}

export function partyTick(timer: LoggerTimer) {
  const now = Date.now();

  timer.startTimer(`party-${now}`);

  worldPartyMemberUsernames().forEach((memberUsername) => {
    partyMemberUpdate(memberUsername);
  });

  worldPartyNames().forEach((partyName) => {
    const party = worldPartyGet(partyName);
    if (!party) return;

    partyUpdateSend(party);
    worldPartyRecalculateLevels(party);
  });

  timer.stopTimer(`party-${now}`);
}

function partyRemove(party: IParty): void {
  worldPartyRemove(party);
  groundsPartyRemove(party.name);
}

function partyMemberRemove(member: IPartyMember): void {
  worldPartyMemberRemove(member);
  wsSendToSocket(member.username, {
    action: GameAction.PartyUpdate,
    party: null,
    partyMembers: null,
  });
}

export function partyMessageSend(party: IParty, message: string): void {
  party.members.forEach((member) => {
    const playerRef = worldPlayerGet(member);
    if (!playerRef) return;

    messageSendSimple(playerRef, message);
  });
}

function partyAgroClear(newJoiner: IPlayer): void {
  const partyMember = worldPartyMemberGet(newJoiner.username);
  if (!partyMember) return;

  const party = worldPartyGet(partyMember.partyName);
  if (!party) return;

  party.members.forEach((member) => {
    const playerRef = worldPlayerGet(member);
    if (!playerRef) return;

    agroClear(newJoiner, playerRef);
    agroClear(playerRef, newJoiner);
  });
}

export function partyJoin(joiner: IPlayer, partyName: string): void {
  const party = worldPartyGet(partyName);
  if (!party) return;

  party.members.push(joiner.username);

  const joinerMember = worldPartyMemberFromPlayer(joiner, partyName);
  worldPartyMemberAdd(joinerMember);

  joiner.partyName = partyName;

  partyMessageSend(party, `${joiner.name} has joined the party.`);

  partyAgroClear(joiner);
  worldPartyRecalculateLevels(party);
}

export function partyLeave(leaver: IPlayer, sendMessage = true): void {
  const partyMember = worldPartyMemberGet(leaver.username);
  if (!partyMember) return;

  const party = worldPartyGet(partyMember.partyName);
  if (!party) return;

  party.members = party.members.filter((x) => x !== leaver.username);
  partyMemberRemove(partyMember);

  leaver.partyName = '';

  if (party.members.length === 0) {
    partyRemove(party);
  }

  if (sendMessage) {
    partyMessageSend(party, `${leaver.name} left the party.`);
  }

  worldPartyRecalculateLevels(party);
}

export function partyKick(kicked: IPlayer): void {
  const partyMember = worldPartyMemberGet(kicked.username);
  if (!partyMember) return;

  const party = worldPartyGet(partyMember.partyName);
  if (!party) return;

  party.members = party.members.filter((x) => x !== kicked.username);
  partyMemberRemove(partyMember);

  kicked.partyName = '';

  partyMessageSend(party, `${kicked.name} was kicked from the party.`);
  worldPartyRecalculateLevels(party);
}

export function partyBreak(leader: IPlayer): void {
  const partyMember = worldPartyMemberGet(leader.username);
  if (!partyMember) return;

  const party = worldPartyGet(partyMember.partyName);
  if (!party) return;

  partyMessageSend(party, `${party.name} was broken up.`);

  party.members.forEach((member) => {
    const playerRef = worldPlayerGet(member);
    if (!playerRef) return;

    partyLeave(playerRef, false);
  });
}
