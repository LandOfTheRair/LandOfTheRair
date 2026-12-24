import * as Discord from 'discord.js';
import { Injectable } from 'injection-js';

import {
  discordBotCommandChannelGet,
  discordChannelsLoad,
  discordChatChannelGet,
  discordFailureLog,
  discordGuildGet,
  discordGuildSet,
  discordLobbyChannelUpdate,
} from '@lotr/discord';
import {
  lobbyDiscordUserCountSet,
  lobbyGetUsernameByDiscordId,
} from '@lotr/lobby';
import { consoleError, consoleLog, consoleWarn } from '@lotr/logger';
import { messageChatSend } from '@lotr/messages';
import { BaseService } from '../../models/BaseService';
import type { IDiscordCommand } from '../../interfaces';
import * as commands from './discord-commands';

@Injectable()
export class DiscordHelper extends BaseService {
  private discord: Discord.Client;

  private commands = new Discord.Collection<string, IDiscordCommand>();

  private get discordSecret(): string {
    return process.env.DISCORD_SECRET as string;
  }

  private get discordServer(): string {
    return process.env.DISCORD_GUILD_ID as string;
  }

  private get discordApplication(): string {
    return process.env.DISCORD_APPLICATION_ID as string;
  }

  public async init() {
    if (!this.discordSecret || !this.discordServer) return;

    this.discord = new Discord.Client({
      intents: [
        Discord.GatewayIntentBits.Guilds,
        Discord.GatewayIntentBits.GuildMessages,
        Discord.GatewayIntentBits.MessageContent,
      ],
    });

    this.discord.on(Discord.Events.ClientReady, () => {
      this.onReady().catch((e) => consoleError('Discord', e));
    });

    try {
      await this.discord.login(this.discordSecret);
      consoleLog('Discord', 'Connected!');
    } catch (e) {
      consoleError('Discord', e as Error);
      return;
    }

    this.discord.on(Discord.Events.Error, (error) => {
      consoleError('Discord', error);
    });
  }

  private async onReady() {
    consoleLog('Discord', 'Ready!');

    discordGuildSet(await this.discord.guilds.fetch(this.discordServer));
    if (!discordGuildGet()) {
      consoleError(
        'Discord',
        new Error(
          `Could not find guild with ID ${process.env.DISCORD_GUILD_ID}.`,
        ),
      );
      return;
    }

    await discordChannelsLoad();
    discordLobbyChannelUpdate();
    this.watchChat();
    this.initCommands();
  }

  // watch for incoming chat messages
  private watchChat() {
    this.discord.on(Discord.Events.MessageCreate, (message) => {
      const { cleanContent, channel, author, member } = message;

      const discordChannel = discordChatChannelGet();
      if (
        !channel ||
        !discordChannel ||
        !discordBotCommandChannelGet() ||
        author.bot
      ) {
        return;
      }

      if (channel.id === discordChannel.id) {
        const username = lobbyGetUsernameByDiscordId(author.id);
        const fromName =
          username ?? member?.nickname ?? member?.displayName ?? 'unknown';
        messageChatSend(fromName, cleanContent, true, !!username);
      }
    });

    this.discord.on(Discord.Events.PresenceUpdate, () => {
      const allOnline = (discordGuildGet()?.members.cache as any).filter((x) =>
        x.roles.cache.some((r) => r.name === 'Online In Lobby'),
      );
      lobbyDiscordUserCountSet(allOnline.size);
    });
  }

  private async createAndDeployCommands() {
    const commandList: Discord.RESTPostAPIChatInputApplicationCommandsJSONBody[] =
      [];

    Object.values(commands).forEach((command) => {
      const commandData: IDiscordCommand = new command() as IDiscordCommand;
      this.commands.set(commandData.command.name, commandData);
      commandList.push(commandData.command.toJSON());
    });

    const rest = new Discord.REST().setToken(this.discordSecret);
    consoleLog('Discord', `Started refreshing application (/) commands.`);

    consoleLog('Discord', 'Registering global (/) commands...');

    try {
      await rest.put(
        Discord.Routes.applicationCommands(this.discordApplication),
        {
          body: commandList,
        },
      );

      consoleLog('Discord', `Successfully reloaded application (/) commands.`);
    } catch (e) {
      discordFailureLog(e as Error);
    }
  }

  // watch for commands and do stuff
  private async initCommands() {
    if (!this.discordApplication) {
      consoleLog(
        'Discord',
        `No application ID, skipping (/) command registration...`,
      );
      return;
    }

    await this.createAndDeployCommands();

    this.discord.on(Discord.Events.InteractionCreate, async (interaction) => {
      if (!interaction.isChatInputCommand()) return;

      const command = this.commands.get(interaction.commandName);

      if (!command) {
        consoleWarn(
          'Discord',
          `No command matching ${interaction.commandName} was found.`,
        );
        return;
      }

      try {
        await command.do(interaction, this.game);
      } catch (error) {
        discordFailureLog(error as Error);

        const reply = {
          content: 'There was an error while executing this command!',
          ephemeral: true,
        };
        const sent =
          interaction.replied || interaction.deferred
            ? interaction.followUp(reply)
            : interaction.reply(reply);
        await sent.catch((e) => discordFailureLog(e));
      }
    });
  }
}
