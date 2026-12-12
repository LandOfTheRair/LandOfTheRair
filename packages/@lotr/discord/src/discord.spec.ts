import type { IAccount, INPCDefinition, IPlayer } from '@lotr/interfaces';
import { ItemClass } from '@lotr/interfaces';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as DiscordModule from './discord';

const state = vi.hoisted(() => ({
  log: [] as string[],
  items: {} as Record<string, Record<string, unknown>>,
  subscribed: false,
  online: 3,
  inGame: 2,
}));

vi.mock('discord.js', () => {
  class EmbedBuilder {
    calls: unknown[][] = [];
    record(name: string, ...args: unknown[]) {
      this.calls.push([name, ...args]);
      return this;
    }
    setAuthor(a: unknown) {
      return this.record('author', a);
    }
    setTitle(a: unknown) {
      return this.record('title', a);
    }
    setURL(a: unknown) {
      return this.record('url', a);
    }
    setThumbnail(a: unknown) {
      return this.record('thumbnail', a);
    }
    setTimestamp() {
      return this.record('timestamp');
    }
    setDescription(a: unknown) {
      return this.record('description', a);
    }
    addFields(a: unknown) {
      return this.record('fields', a);
    }
  }
  class AttachmentBuilder {
    constructor(
      public buffer: Buffer,
      public opts: unknown,
    ) {}
  }
  return { EmbedBuilder, AttachmentBuilder };
});
vi.mock('@lotr/content', () => ({
  itemGet: (name: string) => state.items[name],
}));
vi.mock('@lotr/lobby', () => ({
  lobbyUserCount: () => state.online,
  lobbyInGamePlayerCount: () => state.inGame,
}));
vi.mock('@lotr/logger', () => ({
  consoleError: (tag: string, e: Error) =>
    state.log.push(`error:${tag}:${e.message}`),
  consoleWarn: (tag: string, msg: string) =>
    state.log.push(`warn:${tag}:${msg}`),
}));
vi.mock('@lotr/premium', () => ({
  isSubscribed: () => state.subscribed,
}));
vi.mock('@lotr/world', () => ({
  worldPlayerStateGet: () => ({ hp: 1 }),
}));

let d: typeof DiscordModule;

interface Embed {
  calls: unknown[][];
}

const fail = (name = 'Error', message = 'boom') =>
  Object.assign(new Error(message), { name });

const flush = () => new Promise((r) => setTimeout(r, 0));

const channel = (
  id: string,
  opts: { failWith?: Error; threadFailWith?: Error } = {},
) => ({
  id,
  sent: [] as unknown[],
  threads: [] as unknown[],
  topics: [] as string[],
  send(msg: unknown) {
    this.sent.push(msg);
    if (opts.failWith) return Promise.reject(opts.failWith);
    const threads = this.threads;
    return Promise.resolve({
      startThread: async (t: unknown) => {
        if (opts.threadFailWith) throw opts.threadFailWith;
        threads.push(t);
      },
    });
  },
  setTopic(topic: string) {
    this.topics.push(topic);
    return opts.failWith ? Promise.reject(opts.failWith) : Promise.resolve();
  },
});

const role = (name: string) => ({ name });

const guild = (
  channels: Record<string, unknown>,
  opts: { roles?: string[]; members?: Record<string, unknown> } = {},
) => ({
  fetched: 0,
  async fetch() {
    this.fetched++;
  },
  channels: { cache: new Map(Object.entries(channels)) },
  roles: { cache: (opts.roles ?? []).map(role) },
  members: {
    fetch: async (tag: string) => {
      if (!opts.members?.[tag]) throw new Error('unknown member');
      return opts.members[tag];
    },
  },
});

const member = (opts: { failWith?: Error } = {}) => ({
  changes: [] as string[],
  roles: {
    add: (r: { name: string }) => {
      member.last.push(`add:${r.name}`);
      return opts.failWith ? Promise.reject(opts.failWith) : Promise.resolve();
    },
    remove: (r: { name: string }) => {
      member.last.push(`remove:${r.name}`);
      return opts.failWith ? Promise.reject(opts.failWith) : Promise.resolve();
    },
  },
});
member.last = [] as string[];

