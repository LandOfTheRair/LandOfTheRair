import { get, set } from 'lodash';

import type { ICharacter, INPC } from '@lotr/interfaces';

export function npcZeroTimesRegister(
  npc: INPC,
  char: ICharacter,
  attack: string,
  overrideValue?: boolean,
) {
  npc.targetDamageDone = npc.targetDamageDone || {};
  const times = get(
    npc,
    ['targetDamageDone', char.uuid, attack, 'zeroTimes'],
    0,
  );
  set(
    npc,
    ['targetDamageDone', char.uuid, attack, 'zeroTimes'],
    overrideValue ? 0 : times + 1,
  );
}

export function npcAttackDamageRegister(
  npc: INPC,
  char: ICharacter,
  attack: string,
  damage: number,
) {
  npc.targetDamageDone = npc.targetDamageDone || {};
  set(npc, ['targetDamageDone', char.uuid, attack, 'lastDamage'], damage);

  npcZeroTimesRegister(npc, char, attack, damage > 0);
}

export function npcAttackDamageGet(
  npc: INPC,
  char: ICharacter,
  attack: string,
) {
  return get(npc, ['targetDamageDone', char.uuid, attack, 'lastDamage'], -1);
}

export function npcZeroTimesGet(npc: INPC, char: ICharacter, attack: string) {
  npc.targetDamageDone = npc.targetDamageDone || {};
  return get(npc, ['targetDamageDone', char.uuid, attack, 'zeroTimes'], 0);
}
