import { coreSettings } from '@lotr/content';
import { wsSendToSocket } from '@lotr/transmission';
import { gainCurrency, hasCurrency, loseCurrency } from '@lotr/currency';
import type { IGuild, IGuildMember, IPlayer } from '@lotr/interfaces';
import { Currency, GameAction, GuildLevel, GuildRole } from '@lotr/interfaces';
import { cleanNumber } from '@lotr/shared';
import { sortBy } from 'lodash';
import {
  Guild,
  ObjectId,
  dbFindMany,
  dbGuildDelete,
  dbGuildLogAdd,
  dbGuildLogsGet,
  dbSave,
} from '@lotr/db';
import { messageSendSimple } from '@lotr/messages';
import { worldPlayerGet, worldPlayerMapStateRefresh } from '@lotr/world';

const autoGuilds: IGuild[] = [
  {
    level: 0,
    members: {},
    motd: '',
    name: 'Game Masters',
    tag: 'GM',
    timestamp: 0,
    treasury: 0,
  },
  {
    level: 0,
    members: {},
    motd: '',
    name: 'Testers',
    tag: 'TEST',
    timestamp: 0,
    treasury: 0,
  },
];

const guilds: Record<string, Guild> = {};

// get a guild by id (if possible)
export function guildByTagGet(tag: string): Guild | undefined {
  return Object.values(guilds).find((g) => g.tag === tag);
}

export function guildMemberAdd(
  guild: Guild,
  member: IPlayer,
  role = GuildRole.Invited,
) {
  guild.members[member.uuid] = {
    playerClass: member.baseClass,
    playerId: member.uuid,
    playerLevel: member.level,
    playerName: member.name,
    playerUsername: member.username,
    playerRole: role,
    joinedAt: new Date(),
  };
}

async function guildInsert(
  owner: IPlayer | undefined,
  name: string,
  tag: string,
): Promise<Guild | undefined> {
  const entry = new Guild();
  entry._id = new ObjectId();
  entry.timestamp = Date.now();

  entry.name = name;
  entry.tag = tag;
  entry.motd = `Welcome to ${name} [${tag}]!`;
  entry.treasury = 0;
  entry.level = GuildLevel.Basic;
  entry.members = {};

  if (owner) {
    guildMemberAdd(entry, owner, GuildRole.Owner);
  }

  await dbSave(entry);

  return entry;
}

export function guildsAutoCreate() {
  autoGuilds.forEach((guild) => {
    if (guildByTagGet(guild.tag)) return;

    guildInsert(undefined, guild.name, guild.tag);
  });
}

function guildIsAuto(guild: Guild): boolean {
  return ['TEST', 'GM'].includes(guild.tag);
}

// get a guild by id (if possible)
export function guildByIdGet(id: string): Guild | undefined {
  return guilds[id];
}

// get a guild member ref for a specific player by id
export function guildMemberForPlayerByIdGet(
  guild: Guild,
  id: string,
): IGuildMember | undefined {
  return guild.members[id];
}

// get a guild member ref for a specific player
export function guildMemberForPlayerGet(
  guild: Guild,
  player: IPlayer,
): IGuildMember | undefined {
  return guildMemberForPlayerByIdGet(guild, player.uuid);
}

// set the guild id for a player
export function guildPlayerSet(player: IPlayer) {
  player.guildId = '';
  player.affiliation = '';

  Object.values(guilds).forEach((guild) => {
    if (!guildMemberForPlayerGet(guild, player)) return;

    player.guildId = guild._id.toHexString();
  });

  if (player.guildId) {
    const guild = guildByIdGet(player.guildId);
    if (!guild) return;

    const member = guildMemberForPlayerGet(guild, player);
    if (!member || member.playerRole === GuildRole.Invited) return;

    player.affiliation = `${guild.name} [${guild.tag}]`;
  }
}

// get the members for a guild in an iterable form
export function guildMembersGet(guild: Guild): IGuildMember[] {
  return Object.values(guild.members);
}

// get a guild ref for a player (if possible)
export function guildForPlayerGet(player: IPlayer): Guild | undefined {
  if (!player.guildId) return undefined;

  return guilds[player.guildId];
}

// the account may be playing a different character than the one in the guild
function guildMemberOnlineGet(member: IGuildMember): IPlayer | undefined {
  const onlinePlayer = worldPlayerGet(member.playerUsername);
  return onlinePlayer?.uuid === member.playerId ? onlinePlayer : undefined;
}