const player = {
  name: 'Bob',
  username: 'bob',
  charSlot: 2,
  map: 'Town',
  x: 4,
  y: 5,
} as unknown as IPlayer;

const ENV = [
  'DISCORD_CHANNEL_ID',
  'DISCORD_BOT_CHANNEL_ID',
  'DISCORD_MARKET_CHANNEL_ID',
  'DISCORD_BUGREPORT_CHANNEL_ID',
];

const loadChannels = async (
  channels: Record<string, unknown>,
  opts: Parameters<typeof guild>[1] = {},
) => {
  const g = guild(channels, opts);
  d.discordGuildSet(g as never);
  await d.discordChannelsLoad();
  return g;
};

beforeEach(async () => {
  vi.resetModules();
  state.log = [];
  state.items = {};
  state.subscribed = false;
  member.last = [];
  ENV.forEach((k) => delete process.env[k]);
  d = await import('./discord');
});

afterEach(() => {
  ENV.forEach((k) => delete process.env[k]);
});

describe('discordFailureLog', () => {
  it('warns on timeouts and reports anything else', () => {
    d.discordFailureLog(fail('ConnectTimeoutError', 'slow'));
    d.discordFailureLog(fail('Other', 'bad'));
    expect(state.log).toEqual(['warn:Discord:slow', 'error:Discord:bad']);
  });
});

describe('discordChannelsLoad', () => {
  it('does nothing without a guild', async () => {
    await d.discordChannelsLoad();
    expect(d.discordChatChannelGet()).toBeUndefined();
    expect(d.discordGuildGet()).toBeUndefined();
  });

  it('loads only configured channels and reports missing ones', async () => {
    process.env['DISCORD_CHANNEL_ID'] = 'chat';
    process.env['DISCORD_BOT_CHANNEL_ID'] = 'bot';
    process.env['DISCORD_MARKET_CHANNEL_ID'] = 'market';
    process.env['DISCORD_BUGREPORT_CHANNEL_ID'] = 'bugs';
    const chat = channel('chat');
    const bot = channel('bot');
    const g = await loadChannels({ chat, bot });
    expect(g.fetched).toBe(1);
    expect(d.discordGuildGet()).toBe(g);
    expect(d.discordChatChannelGet()).toBe(chat);
    expect(d.discordBotCommandChannelGet()).toBe(bot);
    expect(d.discordBugReportsCanSend()).toBe(false);
    expect(state.log).toEqual([
      'error:Discord:Could not find market channel with ID market.',
      'error:Discord:Could not find bug report channel with ID bugs.',
    ]);
  });

  it('reports missing chat and bot channels', async () => {
    process.env['DISCORD_CHANNEL_ID'] = 'chat';
    process.env['DISCORD_BOT_CHANNEL_ID'] = 'bot';
    process.env['DISCORD_BUGREPORT_CHANNEL_ID'] = 'bugs';
    await loadChannels({ bugs: channel('bugs') });
    expect(d.discordBugReportsCanSend()).toBe(true);
    expect(state.log).toEqual([
      'error:Discord:Could not find channel with ID chat.',
      'error:Discord:Could not find bot channel with ID bot.',
    ]);
  });

  it('skips channels with no configured id', async () => {
    await loadChannels({ undefined: channel('x') });
    expect(d.discordChatChannelGet()).toBeUndefined();
    expect(d.discordBotCommandChannelGet()).toBeUndefined();
    expect(d.discordBugReportsCanSend()).toBe(false);
    expect(state.log).toEqual([]);
  });
});

