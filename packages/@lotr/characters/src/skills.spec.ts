import {
  calcSkillLevelForCharacter,
  calcTradeskillLevelForCharacter,
} from '@lotr/exp';
import type { ICharacter, IPlayer, Skill, Tradeskill } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { achievementsCheckAll } from './achievements';
import {
  getSkillLevel,
  playerSkillTrain,
  playerSkillTrainingBuy,
  playerTradeskillGain,
} from './skills';
import { isDead } from './status';
import { getStat } from './stats';

// Mock the dependencies
vi.mock('@lotr/exp', () => ({
  calcSkillLevelForCharacter: vi.fn(),
  calcTradeskillLevelForCharacter: vi.fn(),
}));

vi.mock('./achievements', () => ({
  achievementsCheckAll: vi.fn(),
}));

vi.mock('./status', () => ({
  isDead: vi.fn(),
}));

vi.mock('./stats', () => ({
  getStat: vi.fn(),
}));

describe('Skill Functions', () => {
  const createMockCharacter = (): ICharacter =>
    ({
      uuid: 'test-char',
      name: 'Test Character',
    }) as unknown as ICharacter;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(calcSkillLevelForCharacter).mockReturnValue(10);
    vi.mocked(getStat).mockReturnValue(5);
  });

  describe('getSkillLevel', () => {
    it('should return sum of base skill level and bonus stat', () => {
      const character = createMockCharacter();
      const skill = 'Sword' as Skill;

      const result = getSkillLevel(character, skill);

      expect(result).toBe(15); // 10 (base) + 5 (bonus)
    });

    it('should call calcSkillLevelForCharacter with correct parameters', () => {
      const character = createMockCharacter();
      const skill = 'Dagger' as Skill;

      getSkillLevel(character, skill);

      expect(vi.mocked(calcSkillLevelForCharacter)).toHaveBeenCalledWith(
        character,
        skill,
      );
    });

    it('should call getStat with correct parameters', () => {
      const character = createMockCharacter();
      const skill = 'Mace' as Skill;

      getSkillLevel(character, skill);

      expect(vi.mocked(getStat)).toHaveBeenCalledWith(character, 'maceBonus');
    });

    it('should work with different skill names', () => {
      const character = createMockCharacter();
      const skills = ['Sword', 'Dagger', 'Staff', 'Bow'] as unknown as Skill[];

      skills.forEach((skill) => {
        const result = getSkillLevel(character, skill);
        expect(result).toBe(15);
      });
    });

    it('should convert skill name to lowercase for bonus stat', () => {
      const character = createMockCharacter();
      const skill = 'ThrowingWeapon' as Skill;

      getSkillLevel(character, skill);

      expect(vi.mocked(getStat)).toHaveBeenCalledWith(
        character,
        'throwingweaponBonus',
      );
    });

    it('should handle skill names with complex formatting', () => {
      const character = createMockCharacter();
      const complexSkill = 'TwoHanded' as Skill;

      getSkillLevel(character, complexSkill);

      expect(vi.mocked(getStat)).toHaveBeenCalledWith(
        character,
        'twohandedBonus',
      );
    });

    it('should work when base skill level is zero', () => {
      vi.mocked(calcSkillLevelForCharacter).mockReturnValueOnce(0);
      const character = createMockCharacter();
      const skill = 'Sword' as Skill;

      const result = getSkillLevel(character, skill);

      expect(result).toBe(5); // 0 (base) + 5 (bonus)
    });

    it('should work when bonus stat is zero', () => {
      vi.mocked(getStat).mockReturnValueOnce(0);
      const character = createMockCharacter();
      const skill = 'Sword' as Skill;

      const result = getSkillLevel(character, skill);

      expect(result).toBe(10); // 10 (base) + 0 (bonus)
    });

    it('should handle negative base skill levels', () => {
      vi.mocked(calcSkillLevelForCharacter).mockReturnValueOnce(-3);
      const character = createMockCharacter();
      const skill = 'Sword' as Skill;

      const result = getSkillLevel(character, skill);

      expect(result).toBe(2); // -3 (base) + 5 (bonus)
    });

    it('should handle negative bonus stats', () => {
      vi.mocked(getStat).mockReturnValueOnce(-2);
      const character = createMockCharacter();
      const skill = 'Sword' as Skill;

      const result = getSkillLevel(character, skill);

      expect(result).toBe(8); // 10 (base) + (-2) (bonus)
    });

    it('should handle large skill values', () => {
      vi.mocked(calcSkillLevelForCharacter).mockReturnValueOnce(999);
      vi.mocked(getStat).mockReturnValueOnce(100);
      const character = createMockCharacter();
      const skill = 'Sword' as Skill;

      const result = getSkillLevel(character, skill);

      expect(result).toBe(1099);
    });
  });
});