// update a specific players guild info
export function guildUpdateSendToPlayer(player: IPlayer) {
  const guild = guildForPlayerGet(player);
  if (!guild) return;

  wsSendToSocket(player.username, {
    action: GameAction.UpdateGuild,
    guild,
  });
}

// update all guild members guild info
function guildUpdateSendToGuild(guild: Guild) {
  guildMembersGet(guild).forEach((member) => {
    const onlinePlayer = guildMemberOnlineGet(member);
    if (!onlinePlayer) return;

    guildUpdateSendToPlayer(onlinePlayer);
  });
}

// save the guild
function guildSave(guild: Guild) {
  if (!guild) return;

  dbSave(guild);

  guildUpdateSendToGuild(guild);
}

// sync player attributes with their guild equivalent
export function guildPlayerSync(player: IPlayer) {
  if (!player.guildId) return;

  const guild = guildByIdGet(player.guildId);
  if (!guild) return;

  const member = guildMemberForPlayerGet(guild, player);
  if (!member) return;

  member.playerClass = player.baseClass;
  member.playerLevel = player.level;
  member.playerName = player.name;

  guildSave(guild);
}

// send empty guild / reset to player
function guildEmptyForPlayer(player: IPlayer) {
  player.affiliation = '';
  player.guildId = '';

  wsSendToSocket(player.username, {
    action: GameAction.UpdateGuild,
    guild: null,
  });
}

// check if a member is the same as a player
function guildMemberIsTarget(check: IPlayer, member: IGuildMember): boolean {
  return check.username === member.playerUsername;
}

// load all of the guilds
export async function guildsLoad() {
  const allGuilds = await dbFindMany<Guild>(Guild, {});
  allGuilds.forEach((guild) => {
    guilds[guild._id.toHexString()] = guild;
  });
}

// log a member action for the audit log
function guildMemberActionLog(actor: IPlayer, action: string) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  dbGuildLogAdd(guild, action, actor.name);
}

// create the guild
export async function guildCreate(player: IPlayer, name: string, tag: string) {
  const guild = await guildInsert(player, name, tag);
  if (!guild) {
    messageSendSimple(player, 'Failed to create guild!');
    return;
  }

  guilds[guild._id.toHexString()] = guild;

  guildPlayerSet(player);
  guildPlayerSync(player);

  worldPlayerMapStateRefresh(player);

  guildMemberActionLog(player, `Created guild.`);

  messageSendSimple(
    player,
    `You've successfully created a guild: ${name} [${tag}]!`,
  );
}

// delete the guild (called by disband)
export async function guildDelete(guild: Guild) {
  if (guildIsAuto(guild)) return;

  guildMembersGet(guild).forEach((member) => {
    const onlinePlayer = guildMemberOnlineGet(member);
    if (!onlinePlayer) return;

    onlinePlayer.guildId = '';
    onlinePlayer.affiliation = '';

    worldPlayerMapStateRefresh(onlinePlayer);

    wsSendToSocket(onlinePlayer.username, {
      action: GameAction.UpdateGuild,
      guild: null,
    });
  });

  delete guilds[guild._id.toHexString()];

  return dbGuildDelete(guild);
}

// check if a guild member can do an action
function guildMemberCanDoAction(
  actor: IPlayer,
  requiredPermission: GuildRole,
): boolean {
  const guild = guildForPlayerGet(actor);
  if (!guild) return false;

  const member = guildMemberForPlayerGet(guild, actor);
  if (!member) return false;

  return member.playerRole >= requiredPermission;
}

// disband a guild
export async function guildDisband(actor: IPlayer) {
  const guild = guildForPlayerGet(actor);
  if (!guild) {
    messageSendSimple(actor, `You don't have a guild!`);
    return;
  }

  if (!guildMemberCanDoAction(actor, GuildRole.Owner)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return;
  }

  guildMemberActionLog(actor, `Disbanded guild.`);

  await guildDelete(guild);

  guildPlayerSet(actor);

  messageSendSimple(
    actor,
    `You've successfully disbanded a guild: ${guild.name} [${guild.tag}]!`,
  );
}

// change a guild members permission level
function guildMemberPermissionChange(actor: IPlayer, newPermission: GuildRole) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  const member = guildMemberForPlayerGet(guild, actor);
  if (!member) return;

  member.playerRole = newPermission;

  guildPlayerSync(actor);
  guildSave(guild);
}

// remove a guild member by id rather than player ref
function guildMemberRemoveById(guild: Guild, uuid: string) {
  delete guild.members[uuid];
}

// remove a guild member
function guildMemberRemove(guild: Guild, member: IPlayer) {
  guildMemberRemoveById(guild, member.uuid);
}