describe('members and roles', () => {
  it('finds members by tag, or nothing', async () => {
    expect(await d.discordUserByTagGet('a')).toBeUndefined();
    const m = member();
    await loadChannels({}, { members: { a: m } });
    expect(await d.discordUserByTagGet('a')).toBe(m);
    expect(await d.discordUserByTagGet('b')).toBeUndefined();
    expect(await d.discordTagIsInGuild('a')).toBe(true);
    expect(await d.discordTagIsInGuild('b')).toBe(false);
  });

  it('finds roles by name', async () => {
    await loadChannels({}, { roles: ['Verified', 'Subscriber'] });
    expect(d.discordRoleGet('Subscriber')).toEqual({ name: 'Subscriber' });
    expect(d.discordRoleGet('Nope')).toBeUndefined();
  });

  it('logs failed role changes', async () => {
    const m = member({ failWith: fail('Other', 'no perms') });
    await d.discordRoleAdd(m as never, role('A') as never);
    await d.discordRoleRemove(m as never, role('B') as never);
    expect(member.last).toEqual(['add:A', 'remove:B']);
    expect(state.log).toEqual([
      'error:Discord:no perms',
      'error:Discord:no perms',
    ]);
  });

  it('syncs every known role with the account', async () => {
    const m = member();
    await loadChannels(
      {},
      {
        roles: ['Verified', 'Subscriber', 'Online In Lobby', 'Event Watcher'],
        members: { tag: m },
      },
    );
    const account = { discordTag: 'tag' } as IAccount;
    await d.discordRolesUpdate(account);
    expect(member.last).toEqual([
      'add:Verified',
      'remove:Subscriber',
      'remove:Online In Lobby',
      'remove:Event Watcher',
    ]);

    member.last = [];
    state.subscribed = true;
    await d.discordRolesUpdate({
      ...account,
      alwaysOnline: true,
      eventWatcher: true,
    } as IAccount);
    expect(member.last).toEqual([
      'add:Verified',
      'add:Subscriber',
      'add:Online In Lobby',
      'add:Event Watcher',
    ]);
  });

  it('skips roles the guild does not have', async () => {
    await loadChannels(
      {},
      { roles: ['Subscriber'], members: { tag: member() } },
    );
    await d.discordRolesUpdate({ discordTag: 'tag' } as IAccount);
    expect(member.last).toEqual(['remove:Subscriber']);

    member.last = [];
    await loadChannels({}, { roles: ['Verified'], members: { tag: member() } });
    await d.discordRolesUpdate({ discordTag: 'tag' } as IAccount);
    expect(member.last).toEqual(['add:Verified']);
  });

  it('needs a tag and a member to sync', async () => {
    await loadChannels(
      {},
      { roles: ['Verified'], members: { undefined: member() } },
    );
    await d.discordRolesUpdate({} as IAccount);
    await d.discordRolesUpdate({ discordTag: 'gone' } as IAccount);
    await d.discordRolesRemove({} as IAccount);
    await d.discordRolesRemove({ discordTag: 'gone' } as IAccount);
    expect(member.last).toEqual([]);
  });

  it('removes every known role', async () => {
    await loadChannels(
      {},
      {
        roles: ['Verified', 'Subscriber', 'Online In Lobby', 'Event Watcher'],
        members: { tag: member() },
      },
    );
    await d.discordRolesRemove({ discordTag: 'tag' } as IAccount);
    expect(member.last).toEqual([
      'remove:Verified',
      'remove:Subscriber',
      'remove:Online In Lobby',
      'remove:Event Watcher',
    ]);

    member.last = [];
    await loadChannels({}, { roles: ['Verified'], members: { tag: member() } });
    await d.discordRolesRemove({ discordTag: 'tag' } as IAccount);
    expect(member.last).toEqual(['remove:Verified']);
  });
});

describe('chat channel', () => {
  it('does nothing without a chat channel', async () => {
    await d.discordLobbyChannelUpdate();
    await d.discordChatSend('Bob', 'hi');
    await d.discordSystemBroadcast('hi');
    expect(state.log).toEqual([]);
  });

  it('sets the topic and relays chat', async () => {
    process.env['DISCORD_CHANNEL_ID'] = 'chat';
    const chat = channel('chat');
    await loadChannels({ chat });
    await d.discordLobbyChannelUpdate();
    await d.discordChatSend('Bob', 'hi');
    await d.discordSystemBroadcast('reboot');
    expect(chat.topics).toEqual(['3 user(s) connected, 2 player(s) in game']);
    expect(chat.sent).toEqual(['<Bob> hi', '<★System> reboot']);
  });

  it('logs failed sends', async () => {
    process.env['DISCORD_CHANNEL_ID'] = 'chat';
    await loadChannels({ chat: channel('chat', { failWith: fail() }) });
    await d.discordLobbyChannelUpdate();
    await d.discordChatSend('Bob', 'hi');
    await flush();
    expect(state.log).toEqual(['error:Discord:boom', 'error:Discord:boom']);
  });
});