describe('playerSkillTrain', () => {
  const makeTrainee = (paidSkills: Record<string, number>): IPlayer =>
    ({ paidSkills }) as unknown as IPlayer;

  it('adds to existing paid skill', () => {
    const player = makeTrainee({ Sword: 10 });
    playerSkillTrain(player, 'Sword' as Skill, 5);
    expect(player.paidSkills['Sword']).toBe(15);
  });

  it('starts missing paid skill at 0', () => {
    const player = makeTrainee({});
    playerSkillTrain(player, 'Sword' as Skill, 5);
    expect(player.paidSkills['Sword']).toBe(5);
  });

  it('resets a NaN paid skill to the trained amount', () => {
    const player = makeTrainee({ Sword: NaN });
    playerSkillTrain(player, 'Sword' as Skill, 5);
    expect(player.paidSkills['Sword']).toBe(5);
  });
});

describe('playerTradeskillGain', () => {
  const makeCrafter = (tradeskills: Record<string, number> = {}) =>
    ({ tradeskills }) as unknown as IPlayer;
  const levels = (...values: number[]) =>
    values.forEach((v) =>
      vi.mocked(calcTradeskillLevelForCharacter).mockReturnValueOnce(v),
    );

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isDead).mockReturnValue(false);
  });

  it('adds gained skill under the lowercased name', () => {
    const player = makeCrafter({ alchemy: 3 });
    levels(1, 1);
    playerTradeskillGain(player, 'Alchemy' as Tradeskill, 4);
    expect(player.tradeskills).toEqual({ alchemy: 7 });
    expect(calcTradeskillLevelForCharacter).toHaveBeenCalledWith(
      player,
      'Alchemy',
    );
    expect(achievementsCheckAll).not.toHaveBeenCalled();
  });

  it('starts from zero, never drops below zero and ignores bad numbers', () => {
    const player = makeCrafter({ gemcrafting: 2 });
    playerTradeskillGain(player, 'Weavefabricating' as Tradeskill, 3);
    playerTradeskillGain(player, 'Gemcrafting' as Tradeskill, -5);
    playerTradeskillGain(player, 'Alchemy' as Tradeskill, NaN);
    expect(player.tradeskills).toEqual({
      weavefabricating: 3,
      gemcrafting: 0,
      alchemy: 0,
    });
  });

  it('checks achievements when a new level is a multiple of 5', () => {
    const player = makeCrafter();
    levels(4, 5);
    playerTradeskillGain(player, 'Alchemy' as Tradeskill, 1);
    expect(achievementsCheckAll).toHaveBeenCalledWith(player);
    vi.mocked(achievementsCheckAll).mockClear();
    levels(5, 6, 10, 10);
    playerTradeskillGain(player, 'Alchemy' as Tradeskill, 1);
    playerTradeskillGain(player, 'Alchemy' as Tradeskill, 1);
    expect(achievementsCheckAll).not.toHaveBeenCalled();
  });

  it('does nothing for the dead or without a skill', () => {
    const player = makeCrafter();
    playerTradeskillGain(player, '' as Tradeskill, 1);
    vi.mocked(isDead).mockReturnValue(true);
    playerTradeskillGain(player, 'Alchemy' as Tradeskill, 1);
    expect(player.tradeskills).toEqual({});
  });
});

describe('playerSkillTrainingBuy', () => {
  it('takes only the coins that buy whole points', () => {
    expect(playerSkillTrainingBuy(12, 5)).toEqual({
      gained: 2,
      coinsTaken: 10,
    });
    expect(playerSkillTrainingBuy(10, 5)).toEqual({
      gained: 2,
      coinsTaken: 10,
    });
    expect(playerSkillTrainingBuy(7, 1)).toEqual({ gained: 7, coinsTaken: 7 });
  });

  it('takes nothing when the coins buy no training', () => {
    expect(playerSkillTrainingBuy(4, 5)).toEqual({ gained: 0, coinsTaken: 0 });
  });

  it('rounds the price of a fractional rate up', () => {
    expect(playerSkillTrainingBuy(4, 1.5)).toEqual({
      gained: 2,
      coinsTaken: 3,
    });
  });
});