// invite a new member to the guild
export async function guildMemberInvite(actor: IPlayer, target: IPlayer) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  if (guildIsAuto(guild)) return;

  const targetGuild = guildForPlayerGet(target);
  if (targetGuild) {
    messageSendSimple(actor, 'That player already has a guild!');
    return;
  }

  if (!guildMemberCanDoAction(actor, GuildRole.Administrator)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return;
  }

  const existingMember = guildMemberForPlayerGet(guild, target);
  if (existingMember) {
    messageSendSimple(actor, 'You already invited that player!');
    return;
  }

  const totalMembers = guildMembersGet(guild).length;
  const memberCap = coreSettings().guild.specs.maxMembers;
  if (totalMembers >= memberCap) {
    messageSendSimple(
      actor,
      `You have reached the member cap (${memberCap}) and can't invite any more members!`,
    );
    return;
  }

  guildMemberAdd(guild, target);
  guildPlayerSet(target);
  guildMemberActionLog(actor, `Invited ${target.name} to guild.`);
  guildSave(guild);

  messageSendSimple(actor, `You invited ${target.name} to join your guild!`);

  messageSendSimple(
    target,
    `You've been invited to a guild by ${actor.name}: ${guild.name} [${guild.tag}]!`,
  );

  guildUpdateSendToPlayer(target);
}

// accept a guild invite
export async function guildInviteAccept(actor: IPlayer) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  if (guildIsAuto(guild)) return;

  if (!guildMemberCanDoAction(actor, GuildRole.Invited)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return;
  }

  const member = guildMemberForPlayerGet(guild, actor);
  if (!member) return;

  if (member.playerRole !== GuildRole.Invited) return;

  guildMemberPermissionChange(actor, GuildRole.Member);
  guildPlayerSet(actor);
  guildMemberActionLog(actor, `Accepted guild invite.`);
  guildSave(guild);

  messageSendSimple(
    actor,
    `You've accepted the invite to the guild: ${guild.name} [${guild.tag}]!`,
  );

  guildUpdateSendToPlayer(actor);
}

// deny a guild invite
export async function guildInviteDeny(actor: IPlayer) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  if (guildIsAuto(guild)) return;

  if (!guildMemberCanDoAction(actor, GuildRole.Invited)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return;
  }

  const member = guildMemberForPlayerGet(guild, actor);
  if (!member) return;

  if (member.playerRole !== GuildRole.Invited) return;

  guildMemberRemove(guild, actor);
  guildMemberActionLog(actor, `Denied guild invite.`);
  guildSave(guild);

  messageSendSimple(
    actor,
    `You've rejected the invite to the guild: ${guild.name} [${guild.tag}]!`,
  );

  guildEmptyForPlayer(actor);
}

// leave the guild
export async function guildLeave(actor: IPlayer) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  if (guildIsAuto(guild)) return;

  const member = guildMemberForPlayerGet(guild, actor);
  if (!member) return;

  const numOwners = guildMembersGet(guild).filter(
    (m) => m.playerRole >= GuildRole.Owner,
  ).length;
  if (numOwners === 1 && member.playerRole >= GuildRole.Owner) {
    messageSendSimple(
      actor,
      'You cannot leave as the only owner. You must disband or make someone else an owner, first!',
    );
    return;
  }

  guildMemberRemove(guild, actor);
  guildMemberActionLog(actor, `Left guild.`);
  guildSave(guild);

  messageSendSimple(actor, `You left your guild.`);

  guildEmptyForPlayer(actor);
}

// remove a member from the guild (eg, kick)
export async function guildMemberKick(actor: IPlayer, target: string) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  if (guildIsAuto(guild)) return;

  if (!guildMemberCanDoAction(actor, GuildRole.Administrator)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return;
  }

  const member = guildMemberForPlayerByIdGet(guild, target);
  if (!member) return;

  if (guildMemberIsTarget(actor, member)) return;

  const actorMember = guildMemberForPlayerGet(guild, actor);
  if (!actorMember || actorMember.playerRole <= member.playerRole) {
    messageSendSimple(actor, 'You can only kick members below your rank!');
    return;
  }

  guildMemberRemoveById(guild, member.playerId);
  guildMemberActionLog(actor, `Removed ${member.playerName} from guild.`);
  guildSave(guild);

  const kicked = guildMemberOnlineGet(member);
  if (kicked) guildEmptyForPlayer(kicked);

  messageSendSimple(actor, `You kicked ${member.playerName}!`);
}