describe('embeds', () => {
  beforeEach(() => {
    state.items['Sword'] = {
      name: 'Sword',
      sprite: 7,
      desc: 'Sharp.',
      itemClass: ItemClass.Shortsword,
      type: 'shortsword',
    };
    state.items['Ring'] = {
      name: 'Ring',
      sprite: 12345,
      desc: 'Shiny.',
      itemClass: ItemClass.Ring,
      requirements: { baseClass: 'Mage', level: 5 },
    };
    state.items['Hat'] = {
      name: 'Hat',
      sprite: 1,
      desc: 'Warm.',
      itemClass: ItemClass.Hat,
      requirements: {},
    };
  });

  it('describes a weapon', () => {
    const embed = d.discordItemEmbedCreate({
      name: 'Sword',
      mods: {},
    } as never) as unknown as Embed;
    expect(embed.calls).toEqual([
      ['author', { name: 'Sword' }],
      [
        'thumbnail',
        'https://play.rair.land/assets/spritesheets/items/0007.png',
      ],
      [
        'fields',
        [
          { name: 'Description', value: 'Sharp.' },
          { name: 'Item Type', value: ItemClass.Shortsword, inline: true },
        ],
      ],
      ['fields', [{ name: 'Attack Skill', value: 'shortsword', inline: true }]],
    ]);
  });

  it('uses the item sprite override and lists requirements', () => {
    const ring = d.discordItemEmbedCreate({
      name: 'Ring',
      mods: { sprite: 3 },
    } as never) as unknown as Embed;
    expect(ring.calls).toHaveLength(4);
    expect(ring.calls[1][1]).toBe(
      'https://play.rair.land/assets/spritesheets/items/0003.png',
    );
    expect(ring.calls.at(-1)).toEqual([
      'fields',
      [{ name: 'Requirements', value: 'Class: Mage, Level: 5', inline: true }],
    ]);

    const hat = d.discordItemEmbedCreate({
      name: 'Hat',
      mods: {},
    } as never) as unknown as Embed;
    expect(hat.calls.at(-1)).toEqual([
      'fields',
      [{ name: 'Requirements', value: '', inline: true }],
    ]);
  });

  it('describes a marketplace listing', () => {
    const embed = d.discordMarketplaceEmbedCreate(
      player,
      { name: 'Ring', mods: {} } as never,
      12345,
    ) as unknown as Embed;
    expect(embed.calls.slice(-4)).toEqual([
      ['author', { name: 'Bob' }],
      ['title', 'View this seller on Rair Global'],
      ['url', 'https://global.rair.land/character/?username=bob&charSlot=2'],
      ['fields', [{ name: 'Price', value: '12,345 gold' }]],
    ]);
  });

  it('sends marketplace listings to the market channel', async () => {
    d.discordMarketplaceSend(player, { name: 'Ring', mods: {} } as never, 1);
    process.env['DISCORD_MARKET_CHANNEL_ID'] = 'market';
    const market = channel('market', { failWith: fail() });
    await loadChannels({ market });
    d.discordMarketplaceSend(player, { name: 'Ring', mods: {} } as never, 1);
    await flush();
    expect((market.sent[0] as { embeds: Embed[] }).embeds[0].calls[0]).toEqual([
      'author',
      { name: 'Ring' },
    ]);
    expect(state.log).toEqual(['error:Discord:boom']);
  });

  it('describes a creature', () => {
    const npc = (extra: object) =>
      ({
        name: ['Orc'],
        sprite: 42,
        level: 10,
        hp: { min: 1000, max: 1000 },
        allegiance: 'Enemy',
        stats: {
          str: 1,
          dex: 2,
          agi: 3,
          int: 4,
          wis: 5,
          wil: 6,
          con: 7,
          cha: 8,
          luk: 9,
        },
        ...extra,
      }) as unknown as INPCDefinition;

    const plain = d.discordNPCEmbedCreate(npc({})) as unknown as Embed;
    expect(plain.calls).toEqual([
      ['author', { name: 'Orc' }],
      [
        'thumbnail',
        'https://play.rair.land/assets/spritesheets/creatures/0042.png',
      ],
      [
        'fields',
        [
          { name: 'Level', value: '10', inline: true },
          { name: 'HP', value: '1,000', inline: true },
          { name: 'Allegiance', value: 'Enemy', inline: true },
        ],
      ],
      [
        'fields',
        [
          {
            name: 'Stats',
            value:
              '**STR**: 1, **DEX**: 2, **AGI**: 3, **INT**: 4, **WIS**: 5, **WIL**: 6, **CON**: 7, **CHA**: 8, **LUK**: 9',
          },
        ],
      ],
    ]);

    const full = d.discordNPCEmbedCreate(
      npc({
        name: undefined,
        hp: { min: 5, max: 2000 },
        tansFor: 'hide',
        affiliation: 'Horde',
      }),
    ) as unknown as Embed;
    expect(full.calls[0]).toEqual(['author', { name: 'Unknown Name' }]);
    expect((full.calls[2][1] as { value: string }[])[1].value).toBe('5~2,000');
    expect(full.calls[3]).toEqual([
      'fields',
      [{ name: 'Tannable', value: 'Yes', inline: true }],
    ]);
    expect(full.calls[4]).toEqual([
      'fields',
      [{ name: 'Affiliation', value: 'Horde', inline: true }],
    ]);
  });
});

