import * as Discord from 'discord.js';

import { itemGet } from '@lotr/content';
import type {
  IAccount,
  INPCDefinition,
  IPlayer,
  ISimpleItem,
} from '@lotr/interfaces';
import { Stat, WeaponClasses } from '@lotr/interfaces';
import { lobbyInGamePlayerCount, lobbyUserCount } from '@lotr/lobby';
import { consoleError, consoleWarn } from '@lotr/logger';
import { isSubscribed } from '@lotr/premium';
import { worldPlayerStateGet } from '@lotr/world';

let discordGuild: Discord.Guild | undefined;
let discordChannel: Discord.TextChannel | undefined;
let discordBotCommandChannel: Discord.TextChannel | undefined;
let discordMarketplaceChannel: Discord.TextChannel | undefined;
let discordBugReportsChannel: Discord.TextChannel | undefined;

export function discordGuildSet(guild: Discord.Guild | undefined): void {
  discordGuild = guild;
}

export function discordGuildGet(): Discord.Guild | undefined {
  return discordGuild;
}

export function discordChatChannelGet(): Discord.TextChannel | undefined {
  return discordChannel;
}

export function discordBotCommandChannelGet(): Discord.TextChannel | undefined {
  return discordBotCommandChannel;
}

export function discordBugReportsCanSend(): boolean {
  return !!discordBugReportsChannel;
}

// discord being unreachable is expected now and then, so timeouts are not reported
export function discordFailureLog(error: Error) {
  if (error.name === 'ConnectTimeoutError') {
    consoleWarn('Discord', error.message);
    return;
  }

  consoleError('Discord', error);
}

export async function discordChannelsLoad() {
  if (!discordGuild) return;

  await discordGuild.fetch();

  // try to load the bridge channel
  if (process.env.DISCORD_CHANNEL_ID) {
    discordChannel = (discordGuild.channels.cache as any).get(
      process.env.DISCORD_CHANNEL_ID,
    );
    if (!discordChannel) {
      consoleError(
        'Discord',
        new Error(
          `Could not find channel with ID ${process.env.DISCORD_CHANNEL_ID}.`,
        ),
      );
    }
  }

  // try to load the bot command channel
  if (process.env.DISCORD_BOT_CHANNEL_ID) {
    discordBotCommandChannel = (discordGuild.channels.cache as any).get(
      process.env.DISCORD_BOT_CHANNEL_ID,
    );
    if (!discordBotCommandChannel) {
      consoleError(
        'Discord',
        new Error(
          `Could not find bot channel with ID ${process.env.DISCORD_BOT_CHANNEL_ID}.`,
        ),
      );
    }
  }

  // try to load the market channel
  if (process.env.DISCORD_MARKET_CHANNEL_ID) {
    discordMarketplaceChannel = (discordGuild.channels.cache as any).get(
      process.env.DISCORD_MARKET_CHANNEL_ID,
    );
    if (!discordMarketplaceChannel) {
      consoleError(
        'Discord',
        new Error(
          `Could not find market channel with ID ${process.env.DISCORD_MARKET_CHANNEL_ID}.`,
        ),
      );
    }
  }

  // try to load the bug report channel
  if (process.env.DISCORD_BUGREPORT_CHANNEL_ID) {
    discordBugReportsChannel = (discordGuild.channels.cache as any).get(
      process.env.DISCORD_BUGREPORT_CHANNEL_ID,
    );
    if (!discordBugReportsChannel) {
      consoleError(
        'Discord',
        new Error(
          `Could not find bug report channel with ID ${process.env.DISCORD_BUGREPORT_CHANNEL_ID}.`,
        ),
      );
    }
  }
}

// get the discord user by the tag for use in this service
export async function discordUserByTagGet(
  tag: string,
): Promise<Discord.GuildMember | undefined> {
  try {
    const member = await discordGuild?.members.fetch(tag);
    return member;
  } catch {
    return undefined;
  }
}

// check if the current user is in discord
export async function discordTagIsInGuild(tag: string): Promise<boolean> {
  return !!(await discordUserByTagGet(tag));
}

// add a role
export async function discordRoleAdd(
  user: Discord.GuildMember,
  role: Discord.Role,
): Promise<void> {
  await user.roles.add(role).catch((e) => discordFailureLog(e));
}

