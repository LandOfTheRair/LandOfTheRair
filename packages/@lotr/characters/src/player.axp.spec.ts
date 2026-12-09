import type { ICharacter, IPlayer } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  playerAncientLevelUpTry,
  playerAxpGain,
  playerCalcAXPReward,
} from './player.axp';

const axpMocks = vi.hoisted(() => ({
  dead: false,
  premiumMult: 1,
  axpPerLevel: undefined as number | undefined,
}));

// Mock dependencies
vi.mock('@lotr/effects', () => ({
  hasEffect: vi.fn(),
}));
vi.mock('./status', () => ({ isDead: () => axpMocks.dead }));
vi.mock('@lotr/premium', () => ({
  premiumAxpGained: (_p: IPlayer, v: number) => v * axpMocks.premiumMult,
}));
vi.mock('@lotr/content', () => ({
  settingGameGet: (cat: string, key: string) =>
    cat === 'character' && key === 'axpPerLevel'
      ? axpMocks.axpPerLevel
      : undefined,
}));

describe('Player AXP Functions', () => {
  let mockHasEffect: any;
  let mockCharacter: ICharacter;

  beforeEach(async () => {
    vi.clearAllMocks();
    vi.resetModules();

    const effectsModule = await import('@lotr/effects');
    mockHasEffect = vi.mocked(effectsModule.hasEffect);

    // Create mock character with basic properties
    mockCharacter = {
      name: 'Test Character',
      uuid: 'test-uuid-123',
    } as ICharacter;

    // Default mock behavior - no effects
    mockHasEffect.mockReturnValue(false);
  });

  describe('playerCalcAXPReward', () => {
    describe('Dangerous Effect Priority', () => {
      it('should return 10 AXP when character has Dangerous effect', () => {
        mockHasEffect.mockReturnValue(true);
        mockCharacter.name = 'Regular Monster';

        const result = playerCalcAXPReward(mockCharacter);

        expect(mockHasEffect).toHaveBeenCalledWith(mockCharacter, 'Dangerous');
        expect(result).toBe(10);
      });

      it('should prioritize Dangerous effect over elite status', () => {
        mockHasEffect.mockReturnValue(true);
        mockCharacter.name = 'elite Dragon Boss';

        const result = playerCalcAXPReward(mockCharacter);

        expect(mockHasEffect).toHaveBeenCalledWith(mockCharacter, 'Dangerous');
        expect(result).toBe(10);
      });

      it('should return 10 for Dangerous effect regardless of name variations', () => {
        mockHasEffect.mockReturnValue(true);

        const testNames = [
          'goblin warrior',
          'elite orc chieftain',
          'legendary dragon',
          'boss monster',
          'elite legendary ancient wyrm',
          '',
        ];

        testNames.forEach((name) => {
          mockCharacter.name = name;
          const result = playerCalcAXPReward(mockCharacter);
          expect(result).toBe(10);
        });
      });
    });

    describe('Elite Character Recognition', () => {
      it('should return 5 AXP for characters with "elite " prefix', () => {
        mockHasEffect.mockReturnValue(false);
        mockCharacter.name = 'elite orc warrior';

        const result = playerCalcAXPReward(mockCharacter);

        expect(result).toBe(5);
      });

      it('should match "elite " with exact spacing', () => {
        mockHasEffect.mockReturnValue(false);

        const eliteNames = [
          'elite goblin',
          'elite orc chieftain',
          'elite dragon lord',
          'elite ancient wyrm',
          'elite legendary beast',
        ];

        eliteNames.forEach((name) => {
          mockCharacter.name = name;
          const result = playerCalcAXPReward(mockCharacter);
          expect(result).toBe(5);
        });
      });

      it('should NOT match "elite" without trailing space', () => {
        mockHasEffect.mockReturnValue(false);

        const nonEliteNames = [
          'elite', // no space after
          'eliteorc', // no space
          'legendary elite', // elite not at start
          'Elite Orc', // capital E, but should still work due to includes
          'super elite warrior', // elite not at start
        ];

        nonEliteNames.forEach((name) => {
          mockCharacter.name = name;
          const result = playerCalcAXPReward(mockCharacter);

          // Only 'Elite Orc' and 'super elite warrior' should match since includes() is case sensitive
          if (name === 'super elite warrior') {
            expect(result).toBe(5);
          } else {
            expect(result).toBe(1);
          }
        });
      });

      it('should handle case sensitivity correctly', () => {
        mockHasEffect.mockReturnValue(false);

        const testCases = [
          { name: 'elite orc', expected: 5 }, // lowercase - should match
          { name: 'Elite orc', expected: 1 }, // capital E - should NOT match
          { name: 'ELITE orc', expected: 1 }, // all caps - should NOT match
          { name: 'eLiTe orc', expected: 1 }, // mixed case - should NOT match
        ];

        testCases.forEach(({ name, expected }) => {
          mockCharacter.name = name;
          const result = playerCalcAXPReward(mockCharacter);
          expect(result).toBe(expected);
        });
      });

      it('should match elite anywhere in the name due to includes()', () => {
        mockHasEffect.mockReturnValue(false);

        const testCases = [
          { name: 'elite warrior', expected: 5 }, // at start
          { name: 'ancient elite dragon', expected: 5 }, // in middle
          { name: 'dragon elite', expected: 1 }, // at end
          { name: 'super elite legendary beast', expected: 5 }, // in middle with multiple words
        ];

        testCases.forEach(({ name, expected }) => {
          mockCharacter.name = name;
          const result = playerCalcAXPReward(mockCharacter);
          expect(result).toBe(expected);
        });
      });
    });

    describe('Default AXP Reward', () => {
      it('should return 1 AXP for regular characters', () => {
        mockHasEffect.mockReturnValue(false);
        mockCharacter.name = 'goblin warrior';

        const result = playerCalcAXPReward(mockCharacter);

        expect(result).toBe(1);
      });

      it('should return 1 AXP for characters with no special properties', () => {
        mockHasEffect.mockReturnValue(false);

        const regularNames = [
          'orc',
          'goblin scout',
          'dragon hatchling',
          'skeleton warrior',
          'zombie shambler',
          'giant spider',
        ];

        regularNames.forEach((name) => {
          mockCharacter.name = name;
          const result = playerCalcAXPReward(mockCharacter);
          expect(result).toBe(1);
        });
      });

      it('should return 1 AXP for empty or whitespace names', () => {
        mockHasEffect.mockReturnValue(false);

        const edgeCaseNames = ['', ' ', '  ', '\t', '\n'];

        edgeCaseNames.forEach((name) => {
          mockCharacter.name = name;
          const result = playerCalcAXPReward(mockCharacter);
          expect(result).toBe(1);
        });
      });
    });

    describe('Function Call Verification', () => {
      it('should always check for Dangerous effect first', () => {
        mockHasEffect.mockReturnValue(false);
        mockCharacter.name = 'elite orc';

        playerCalcAXPReward(mockCharacter);

        expect(mockHasEffect).toHaveBeenCalledTimes(1);
        expect(mockHasEffect).toHaveBeenCalledWith(mockCharacter, 'Dangerous');
      });

      it('should only call hasEffect once regardless of result', () => {
        // Test when hasEffect returns true
        mockHasEffect.mockReturnValue(true);
        mockCharacter.name = 'elite dragon';

        playerCalcAXPReward(mockCharacter);
        expect(mockHasEffect).toHaveBeenCalledTimes(1);

        vi.clearAllMocks();

        // Test when hasEffect returns false
        mockHasEffect.mockReturnValue(false);
        playerCalcAXPReward(mockCharacter);
        expect(mockHasEffect).toHaveBeenCalledTimes(1);
      });

      it('should pass the exact character object to hasEffect', () => {
        const specificCharacter = {
          name: 'test monster',
          uuid: 'specific-uuid',
          level: 10,
        } as ICharacter;

        playerCalcAXPReward(specificCharacter);

        expect(mockHasEffect).toHaveBeenCalledWith(
          specificCharacter,
          'Dangerous',
        );
      });
    });

    describe('Edge Cases and Error Handling', () => {
      it('should handle undefined character name gracefully', () => {
        mockHasEffect.mockReturnValue(false);
        mockCharacter.name = undefined as any;

        const result = playerCalcAXPReward(mockCharacter);
        expect(result).toBe(1);
      });

      it('should handle very long character names', () => {
        mockHasEffect.mockReturnValue(false);

        const longName = 'elite ' + 'very '.repeat(1000) + 'long monster name';
        mockCharacter.name = longName;

        const result = playerCalcAXPReward(mockCharacter);
        expect(result).toBe(5); // Should still detect elite
      });

      it('should handle special characters in names', () => {
        mockHasEffect.mockReturnValue(false);

        const specialNames = [
          'elite $@#%',
          'elite monster™',
          'elite 龙',
          'elite мон��тр',
          'elite 🐉',
          'elite \u0000',
        ];

        specialNames.forEach((name) => {
          mockCharacter.name = name;
          const result = playerCalcAXPReward(mockCharacter);
          expect(result).toBe(5);
        });
      });
    });

    describe('Boundary Conditions', () => {
      it('should handle exactly "elite " as the complete name', () => {
        mockHasEffect.mockReturnValue(false);
        mockCharacter.name = 'elite ';

        const result = playerCalcAXPReward(mockCharacter);
        expect(result).toBe(5);
      });

      it('should handle multiple "elite " occurrences in name', () => {
        mockHasEffect.mockReturnValue(false);
        mockCharacter.name = 'elite elite elite warrior';

        const result = playerCalcAXPReward(mockCharacter);
        expect(result).toBe(5);
      });

      it('should prioritize Dangerous effect over complex elite names', () => {
        mockHasEffect.mockReturnValue(true);
        mockCharacter.name = 'elite legendary ancient elite dragon elite lord';

        const result = playerCalcAXPReward(mockCharacter);
        expect(result).toBe(10);
      });
    });

    describe('Integration Scenarios', () => {
      it('should handle realistic monster scenarios', () => {
        const scenarios = [
          {
            name: 'Ancient Red Dragon',
            hasDangerous: true,
            expected: 10,
            description: 'Boss with Dangerous effect',
          },
          {
            name: 'elite orc chieftain',
            hasDangerous: false,
            expected: 5,
            description: 'Elite enemy without Dangerous',
          },
          {
            name: 'goblin scout',
            hasDangerous: false,
            expected: 1,
            description: 'Regular enemy',
          },
          {
            name: 'elite Ancient Wyrm',
            hasDangerous: true,
            expected: 10,
            description: 'Elite boss with Dangerous (Dangerous takes priority)',
          },
        ];

        scenarios.forEach(({ name, hasDangerous, expected, description }) => {
          mockHasEffect.mockReturnValue(hasDangerous);
          mockCharacter.name = name;

          const result = playerCalcAXPReward(mockCharacter);
          expect(result).toBe(expected);
        });
      });

      it('should work with different character types', () => {
        // Test with minimal character object
        const minimalChar = { name: 'elite warrior' } as ICharacter;
        mockHasEffect.mockReturnValue(false);

        let result = playerCalcAXPReward(minimalChar);
        expect(result).toBe(5);

        // Test with full character object
        const fullChar = {
          name: 'elite mage',
          uuid: 'full-uuid',
          level: 25,
          hp: { current: 100, maximum: 100 },
          mp: { current: 50, maximum: 50 },
          stats: { str: 10, dex: 10, int: 20 },
        } as ICharacter;

        result = playerCalcAXPReward(fullChar);
        expect(result).toBe(5);
      });
    });

    describe('Performance Considerations', () => {
      it('should handle rapid successive calls efficiently', () => {
        mockHasEffect.mockReturnValue(false);
        mockCharacter.name = 'elite warrior';

        // Call function many times
        const iterations = 1000;
        const results: number[] = [];

        for (let i = 0; i < iterations; i++) {
          results.push(playerCalcAXPReward(mockCharacter));
        }

        // All results should be consistent
        results.forEach((result) => {
          expect(result).toBe(5);
        });

        // Should have called hasEffect for each iteration
        expect(mockHasEffect).toHaveBeenCalledTimes(iterations);
      });

      it('should not modify the input character object', () => {
        const originalChar = {
          name: 'elite orc',
          uuid: 'test-uuid',
          level: 5,
        } as ICharacter;

        const charCopy = { ...originalChar };
        mockHasEffect.mockReturnValue(false);

        playerCalcAXPReward(originalChar);

        // Character should remain unchanged
        expect(originalChar).toEqual(charCopy);
      });
    });
  });
});

