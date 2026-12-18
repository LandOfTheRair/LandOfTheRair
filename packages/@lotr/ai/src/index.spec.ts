import { aiBehaviorGet, npcBehaviorGet } from '@lotr/core';
import { BehaviorType } from '@lotr/interfaces';
import { describe, expect, it } from 'vitest';
import { AllAIBehaviors, aiRegisterAll } from './index';

describe('aiRegisterAll', () => {
  aiRegisterAll();

  it('registers every spawner ai under its setting name', () => {
    expect(Object.keys(AllAIBehaviors)).toHaveLength(9);
    Object.entries(AllAIBehaviors).forEach(([name, ai]) =>
      expect(aiBehaviorGet(name)).toBe(ai),
    );
  });

  it('registers a class for every npc behavior type', () => {
    Object.values(BehaviorType).forEach((type) =>
      expect(npcBehaviorGet(type), type).toBeTypeOf('function'),
    );
  });
});