// remove a role
export async function discordRoleRemove(
  user: Discord.GuildMember,
  role: Discord.Role,
): Promise<void> {
  await user.roles.remove(role).catch((e) => discordFailureLog(e));
}

// get a role by name
export function discordRoleGet(name: string): Discord.Role | undefined {
  return (discordGuild?.roles.cache as any).find((x) => x.name === name);
}

// update discord roles for the user: subscriber, verified, online in lobby, etc
export async function discordRolesUpdate(account: IAccount): Promise<void> {
  if (!account.discordTag) return;

  const user = await discordUserByTagGet(account.discordTag);
  if (!user) return;

  const verified = discordRoleGet('Verified');
  const subscriber = discordRoleGet('Subscriber');
  const online = discordRoleGet('Online In Lobby');
  const events = discordRoleGet('Event Watcher');

  if (verified) {
    if (account.discordTag) {
      discordRoleAdd(user, verified);
    } else {
      discordRoleRemove(user, verified);
    }
  }

  if (subscriber) {
    if (isSubscribed(account)) {
      discordRoleAdd(user, subscriber);
    } else {
      discordRoleRemove(user, subscriber);
    }
  }

  if (online) {
    if (account.alwaysOnline) {
      discordRoleAdd(user, online);
    } else {
      discordRoleRemove(user, online);
    }
  }

  if (events) {
    if (account.eventWatcher) {
      discordRoleAdd(user, events);
    } else {
      discordRoleRemove(user, events);
    }
  }
}

// remove all discord roles for the user: subscriber, verified, online in lobby; only called before removing the tag
export async function discordRolesRemove(account: IAccount): Promise<void> {
  if (!account.discordTag) return;

  const user = await discordUserByTagGet(account.discordTag);
  if (!user) return;

  const verified = discordRoleGet('Verified');
  const subscriber = discordRoleGet('Subscriber');
  const online = discordRoleGet('Online In Lobby');
  const events = discordRoleGet('Event Watcher');

  if (verified) discordRoleRemove(user, verified);
  if (subscriber) discordRoleRemove(user, subscriber);
  if (online) discordRoleRemove(user, online);
  if (events) discordRoleRemove(user, events);
}

// update the lobby channel to have in-lobby/in-game counts
export async function discordLobbyChannelUpdate() {
  if (!discordChannel) return;

  const online = lobbyUserCount();
  const inGame = lobbyInGamePlayerCount();

  await discordChannel
    .setTopic(`${online} user(s) connected, ${inGame} player(s) in game`)
    .catch((e) => discordFailureLog(e));
}

// send a chat message
export async function discordChatSend(from: string, message: string) {
  discordChannel
    ?.send(`<${from}> ${message}`)
    .catch((e) => discordFailureLog(e));
}

// broadcast a system message
export async function discordSystemBroadcast(message: string) {
  discordChatSend('★System', message);
}

// create an item embed for !item
export function discordItemEmbedCreate(
  sellItem: ISimpleItem,
): Discord.EmbedBuilder {
  const fullItem = itemGet(sellItem.name)!;

  const sprite = sellItem.mods.sprite ?? fullItem.sprite;

  const embed = new Discord.EmbedBuilder();
  embed
    .setAuthor({ name: fullItem.name })
    .setThumbnail(
      `https://play.rair.land/assets/spritesheets/items/${sprite.toString().padStart(4, '0')}.png`,
    )
    .addFields([
      { name: 'Description', value: fullItem.desc },
      { name: 'Item Type', value: fullItem.itemClass, inline: true },
    ]);

  if (WeaponClasses.includes(fullItem.itemClass as any)) {
    embed.addFields([
      { name: 'Attack Skill', value: fullItem.type, inline: true },
    ]);
  }

  if (fullItem.requirements) {
    const requirements: string[] = [];
    if (fullItem.requirements.baseClass) {
      requirements.push(`Class: ${fullItem.requirements.baseClass}`);
    }
    if (fullItem.requirements.level) {
      requirements.push(`Level: ${fullItem.requirements.level}`);
    }

    embed.addFields([
      { name: 'Requirements', value: requirements.join(', '), inline: true },
    ]);
  }

  return embed;
}