// promote a guild member
export async function guildMemberPromote(actor: IPlayer, target: string) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  if (guildIsAuto(guild)) return;

  if (!guildMemberCanDoAction(actor, GuildRole.Owner)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return;
  }

  const member = guildMemberForPlayerByIdGet(guild, target);
  if (!member) return;

  if (guildMemberIsTarget(actor, member)) return;

  if (member.playerRole === GuildRole.Invited) {
    messageSendSimple(actor, 'They need to join first!');
    return;
  }

  if (member.playerRole === GuildRole.Administrator) {
    member.playerRole = GuildRole.Owner;
  }

  if (member.playerRole === GuildRole.Member) {
    member.playerRole = GuildRole.Administrator;
  }

  guildMemberActionLog(actor, `Promoted ${member.playerName}.`);
  guildSave(guild);

  messageSendSimple(actor, `You promoted ${member.playerName}!`);
}

// demote a guild member
export async function guildMemberDemote(actor: IPlayer, target: string) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  if (guildIsAuto(guild)) return;

  if (!guildMemberCanDoAction(actor, GuildRole.Owner)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return;
  }

  const member = guildMemberForPlayerByIdGet(guild, target);
  if (!member) return;

  if (member.playerRole === GuildRole.Invited) {
    messageSendSimple(actor, 'They need to join first!');
    return;
  }

  if (guildMemberIsTarget(actor, member)) return;

  if (member.playerRole === GuildRole.Administrator) {
    member.playerRole = GuildRole.Member;
  }

  if (member.playerRole === GuildRole.Owner) {
    member.playerRole = GuildRole.Administrator;
  }

  guildMemberActionLog(actor, `Demoted ${member.playerName}.`);
  guildSave(guild);

  messageSendSimple(actor, `You demoted ${member.playerName}!`);
}

// add gold to the guild treasury
export async function guildTreasuryAdd(
  actor: IPlayer,
  amount: number,
): Promise<boolean> {
  const guild = guildForPlayerGet(actor);
  if (!guild) return false;

  amount = cleanNumber(amount, 0, {
    floor: true,
    abs: true,
  });
  if (amount <= 0) {
    messageSendSimple(actor, 'Not enough to add to treasury!');
    return false;
  }

  if (!hasCurrency(actor, amount, Currency.Gold)) {
    messageSendSimple(actor, 'Not enough to add to treasury!');
    return false;
  }

  loseCurrency(actor, amount, Currency.Gold);
  guild.treasury += amount;

  guildMemberActionLog(
    actor,
    `Added ${amount.toLocaleString()} gold to treasury.`,
  );

  guildSave(guild);
  return true;
}

// remove gold from the treasury
export async function guildTreasuryRemove(
  actor: IPlayer,
  amount: number,
): Promise<boolean> {
  const guild = guildForPlayerGet(actor);
  if (!guild) return false;

  amount = cleanNumber(amount, 0, {
    floor: true,
    abs: true,
  });
  if (amount <= 0 || guild.treasury < amount) {
    messageSendSimple(actor, 'Not enough to take from treasury!');
    return false;
  }

  if (!guildMemberCanDoAction(actor, GuildRole.Administrator)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return false;
  }

  gainCurrency(actor, amount, Currency.Gold);
  guild.treasury -= amount;

  guildMemberActionLog(
    actor,
    `Removed ${amount.toLocaleString()} from treasury.`,
  );

  guildSave(guild);
  return true;
}

// update the MOTD for the guild
export async function guildMOTDUpdate(actor: IPlayer, newMOTD: string) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  newMOTD = newMOTD.substring(0, 250);

  if (!guildMemberCanDoAction(actor, GuildRole.Administrator)) {
    messageSendSimple(actor, 'You do not have permission to do that!');
    return;
  }

  guild.motd = newMOTD;

  guildMemberActionLog(actor, `Set MOTD to ${newMOTD}.`);
  guildSave(guild);
}

// get the guild audit log for viewing
export async function guildAuditLogSend(actor: IPlayer) {
  const guild = guildForPlayerGet(actor);
  if (!guild) return;

  const logEntries = await dbGuildLogsGet(guild);

  const entriesToSend = sortBy(logEntries, (entry) => -entry.timestamp).slice(
    0,
    30,
  );

  wsSendToSocket(actor.username, {
    action: GameAction.UpdateGuildAuditLog,
    auditLog: entriesToSend,
  });
}

export function guildMessageSend(guild: Guild, message: string) {
  guildMembersGet(guild).forEach((member) => {
    const onlinePlayer = guildMemberOnlineGet(member);
    if (!onlinePlayer) return;

    messageSendSimple(onlinePlayer, message);
  });
}
