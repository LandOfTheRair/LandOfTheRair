import {
  achievementAll,
  achievementGet,
  achievementHas,
  achievementHasEarned,
} from '@lotr/content';
import type { IPlayer } from '@lotr/interfaces';
import { GameServerResponse } from '@lotr/interfaces';
import { wsSendToSocket } from '@lotr/transmission';
import { worldPartyMembersInRange } from '@lotr/world';

export function achievementEarn(player: IPlayer, achievement: string) {
  const achievementData = achievementGet(achievement);
  if (!achievementData) return;

  if (achievementHas(player, achievement)) return;

  player.achievements.achievements[achievement] = {
    earnedAt: Date.now(),
  };

  wsSendToSocket(player.username, {
    type: GameServerResponse.SendAchievement,
    achievement: achievementData,
  });

  if (achievementData.shareWithParty) {
    worldPartyMembersInRange(player).forEach((member) => {
      achievementEarn(member, achievement);
    });
  }
}

export function achievementsCheckAll(player: IPlayer): void {
  Object.values(achievementAll()).forEach((ach) => {
    if (achievementHas(player, ach.name)) return;
    if (!achievementHasEarned(player, ach)) return;

    achievementEarn(player, ach.name);
  });
}

export function achievementUnearn(player: IPlayer, achievement: string) {
  delete player.achievements.achievements[achievement];
}