export function discordMarketplaceEmbedCreate(
  player: IPlayer,
  sellItem: ISimpleItem,
  price: number,
): Discord.EmbedBuilder {
  const embed = discordItemEmbedCreate(sellItem);
  embed
    .setAuthor({ name: player.name })
    .setTitle('View this seller on Rair Global')
    .setURL(
      `https://global.rair.land/character/?username=${player.username}&charSlot=${player.charSlot}`,
    )
    .addFields([{ name: 'Price', value: price.toLocaleString() + ' gold' }]);

  return embed;
}

// send a marketplace update
export function discordMarketplaceSend(
  player: IPlayer,
  sellItem: ISimpleItem,
  price: number,
) {
  discordMarketplaceChannel
    ?.send({
      embeds: [discordMarketplaceEmbedCreate(player, sellItem, price)],
    })
    .catch((e) => discordFailureLog(e));
}

// create an npc embed for !npc
export function discordNPCEmbedCreate(
  fullCreature: INPCDefinition,
): Discord.EmbedBuilder {
  const hp =
    fullCreature.hp.min === fullCreature.hp.max
      ? fullCreature.hp.max.toLocaleString()
      : `${fullCreature.hp.min.toLocaleString()}~${fullCreature.hp.max.toLocaleString()}`;

  const embed = new Discord.EmbedBuilder();
  embed
    .setAuthor({ name: fullCreature.name?.[0] ?? 'Unknown Name' })
    .setThumbnail(
      `https://play.rair.land/assets/spritesheets/creatures/${fullCreature.sprite.toString().padStart(4, '0')}.png`,
    );

  embed.addFields([
    { name: 'Level', value: fullCreature.level.toString(), inline: true },
    { name: 'HP', value: hp.toString(), inline: true },
    {
      name: 'Allegiance',
      value: fullCreature.allegiance as string,
      inline: true,
    },
  ]);

  if (fullCreature.tansFor) {
    embed.addFields([{ name: 'Tannable', value: 'Yes', inline: true }]);
  }

  if (fullCreature.affiliation) {
    embed.addFields([
      { name: 'Affiliation', value: fullCreature.affiliation, inline: true },
    ]);
  }

  const importantStats = [
    Stat.STR,
    Stat.DEX,
    Stat.AGI,
    Stat.INT,
    Stat.WIS,
    Stat.WIL,
    Stat.CON,
    Stat.CHA,
    Stat.LUK,
  ];
  embed.addFields([
    {
      name: 'Stats',
      value: importantStats
        .map((x) => `**${x.toUpperCase()}**: ${fullCreature.stats[x]}`)
        .join(', '),
    },
  ]);

  return embed;
}

export function discordBugReportEmbedCreate(
  player: IPlayer,
  { report, userAgent },
): Discord.EmbedBuilder {
  const embed = new Discord.EmbedBuilder();

  embed
    .setAuthor({
      name: player.name,
      url: `https://global.rair.land/character/?username=${player.username}&charSlot=${player.charSlot}`,
    })
    .setTimestamp()
    .setDescription(`Report: ${report}`)
    .addFields([
      { name: 'User Agent', value: userAgent },
      { name: 'Location', value: `${player.map}:${player.x},${player.y}` },
    ]);

  return embed;
}

export async function discordBugReportSend(player: IPlayer, embedData) {
  const embed = discordBugReportEmbedCreate(player, embedData);

  const pJsonAttachment = new Discord.AttachmentBuilder(
    Buffer.from(JSON.stringify(player, null, 2)),
    {
      name: `${player.name}.json`,
      description: `${player.name}'s current status`,
    },
  );

  const pStateJsonAttachment = new Discord.AttachmentBuilder(
    Buffer.from(JSON.stringify(worldPlayerStateGet(player), null, 2)),
    {
      name: `${player.name}-state.json`,
      description: `${player.name}'s current game state`,
    },
  );

  try {
    const newMessage = await discordBugReportsChannel?.send({
      content: '**New Bug Report!**',
      embeds: [embed],
      files: [pJsonAttachment, pStateJsonAttachment],
    });

    await newMessage?.startThread({
      name: `Bug Discussion: ${player.name} - ${embedData.report.substring(0, 50)}`,
    });
  } catch (e) {
    discordFailureLog(e as Error);
  }
}
