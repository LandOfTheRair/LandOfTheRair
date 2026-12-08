import type { ICharacter, INPC } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import {
  npcAttackDamageGet,
  npcAttackDamageRegister,
  npcZeroTimesGet,
  npcZeroTimesRegister,
} from './npc.damage';

const target = { uuid: 't' } as ICharacter;

describe('npc attack damage tracking', () => {
  it('defaults to no damage and no zero hits', () => {
    const npc = {} as INPC;
    expect(npcAttackDamageGet(npc, target, 'Bite')).toBe(-1);
    expect(npcZeroTimesGet(npc, target, 'Bite')).toBe(0);
    expect(npc.targetDamageDone).toEqual({});
  });

  it('counts zero-damage hits and resets on a real hit', () => {
    const npc = {} as INPC;
    npcAttackDamageRegister(npc, target, 'Bite', 0);
    npcAttackDamageRegister(npc, target, 'Bite', 0);
    expect(npcAttackDamageGet(npc, target, 'Bite')).toBe(0);
    expect(npcZeroTimesGet(npc, target, 'Bite')).toBe(2);

    npcAttackDamageRegister(npc, target, 'Bite', 7);
    expect(npcAttackDamageGet(npc, target, 'Bite')).toBe(7);
    expect(npcZeroTimesGet(npc, target, 'Bite')).toBe(0);
    expect(npcZeroTimesGet(npc, target, 'Claw')).toBe(0);
  });

  it('registers zero times on its own', () => {
    const npc = {} as INPC;
    npcZeroTimesRegister(npc, target, 'Bite');
    expect(npcZeroTimesGet(npc, target, 'Bite')).toBe(1);
  });
});
