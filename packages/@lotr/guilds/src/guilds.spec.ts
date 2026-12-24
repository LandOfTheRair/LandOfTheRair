import type { IPlayer } from '@lotr/interfaces';
import { Currency, GameAction, GuildLevel, GuildRole } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Guilds from './guilds';

const state = vi.hoisted(() => ({
  saved: [] as any[],
  deleted: [] as any[],
  logs: [] as unknown[][],
  sockets: [] as unknown[][],
  messages: [] as unknown[][],
  refreshed: [] as string[],
  online: {} as Record<string, any>,
  stored: [] as any[],
  auditLog: [] as any[],
  maxMembers: 3,
  nextId: 0,
}));

vi.mock('@lotr/db', () => {
  class ObjectId {
    id = `id${state.nextId++}`;
    toHexString() {
      return this.id;
    }
  }
  class Guild {}
  return {
    Guild,
    ObjectId,
    dbFindMany: async () => state.stored,
    dbSave: async (guild: unknown) => {
      state.saved.push(guild);
    },
    dbGuildDelete: async (guild: unknown) => {
      state.deleted.push(guild);
    },
    dbGuildLogAdd: (guild: any, action: string, actor: string) =>
      state.logs.push([guild.tag, action, actor]),
    dbGuildLogsGet: async () => state.auditLog,
  };
});
vi.mock('@lotr/content', () => ({
  coreSettings: () => ({ guild: { specs: { maxMembers: state.maxMembers } } }),
}));
vi.mock('@lotr/transmission', () => ({
  wsSendToSocket: (username: string, data: unknown) =>
    state.sockets.push([username, data]),
}));
vi.mock('@lotr/messages', () => ({
  messageSendSimple: (player: IPlayer, message: string) =>
    state.messages.push([player.name, message]),
}));
vi.mock('@lotr/world', () => ({
  worldPlayerGet: (username: string) => state.online[username],
  worldPlayerMapStateRefresh: (player: IPlayer) =>
    state.refreshed.push(player.name),
}));

let g: typeof Guilds;

const makePlayer = (name: string, gold = 0): IPlayer =>
  ({
    name,
    uuid: `${name}-uuid`,
    username: `${name}-user`,
    baseClass: 'Mage',
    level: 5,
    guildId: '',
    affiliation: '',
    currency: { [Currency.Gold]: gold },
  }) as unknown as IPlayer;

const online = (...players: IPlayer[]) =>
  players.forEach((p) => (state.online[p.username] = p));

const lastMessage = (name: string) =>
  state.messages.filter((m) => m[0] === name).at(-1)?.[1];

const clear = () => {
  state.saved = [];
  state.logs = [];
  state.sockets = [];
  state.messages = [];
  state.refreshed = [];
};

const createOwned = async (owner: IPlayer, tag = 'TAG') => {
  online(owner);
  await g.guildCreate(owner, 'Name', tag);
  return g.guildByIdGet(owner.guildId)!;
};

const join = async (owner: IPlayer, member: IPlayer) => {
  online(member);
  await g.guildMemberInvite(owner, member);
  await g.guildInviteAccept(member);
};