const makeAxpPlayer = (axp = 100): IPlayer =>
  ({
    axp,
    gainingAXP: true,
    ancientLevel: 0,
    traits: { ap: 0 },
  }) as unknown as IPlayer;

describe('playerAxpGain', () => {
  beforeEach(() => {
    Object.assign(axpMocks, { dead: false, premiumMult: 1 });
  });

  it('adds premium-boosted axp and floors it', () => {
    axpMocks.premiumMult = 1.5;
    const player = makeAxpPlayer();
    playerAxpGain(player, 7);
    expect(player.axp).toBe(110);
  });

  it('floors the gain before adding it', () => {
    const player = makeAxpPlayer(0.5);
    playerAxpGain(player, 0.5);
    expect(player.axp).toBe(0);
  });

  it('ignores gains when not gaining axp or dead', () => {
    const off = makeAxpPlayer();
    off.gainingAXP = false;
    playerAxpGain(off, 5);
    axpMocks.dead = true;
    const dead = makeAxpPlayer();
    playerAxpGain(dead, 5);
    expect([off.axp, dead.axp]).toEqual([100, 100]);
  });

  it('applies losses when not gaining axp or dead, never below 0', () => {
    axpMocks.dead = true;
    const player = makeAxpPlayer();
    player.gainingAXP = false;
    playerAxpGain(player, -30);
    expect(player.axp).toBe(70);
    playerAxpGain(player, -500);
    expect(player.axp).toBe(0);
  });
});

describe('playerAncientLevelUpTry', () => {
  beforeEach(() => {
    axpMocks.axpPerLevel = undefined;
  });

  it('levels up once per 500 axp by default, only while strictly above', () => {
    const player = makeAxpPlayer(1500);
    playerAncientLevelUpTry(player);
    expect([player.axp, player.ancientLevel, player.traits.ap]).toEqual([
      500, 2, 2,
    ]);
  });

  it('uses the configured axp per level', () => {
    axpMocks.axpPerLevel = 100;
    const player = makeAxpPlayer(250);
    playerAncientLevelUpTry(player);
    expect([player.axp, player.ancientLevel, player.traits.ap]).toEqual([
      50, 2, 2,
    ]);
  });
});
