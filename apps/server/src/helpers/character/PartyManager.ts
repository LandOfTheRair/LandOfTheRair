import { wsSendToSocket } from '@lotr/core';
import type { IParty, IPartyMember } from '@lotr/interfaces';
import { GameAction } from '@lotr/interfaces';
import { Injectable } from 'injection-js';
import { BaseService } from '../../models/BaseService';
import {
  worldPartyGet,
  worldPartyMemberAdd,
  worldPartyMemberGet,
  worldPartyMemberRemove,
  worldPartyMemberUsernames,
  worldPartyNames,
  worldPartyRemove,
  worldPlayerGet,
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
      this.game.partyHelper.recalculatePartyLevels(party);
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
      this.game.partyHelper.reformatAsPartyMember(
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
}