describe('guilds', () => {
  beforeEach(async () => {
    vi.resetModules();
    Object.assign(state, {
      deleted: [],
      online: {},
      stored: [],
      auditLog: [],
      maxMembers: 3,
      nextId: 0,
    });
    clear();
    g = await import('./guilds');
  });

  it('loads stored guilds by id and creates only missing auto guilds', async () => {
    state.stored = [
      { _id: { toHexString: () => 'x' }, tag: 'GM', members: {} },
    ];
    await g.guildsLoad();
    expect(g.guildByIdGet('x')?.tag).toBe('GM');
    g.guildsAutoCreate();
    await Promise.resolve();
    expect(state.saved.map((s) => s.tag)).toEqual(['TEST']);
    expect(state.saved[0]).toMatchObject({
      name: 'Testers',
      motd: 'Welcome to Testers [TEST]!',
      treasury: 0,
      level: GuildLevel.Basic,
      members: {},
    });
  });

  it('creates a guild owned by the player', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    expect(guild).toMatchObject({ name: 'Name', tag: 'TAG' });
    expect(typeof guild.timestamp).toBe('number');
    expect(owner.guildId).toBe(guild._id.toHexString());
    expect(owner.affiliation).toBe('Name [TAG]');
    expect(g.guildMemberForPlayerGet(guild, owner)).toMatchObject({
      playerRole: GuildRole.Owner,
      playerName: 'Owner',
      playerUsername: 'Owner-user',
      playerClass: 'Mage',
      playerLevel: 5,
      playerId: 'Owner-uuid',
    });
    expect(state.refreshed).toEqual(['Owner']);
    expect(state.logs).toEqual([['TAG', 'Created guild.', 'Owner']]);
    expect(lastMessage('Owner')).toBe(
      "You've successfully created a guild: Name [TAG]!",
    );
    expect(state.sockets.at(-1)).toEqual([
      'Owner-user',
      { action: GameAction.UpdateGuild, guild },
    ]);
  });

  it('syncs member details and leaves invited players unaffiliated', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    const invited = makePlayer('Inv');
    online(invited);
    await g.guildMemberInvite(owner, invited);
    expect(invited.guildId).toBe(guild._id.toHexString());
    expect(invited.affiliation).toBe('');

    (owner as any).level = 9;
    clear();
    g.guildPlayerSync(owner);
    expect(g.guildMemberForPlayerGet(guild, owner)?.playerLevel).toBe(9);
    expect(state.saved).toEqual([guild]);
    expect(state.sockets.map((s) => s[0])).toEqual(['Owner-user', 'Inv-user']);

    clear();
    g.guildPlayerSync(makePlayer('Nobody'));
    expect(state.saved).toEqual([]);
  });

  it('adds a member as invited by default', async () => {
    const guild = await createOwned(makePlayer('Owner'));
    const p = makePlayer('P');
    g.guildMemberAdd(guild, p);
    expect(g.guildMemberForPlayerGet(guild, p)).toMatchObject({
      playerRole: GuildRole.Invited,
      playerLevel: 5,
      playerName: 'P',
    });
  });

  it('clears a player with no guild', () => {
    const player = makePlayer('P');
    player.guildId = 'old';
    player.affiliation = 'old';
    g.guildPlayerSet(player);
    expect(player.guildId).toBe('');
    expect(player.affiliation).toBe('');
    expect(g.guildForPlayerGet(player)).toBeUndefined();
  });

  it('invites, accepts and denies', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    const a = makePlayer('A');
    await join(owner, a);
    expect(g.guildMemberForPlayerGet(guild, a)?.playerRole).toBe(
      GuildRole.Member,
    );
    expect(a.affiliation).toBe('Name [TAG]');
    expect(lastMessage('A')).toBe(
      "You've accepted the invite to the guild: Name [TAG]!",
    );

    const b = makePlayer('B');
    online(b);
    await g.guildMemberInvite(owner, b);
    expect(lastMessage('Owner')).toBe('You invited B to join your guild!');
    clear();
    await g.guildInviteDeny(b);
    expect(g.guildMemberForPlayerGet(guild, b)).toBeUndefined();
    expect(b.guildId).toBe('');
    expect(state.logs).toEqual([['TAG', 'Denied guild invite.', 'B']]);
    expect(state.sockets.at(-1)).toEqual([
      'B-user',
      { action: GameAction.UpdateGuild, guild: null },
    ]);
  });

  it('refuses invites without rank, duplicates, guilded targets and over the cap', async () => {
    const owner = makePlayer('Owner');
    await createOwned(owner);
    const member = makePlayer('M');
    await join(owner, member);

    await g.guildMemberInvite(member, makePlayer('X'));
    expect(lastMessage('M')).toBe('You do not have permission to do that!');

    const other = makePlayer('Other');
    await createOwned(other, 'OTH');
    await g.guildMemberInvite(owner, other);
    expect(lastMessage('Owner')).toBe('That player already has a guild!');

    const c = makePlayer('C');
    await g.guildMemberInvite(owner, c);
    expect(lastMessage('Owner')).toBe('You invited C to join your guild!');
    await g.guildMemberInvite(owner, c);
    expect(lastMessage('Owner')).toBe('That player already has a guild!');
    c.guildId = '';
    await g.guildMemberInvite(owner, c);
    expect(lastMessage('Owner')).toBe('You already invited that player!');

    await g.guildMemberInvite(owner, makePlayer('D'));
    expect(lastMessage('Owner')).toBe(
      "You have reached the member cap (3) and can't invite any more members!",
    );
  });

  it('does not let a member accept or deny twice', async () => {
    const owner = makePlayer('Owner');
    await createOwned(owner);
    const a = makePlayer('A');
    await join(owner, a);
    clear();
    await g.guildInviteAccept(a);
    await g.guildInviteDeny(a);
    expect(state.logs).toEqual([]);
  });

  it('keeps the only owner from leaving and lets members leave', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    await g.guildLeave(owner);
    expect(lastMessage('Owner')).toBe(
      'You cannot leave as the only owner. You must disband or make someone else an owner, first!',
    );

    const a = makePlayer('A');
    await join(owner, a);
    await g.guildLeave(a);
    expect(g.guildMemberForPlayerGet(guild, a)).toBeUndefined();
    expect(a.guildId).toBe('');
    expect(lastMessage('A')).toBe('You left your guild.');
  });

  it('kicks only lower ranks and never self', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    const a = makePlayer('A');
    const b = makePlayer('B');
    await join(owner, a);
    await join(owner, b);

    await g.guildMemberKick(a, b.uuid);
    expect(lastMessage('A')).toBe('You do not have permission to do that!');

    await g.guildMemberPromote(owner, a.uuid);
    await g.guildMemberKick(a, owner.uuid);
    expect(lastMessage('A')).toBe('You can only kick members below your rank!');
    clear();
    await g.guildMemberKick(a, a.uuid);
    expect(state.messages).toEqual([]);

    await g.guildMemberPromote(owner, b.uuid);
    await g.guildMemberKick(a, b.uuid);
    expect(lastMessage('A')).toBe('You can only kick members below your rank!');
    await g.guildMemberDemote(owner, b.uuid);
    clear();

    await g.guildMemberKick(a, b.uuid);
    expect(g.guildMemberForPlayerByIdGet(guild, b.uuid)).toBeUndefined();
    expect(b.guildId).toBe('');
    expect(lastMessage('A')).toBe('You kicked B!');
    expect(state.logs).toEqual([['TAG', 'Removed B from guild.', 'A']]);
  });

  it('promotes and demotes one step at a time', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    const a = makePlayer('A');
    await join(owner, a);
    const role = () => g.guildMemberForPlayerGet(guild, a)?.playerRole;

    await g.guildMemberPromote(owner, a.uuid);
    expect(role()).toBe(GuildRole.Administrator);
    await g.guildMemberPromote(owner, a.uuid);
    expect(role()).toBe(GuildRole.Owner);
    expect(lastMessage('Owner')).toBe('You promoted A!');
    await g.guildMemberDemote(owner, a.uuid);
    expect(role()).toBe(GuildRole.Administrator);
    await g.guildMemberDemote(owner, a.uuid);
    expect(role()).toBe(GuildRole.Member);
    expect(lastMessage('Owner')).toBe('You demoted A!');

    await g.guildMemberPromote(a, owner.uuid);
    expect(lastMessage('A')).toBe('You do not have permission to do that!');

    const inv = makePlayer('Inv');
    online(inv);
    await g.guildMemberInvite(owner, inv);
    await g.guildMemberPromote(owner, inv.uuid);
    expect(lastMessage('Owner')).toBe('They need to join first!');
    await g.guildMemberDemote(owner, inv.uuid);
    expect(lastMessage('Owner')).toBe('They need to join first!');

    clear();
    await g.guildMemberDemote(owner, owner.uuid);
    expect(g.guildMemberForPlayerGet(guild, owner)?.playerRole).toBe(
      GuildRole.Owner,
    );
    expect(state.logs).toEqual([]);
  });

  it('moves gold in and out of the treasury', async () => {
    const owner = makePlayer('Owner', 100);
    const guild = await createOwned(owner);

    expect(await g.guildTreasuryAdd(owner, -40.2)).toBe(true);
    expect(guild.treasury).toBe(41);
    expect(owner.currency[Currency.Gold]).toBe(59);
    expect(state.logs.at(-1)).toEqual([
      'TAG',
      'Added 41 gold to treasury.',
      'Owner',
    ]);

    expect(await g.guildTreasuryAdd(owner, 60)).toBe(false);
    expect(await g.guildTreasuryAdd(owner, 1)).toBe(true);
    expect(await g.guildTreasuryRemove(owner, 1)).toBe(true);
    expect(guild.treasury).toBe(41);
    expect(lastMessage('Owner')).toBe('Not enough to add to treasury!');
    expect(await g.guildTreasuryAdd(owner, 0)).toBe(false);

    expect(await g.guildTreasuryRemove(owner, 42)).toBe(false);
    expect(lastMessage('Owner')).toBe('Not enough to take from treasury!');
    expect(await g.guildTreasuryRemove(owner, 0)).toBe(false);
    expect(await g.guildTreasuryRemove(owner, 41)).toBe(true);
    expect(guild.treasury).toBe(0);
    expect(owner.currency[Currency.Gold]).toBe(100);
    expect(state.logs.at(-1)).toEqual([
      'TAG',
      'Removed 41 from treasury.',
      'Owner',
    ]);

    const a = makePlayer('A', 10);
    await join(owner, a);
    await g.guildTreasuryAdd(a, 10);
    expect(await g.guildTreasuryRemove(a, 5)).toBe(false);
    expect(lastMessage('A')).toBe('You do not have permission to do that!');
    expect(await g.guildTreasuryAdd(makePlayer('None', 5), 5)).toBe(false);
  });

  it('sets a truncated MOTD only for admins', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    await g.guildMOTDUpdate(owner, 'x'.repeat(300));
    expect(guild.motd).toBe('x'.repeat(250));
    const a = makePlayer('A');
    await join(owner, a);
    await g.guildMOTDUpdate(a, 'nope');
    expect(guild.motd).toBe('x'.repeat(250));
  });

  it('leaves an account alone while it plays another character', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    const a = makePlayer('A');
    const b = makePlayer('B');
    await join(owner, a);
    await join(owner, b);

    const alt = makePlayer('Alt');
    alt.username = a.username;
    alt.guildId = 'other';
    alt.affiliation = 'Other [OTH]';
    state.online[a.username] = alt;

    await g.guildMemberKick(owner, a.uuid);
    expect(g.guildMemberForPlayerByIdGet(guild, a.uuid)).toBeUndefined();
    expect(alt.guildId).toBe('other');

    state.online[b.username] = alt;
    await g.guildDisband(owner);
    expect(alt.guildId).toBe('other');
    expect(alt.affiliation).toBe('Other [OTH]');
  });

  it('disbands for owners and clears online members', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    const a = makePlayer('A');
    await join(owner, a);

    await g.guildDisband(a);
    expect(lastMessage('A')).toBe('You do not have permission to do that!');

    clear();
    await g.guildDisband(owner);
    expect(state.deleted).toEqual([guild]);
    expect(g.guildByIdGet(guild._id.toHexString())).toBeUndefined();
    expect(a.guildId).toBe('');
    expect(a.affiliation).toBe('');
    expect(state.refreshed).toEqual(['Owner', 'A']);
    expect(lastMessage('Owner')).toBe(
      "You've successfully disbanded a guild: Name [TAG]!",
    );

    await g.guildDisband(owner);
    expect(lastMessage('Owner')).toBe("You don't have a guild!");
  });

  it('never deletes auto guilds or acts on their members', async () => {
    g.guildsAutoCreate();
    await Promise.resolve();
    await Promise.resolve();
    expect(state.saved.map((s) => s.tag)).toEqual(['GM', 'TEST']);
    await g.guildsLoad();
    const owner = makePlayer('Owner');
    const gm = state.saved[0];
    await g.guildDelete(gm);
    expect(state.deleted).toEqual([]);

    state.stored = [gm];
    await g.guildsLoad();
    g.guildMemberAdd(gm, owner, GuildRole.Owner);
    g.guildPlayerSet(owner);
    clear();
    const target = makePlayer('T');
    await g.guildMemberInvite(owner, target);
    await g.guildLeave(owner);
    await g.guildMemberKick(owner, target.uuid);
    await g.guildMemberPromote(owner, target.uuid);
    await g.guildMemberDemote(owner, target.uuid);
    await g.guildInviteAccept(owner);
    await g.guildInviteDeny(owner);
    expect(state.messages).toEqual([]);
    expect(state.logs).toEqual([]);
  });

  it('sends the newest 30 audit log entries', async () => {
    const owner = makePlayer('Owner');
    await createOwned(owner);
    state.auditLog = Array.from({ length: 40 }, (_, i) => ({ timestamp: i }));
    await g.guildAuditLogSend(owner);
    const [username, data] = state.sockets.at(-1) as [string, any];
    expect(username).toBe('Owner-user');
    expect(data.action).toBe(GameAction.UpdateGuildAuditLog);
    expect(data.auditLog.map((e: any) => e.timestamp)).toEqual(
      Array.from({ length: 30 }, (_, i) => 39 - i),
    );

    clear();
    await g.guildAuditLogSend(makePlayer('None'));
    expect(state.sockets).toEqual([]);
  });

  it('messages online members only', async () => {
    const owner = makePlayer('Owner');
    const guild = await createOwned(owner);
    const a = makePlayer('A');
    await join(owner, a);
    delete state.online[a.username];
    clear();
    g.guildMessageSend(guild, 'hi');
    expect(state.messages).toEqual([['Owner', 'hi']]);
    expect(g.guildMembersGet(guild)).toHaveLength(2);
  });
});
