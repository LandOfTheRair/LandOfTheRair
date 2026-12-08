import type { IParty, IPartyMember, IPlayer } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import { Injectable } from 'injection-js';
import { BaseService } from '../../models/BaseService';
import { messageSendSimple } from '@lotr/messages';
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
  wsSendToSocket,
} from '@lotr/core';

@Injectable()
export class PartyManager extends BaseService {
  public init() {}

  public tick(timer) {
    const now = Date.now();

    timer.startTimer(`party-${now}`);

    worldPartyMemberUsernames().forEach((memberUsername) => {
      this.updatePartyMember(memberUsername);
    });

    worldPartyNames().forEach((partyName) => {
      const party = worldPartyGet(partyName);
      if (!party) return;

      this.updateParty(party);
      worldPartyRecalculateLevels(party);
    });

    timer.stopTimer(`party-${now}`);
  }

  // send a party update to the whole party
  private updateParty(party: IParty): void {
    const partyMembers = party.members.reduce((prev, cur) => {
      prev[cur] = worldPartyMemberGet(cur);
      return prev;
    }, {});

    party.members.forEach((member) => {
      wsSendToSocket(member, {
        action: GameAction.PartyUpdate,
        party,
        partyMembers,
      });
    });
  }

  // update a party member with their latest
  private updatePartyMember(username: string): void {
    const member = worldPlayerGet(username);
    if (!member) return;

    worldPartyMemberAdd(
      worldPartyMemberFromPlayer(
        member,
        worldPartyMemberGet(username)!.partyName,
      ),
    );
  }

  public removeParty(party: IParty): void {
    worldPartyRemove(party);
    this.game.groundManager.removeGroundsForParties(party.name);
  }

  public removePartyMember(member: IPartyMember): void {
    worldPartyMemberRemove(member);
    wsSendToSocket(member.username, {
      action: GameAction.PartyUpdate,
      party: null,
      partyMembers: null,
    });
  }

  public joinParty(joiner: IPlayer, partyName: string): void {
    const party = worldPartyGet(partyName);
    if (!party) return;

    party.members.push(joiner.username);

    const joinerMember = worldPartyMemberFromPlayer(joiner, partyName);
    worldPartyMemberAdd(joinerMember);

    joiner.partyName = partyName;

    this.partyMessage(party, `${joiner.name} has joined the party.`);

    this.clearAgroForAllPartyMembers(joiner);
    worldPartyRecalculateLevels(party);
  }

  public leaveParty(leaver: IPlayer, sendMessage = true): void {
    const partyMember = worldPartyMemberGet(leaver.username);
    if (!partyMember) return;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return;

    party.members = party.members.filter((x) => x !== leaver.username);
    this.removePartyMember(partyMember);

    leaver.partyName = '';

    if (party.members.length === 0) {
      this.removeParty(party);
    }

    if (sendMessage) {
      this.partyMessage(party, `${leaver.name} left the party.`);
    }

    worldPartyRecalculateLevels(party);
  }

  public kickPartyMember(kicked: IPlayer): void {
    const partyMember = worldPartyMemberGet(kicked.username);
    if (!partyMember) return;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return;

    party.members = party.members.filter((x) => x !== kicked.username);
    this.removePartyMember(partyMember);

    kicked.partyName = '';

    this.partyMessage(party, `${kicked.name} was kicked from the party.`);
    worldPartyRecalculateLevels(party);
  }

  public breakParty(leader: IPlayer): void {
    const partyMember = worldPartyMemberGet(leader.username);
    if (!partyMember) return;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return;

    this.partyMessage(party, `${party.name} was broken up.`);

    party.members.forEach((member) => {
      const playerRef = worldPlayerGet(member);
      if (!playerRef) return;

      this.leaveParty(playerRef, false);
    });
  }

  public partyMessage(party: IParty, message: string): void {
    party.members.forEach((member) => {
      const playerRef = worldPlayerGet(member);
      if (!playerRef) return;

      messageSendSimple(playerRef, message);
    });
  }

  private clearAgroForAllPartyMembers(newJoiner: IPlayer): void {
    const partyMember = worldPartyMemberGet(newJoiner.username);
    if (!partyMember) return;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return;

    party.members.forEach((member) => {
      const playerRef = worldPlayerGet(member);
      if (!playerRef) return;

      this.game.characterHelper.clearAgro(newJoiner, playerRef);
      this.game.characterHelper.clearAgro(playerRef, newJoiner);
    });
  }
}
