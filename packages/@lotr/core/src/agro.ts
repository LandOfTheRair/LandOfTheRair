import { getStat, isPet, isPlayer } from '@lotr/characters';
import { hasEffect } from '@lotr/effects';
import { effectRemoveByName } from '@lotr/effects-engine';
import type { ICharacter, INPC, IPlayer } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { worldPartyMembersInRange } from '@lotr/world';

export function agroAdd(char: ICharacter, target: ICharacter, amount: number) {
  if ((char as INPC).owner && target === (char as INPC).owner) return;
  if ((target as INPC).owner && char === (target as INPC).owner) return;
  if (
    (char as INPC).monsterGroup &&
    (target as INPC).monsterGroup &&
    (char as INPC).monsterGroup === (target as INPC).monsterGroup
  ) {
    return;
  }

  // boost by both sides threat multiplier
  const amountMult =
    1 +
    getStat(char, Stat.ThreatMultiplier) +
    getStat(target, Stat.ThreatMultiplier);
  amount *= amountMult;

  if (hasEffect(char, 'Invisibility')) {
    effectRemoveByName(char, 'Invisibility');
  }

  if (hasEffect(char, 'Shadowmeld')) {
    effectRemoveByName(char, 'Shadowmeld');
  }

  if (amount < 0) return;

  const modifyAgro = (
    agroChar: ICharacter,
    agroTarget: ICharacter,
    modAmount: number,
  ) => {
    agroChar.agro[agroTarget.uuid] =
      (agroChar.agro[agroTarget.uuid] || 0) + modAmount;

    if (agroChar.agro[agroTarget.uuid]! <= 0) {
      delete agroChar.agro[agroTarget.uuid];
    }
  };

  modifyAgro(char, target, amount);
  modifyAgro(target, char, amount);

  if (isPlayer(char) && !isPlayer(target)) {
    worldPartyMembersInRange(char as IPlayer).forEach((otherPlayer) => {
      modifyAgro(target, otherPlayer, 1);
      modifyAgro(otherPlayer, target, 1);
    });
  }

  if (isPlayer(target) && !isPlayer(char)) {
    worldPartyMembersInRange(target as IPlayer).forEach((otherPlayer) => {
      modifyAgro(char, otherPlayer, 1);
      modifyAgro(otherPlayer, char, 1);
    });
  }

  if (isPet(char)) {
    const owner = (char as INPC).owner;
    if (owner) {
      agroAdd(owner, target, amount);
    }
  }
}

export function agroClear(char: ICharacter, target: ICharacter) {
  delete char.agro[target.uuid];

  if (isPlayer(target) && !isPlayer(char)) {
    worldPartyMembersInRange(target as IPlayer).forEach((otherPlayer) => {
      delete char.agro[otherPlayer.uuid];
    });
  }
}

// a dead npc's id would otherwise stay in the agro of everyone it fought
export function agroForgetCharacter(
  char: ICharacter,
  characterGet: (uuid: string) => ICharacter | undefined,
): void {
  Object.keys(char.agro).forEach((uuid) => {
    const other = characterGet(uuid);
    if (other) delete other.agro[char.uuid];
  });

  char.agro = {};
}
