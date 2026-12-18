import { getSkillLevel } from '@lotr/characters';
import { skillGetDescription } from '@lotr/content';
import { MacroCommand } from '@lotr/core';
import type { IMacroCommandArgs, IPlayer, Skill } from '@lotr/interfaces';
import { Allegiance, MessageType } from '@lotr/interfaces';
import { messageSendLogToPlayer } from '@lotr/messages';

export class ShowSkills extends MacroCommand {
  override aliases = ['show skills'];
  override canBeInstant = false;
  override canBeFast = true;

  override execute(player: IPlayer, args: IMacroCommandArgs) {
    let message = `You are ${player.name}, the level ${player.level} ${player.baseClass}.`;
    messageSendLogToPlayer(player, { message, sfx: undefined }, [
      MessageType.Description,
    ]);
    message = `Your allegiance lies with ${player.allegiance === Allegiance.None ? 'no one' : `the ${player.allegiance}`}.`;
    messageSendLogToPlayer(player, { message, sfx: undefined }, [
      MessageType.Description,
    ]);

    message = `${message}<br>Your skills are as follows:<br>`;
    Object.keys(player.skills)
      .sort()
      .forEach((key) => {
        const skillLevel = getSkillLevel(player, key as Skill);
        const skillName = skillGetDescription(key as Skill, skillLevel);
        message = `Your ${key.toUpperCase()} skill level is ${skillLevel} (${skillName}).`;
        messageSendLogToPlayer(player, { message, sfx: undefined }, [
          MessageType.Description,
        ]);
      });
  }
}
