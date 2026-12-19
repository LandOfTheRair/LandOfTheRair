import { characterRoll, healToFull } from '@lotr/characters';
import { itemCreate, settingGameGet } from '@lotr/content';
import type { Account } from '@lotr/db';
import {
  dbPlayerDelete,
  dbPlayerPopulate,
  ObjectId,
  Player,
  PlayerLockers,
} from '@lotr/db';
import { initializeCharacter } from '@lotr/initializers';
import type { Allegiance, BaseClass, IPlayer } from '@lotr/interfaces';
import { playerClassBecome } from './playerlevel';
import { playerSave } from './playersave';

interface PlayerCreateOptions {
  slot: number;
  name: string;
  allegiance: Allegiance;
  baseclass: BaseClass;
  gender: 'male' | 'female';
  weapons: string;
}

// a new character starts with half the xp, the skills and the locker of the one it replaces
function playerCarryoverGet(oldPlayer?: IPlayer) {
  const baseXP = settingGameGet('character', 'baseXP') ?? 1000;

  if (!oldPlayer) {
    const lockers = new PlayerLockers();
    lockers._id = new ObjectId();
    return { exp: baseXP, skills: {}, lockers };
  }

  return {
    exp: Math.max(baseXP, Math.floor(oldPlayer.exp / 2)),
    skills: oldPlayer.skills,
    lockers: oldPlayer.lockers as PlayerLockers,
  };
}

async function playerSlotClear(account: Account, slot: number) {
  const index = account.players.findIndex((char) => char?.charSlot === slot);
  if (index === -1) return;

  await dbPlayerDelete(account.players[index] as Player);
  account.players.splice(index, 1);
}

async function playerBlankCreate(account: Account): Promise<Player> {
  const player = new Player();
  Object.assign(player, initializeCharacter());
  player._id = new ObjectId();
  player._account = account._id;

  await dbPlayerPopulate(player, account);
  return player;
}

function playerChoicesApply(player: Player, options: PlayerCreateOptions) {
  player.charSlot = options.slot;
  player.name = options.name;
  player.allegiance = options.allegiance;
  player.baseClass = options.baseclass;
  player.gender = options.gender;
}

function playerRollApply(
  player: Player,
  roll: ReturnType<typeof characterRoll>,
) {
  Object.assign(player.items.equipment, roll.items);
  player.currency = { gold: roll.gold };
  player.stats = roll.stats;
  player.skills = roll.skills;
  player.traits.tp = 2;
  player.allegianceReputation[player.allegiance] =
    settingGameGet('character', 'baseRep') ?? 500;
}

function playerCarryoverApply(
  player: Player,
  { exp, skills, lockers }: ReturnType<typeof playerCarryoverGet>,
) {
  player.exp = exp;
  player.paidSkills = skills;
  player.lockers = lockers;
  player._lockers = lockers._id;
}

// create a character in a slot, replacing the one that is there
export async function playerCreate(
  account: Account,
  options: PlayerCreateOptions,
): Promise<Player> {
  const carryover = playerCarryoverGet(
    account.players.find((char) => char?.charSlot === options.slot),
  );
  await playerSlotClear(account, options.slot);

  const roll = characterRoll(options);
  const player = await playerBlankCreate(account);
  playerChoicesApply(player, options);
  playerRollApply(player, roll);
  playerCarryoverApply(player, carryover);

  playerClassBecome(player, player.baseClass);
  healToFull(player);
  player.items.sack.items = [itemCreate('Newbie Book')];

  account.players.push(player);
  await playerSave(player);

  return player;
}
