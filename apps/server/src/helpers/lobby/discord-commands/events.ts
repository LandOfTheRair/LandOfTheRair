import {
  discordRoleAdd,
  discordRoleGet,
  discordRoleRemove,
} from '@lotr/discord';
import * as Discord from 'discord.js';

import type { IDiscordCommand } from '../../../interfaces';

// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import type { IServerGame } from '@lotr/interfaces';

export class EventsCommand implements IDiscordCommand {
  command = new Discord.SlashCommandBuilder()
    .setName('events')
    .setDescription('Toggle having the Event Watcher role.');

  do(interaction: Discord.CommandInteraction, game: IServerGame) {
    const member = interaction.member as Discord.GuildMember;
    if (!member) return;

    const watcherRole = discordRoleGet('Event Watcher');
    if (!watcherRole) return;

    const hasRole = member.roles.cache.has(watcherRole.id);

    if (hasRole) {
      discordRoleRemove(member, watcherRole);
      return interaction.reply(
        'You are **no longer watching** events. You will no longer receive event notifications.',
      );
    } else {
      discordRoleAdd(member, watcherRole);
      return interaction.reply(
        'You have been assigned the role "Event Watcher". You will be notified when something cool happens.',
      );
    }
  }
}
