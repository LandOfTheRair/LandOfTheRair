import type { IParty, IPartyMember, IPlayer } from '@lotr/interfaces';
import {
  getMultiplierBasedOnLevelDifference,
  getMultiplierBasedOnPartySize,
} from '@lotr/shared';
import { Injectable } from 'injection-js';
import { BaseService } from '../../models/BaseService';
import { messageSendSimple } from '@lotr/messages';
import {
  worldPartyAdd,
  worldPartyGet,
  worldPartyMemberAdd,
  worldPartyMemberGet,
  worldPlayerGet,
} from '@lotr/core';

@Injectable()
export class PartyHelper extends BaseService {
  public init() {}

  public isInParty(player: IPlayer): boolean {
    return !!worldPartyMemberGet(player.username);
  }

  public isInSameParty(player: IPlayer, otherPlayer: IPlayer): boolean {
    const left = worldPartyMemberGet(player.username);
    const right = worldPartyMemberGet(otherPlayer.username);

    return !!(left && right && left.partyName === right.partyName);
  }

  public isLeader(player: IPlayer): boolean {
    const partyMember = worldPartyMemberGet(player.username);
    if (!partyMember) return false;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return false;

    return party.members[0] === player.username;
  }

  public partyName(player: IPlayer): string {
    const partyMember = worldPartyMemberGet(player.username);
    if (!partyMember) return '';

    return partyMember.partyName;
  }

  public reformatAsPartyMember(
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

  public createParty(leader: IPlayer, partyName: string): void {
    const party: IParty = {
      name: partyName,
      members: [leader.username],
      highestLevel: leader.level,
      lowestLevel: leader.level,
      levelDifference: 0,
    };

    const leaderMember = this.reformatAsPartyMember(leader, partyName);
    leader.partyName = partyName;

    worldPartyAdd(party);
    worldPartyMemberAdd(leaderMember);
  }

  public joinParty(joiner: IPlayer, partyName: string): void {
    const party = worldPartyGet(partyName);
    if (!party) return;

    party.members.push(joiner.username);

    const joinerMember = this.reformatAsPartyMember(joiner, partyName);
    worldPartyMemberAdd(joinerMember);

    joiner.partyName = partyName;

    this.partyMessage(party, `${joiner.name} has joined the party.`);

    this.clearAgroForAllPartyMembers(joiner);
    this.recalculatePartyLevels(party);
  }

  public leaveParty(leaver: IPlayer, sendMessage = true): void {
    const partyMember = worldPartyMemberGet(leaver.username);
    if (!partyMember) return;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return;

    party.members = party.members.filter((x) => x !== leaver.username);
    this.game.partyManager.removePartyMember(partyMember);

    leaver.partyName = '';

    if (party.members.length === 0) {
      this.game.partyManager.removeParty(party);
    }

    if (sendMessage) {
      this.partyMessage(party, `${leaver.name} left the party.`);
    }

    this.recalculatePartyLevels(party);
  }

  public kickPartyMember(kicked: IPlayer): void {
    const partyMember = worldPartyMemberGet(kicked.username);
    if (!partyMember) return;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return;

    party.members = party.members.filter((x) => x !== kicked.username);
    this.game.partyManager.removePartyMember(partyMember);

    kicked.partyName = '';

    this.partyMessage(party, `${kicked.name} was kicked from the party.`);
    this.recalculatePartyLevels(party);
  }

  public giveParty(newLeader: IPlayer): void {
    const partyMember = worldPartyMemberGet(newLeader.username);
    if (!partyMember) return;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return;

    party.members = party.members.filter((x) => x !== newLeader.username);
    party.members.unshift(newLeader.username);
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

  public getTotalXPMultiplier(player: IPlayer): number {
    const partyMember = worldPartyMemberGet(player.username);
    if (!partyMember) return 1;

    const party = worldPartyGet(partyMember.partyName);
    if (!party) return 1;

    return (
      this.getMultiplierBasedOnLevelDifference(party.levelDifference) *
      this.getMultiplierBasedOnPartySize(party.members.length)
    );
  }

  public getMultiplierBasedOnPartySize(partySize: number): number {
    return getMultiplierBasedOnPartySize(partySize);
  }

  public getMultiplierBasedOnLevelDifference(level: number): number {
    return getMultiplierBasedOnLevelDifference(level);
  }

  public recalculatePartyLevels(party: IParty): void {
    const partyLevels = party.members.map(
      (x) => worldPartyMemberGet(x)?.level ?? 1,
    );

    party.lowestLevel = Math.min(...partyLevels);
    party.highestLevel = Math.max(...partyLevels);
    party.levelDifference = party.highestLevel - party.lowestLevel;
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
