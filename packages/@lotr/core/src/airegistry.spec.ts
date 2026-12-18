import { BehaviorType } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import type { AIConstructor, NPCBehaviorConstructor } from './airegistry';
import {
  aiBehaviorAdd,
  aiBehaviorGet,
  npcBehaviorAdd,
  npcBehaviorGet,
} from './airegistry';

describe('airegistry', () => {
  it('returns a registered spawner ai by name', () => {
    const ai = class {} as unknown as AIConstructor;
    aiBehaviorAdd('testai', ai);
    expect(aiBehaviorGet('testai')).toBe(ai);
  });

  it('returns undefined for an unknown spawner ai', () => {
    expect(aiBehaviorGet('nope')).toBeUndefined();
  });

  it('returns a registered npc behavior by type', () => {
    const behavior = class {} as unknown as NPCBehaviorConstructor;
    npcBehaviorAdd(BehaviorType.Smith, behavior);
    expect(npcBehaviorGet(BehaviorType.Smith)).toBe(behavior);
  });

  it('returns undefined for an unknown npc behavior', () => {
    expect(npcBehaviorGet('Nope' as BehaviorType)).toBeUndefined();
  });
});