describe('bug reports', () => {
  const report = { report: 'x'.repeat(60), userAgent: 'Firefox' };

  it('describes the report', () => {
    const embed = d.discordBugReportEmbedCreate(
      player,
      report,
    ) as unknown as Embed;
    expect(embed.calls).toEqual([
      [
        'author',
        {
          name: 'Bob',
          url: 'https://global.rair.land/character/?username=bob&charSlot=2',
        },
      ],
      ['timestamp'],
      ['description', `Report: ${report.report}`],
      [
        'fields',
        [
          { name: 'User Agent', value: 'Firefox' },
          { name: 'Location', value: 'Town:4,5' },
        ],
      ],
    ]);
  });

  it('posts the report with state files and opens a thread', async () => {
    process.env['DISCORD_BUGREPORT_CHANNEL_ID'] = 'bugs';
    const bugs = channel('bugs');
    await loadChannels({ bugs });
    await d.discordBugReportSend(player, report);
    const sent = bugs.sent[0] as {
      content: string;
      files: { buffer: Buffer; opts: unknown }[];
    };
    expect(sent.content).toBe('**New Bug Report!**');
    expect(sent.files.map((f) => f.opts)).toEqual([
      { name: 'Bob.json', description: "Bob's current status" },
      { name: 'Bob-state.json', description: "Bob's current game state" },
    ]);
    expect(JSON.parse(sent.files[0].buffer.toString()).username).toBe('bob');
    expect(sent.files[1].buffer.toString()).toBe(
      JSON.stringify({ hp: 1 }, null, 2),
    );
    expect(bugs.threads).toEqual([
      { name: `Bug Discussion: Bob - ${'x'.repeat(50)}` },
    ]);
  });

  it('logs a failed report and skips without a channel', async () => {
    await d.discordBugReportSend(player, report);
    process.env['DISCORD_BUGREPORT_CHANNEL_ID'] = 'bugs';
    await loadChannels({ bugs: channel('bugs', { failWith: fail() }) });
    await d.discordBugReportSend(player, report);
    expect(state.log).toEqual(['error:Discord:boom']);

    await loadChannels({
      bugs: channel('bugs', { threadFailWith: fail('Other', 'no thread') }),
    });
    await d.discordBugReportSend(player, report);
    expect(state.log).toEqual([
      'error:Discord:boom',
      'error:Discord:no thread',
    ]);
  });
});
