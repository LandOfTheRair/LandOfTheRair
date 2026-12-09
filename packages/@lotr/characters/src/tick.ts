import type { ICharacter, INPC } from '@lotr/interfaces';
import { Allegiance } from '@lotr/interfaces';
import { heal } from './health';
import { mana } from './mana';
import { regenHPGet, regenMPGet } from './regen';
import { isDead } from './status';

// tick the character - do regen
export function characterTick(character: ICharacter, tick: number): void {
  if (isDead(character)) return;

  if (character.combatTicks > 0) {
    character.combatTicks--;
  }

  if (character.spellChannel) {
    character.spellChannel.ticks--;
    if (character.spellChannel.ticks <= 0) {
      character.spellChannel.callback();
      delete character.spellChannel;
    }
  }

  if (tick % 5 === 0) {
    const hpRegen = regenHPGet(character);
    const mpRegen = regenMPGet(character);

    if (character.hp.current + hpRegen > 0) heal(character, hpRegen);
    mana(character, mpRegen);
  }
}

export function npcTick(npc: INPC, tick: number): void {
  if (npc.allegiance === Allegiance.NaturalResource) return;

  characterTick(npc, tick);
}
