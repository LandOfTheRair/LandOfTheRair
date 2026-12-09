import type { IPlayer } from '@lotr/interfaces';
import { Stat } from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { playerExpGain, playerExpLose } from './player.exp';

const mocks = vi.hoisted(() => ({
  dead: false,
  bonus: 0,
  eventBonus: 0,
  premiumMult: 1,
  maxExp: 1000000,
  trinketExpGain: vi.fn(),
}));

vi.mock('./stats', () => ({ getStat: () => mocks.bonus }));
vi.mock('./status', () => ({ isDead: () => mocks.dead }));
vi.mock('./trinket', () => ({ trinketExpGain: mocks.trinketExpGain }));
vi.mock('@lotr/world', () => ({
  worldEventStatGet: (stat: Stat) =>
    stat === Stat.XPBonusPercent ? mocks.eventBonus : -999,
}));
vi.mock('@lotr/premium', () => ({
  premiumXpGained: (_p: IPlayer, v: number) => v * mocks.premiumMult,
}));
vi.mock('@lotr/content', () => ({ settingGetMaxExp: () => mocks.maxExp }));

const makeExpPlayer = (exp = 100): IPlayer =>
  ({ exp, gainingAXP: false }) as unknown as IPlayer;

describe('playerExpGain', () => {
  beforeEach(() => {
    Object.assign(mocks, {
      dead: false,
      bonus: 0,
      eventBonus: 0,
      premiumMult: 1,
      maxExp: 1000000,
    });
    mocks.trinketExpGain.mockClear();
  });

  it('adds xp and passes the gain to the trinket', () => {
    const player = makeExpPlayer();
    playerExpGain(player, 50);
    expect(player.exp).toBe(150);
    expect(mocks.trinketExpGain).toHaveBeenCalledWith(player, 50);
  });

  it('applies stat and event bonus percents, then premium, then floors', () => {
    mocks.bonus = 10;
    mocks.eventBonus = 15;
    mocks.premiumMult = 1.5;
    const player = makeExpPlayer();
    playerExpGain(player, 99);
    // 99 + floor(0.25 * 99) = 123, * 1.5 = 184.5, floored to 184
    expect(player.exp).toBe(284);
    expect(mocks.trinketExpGain).toHaveBeenCalledWith(player, 184);
  });

  it('ignores gains while gaining axp or dead', () => {
    const axp = makeExpPlayer();
    axp.gainingAXP = true;
    playerExpGain(axp, 50);
    mocks.dead = true;
    const dead = makeExpPlayer();
    playerExpGain(dead, 50);
    expect([axp.exp, dead.exp]).toEqual([100, 100]);
    expect(mocks.trinketExpGain).not.toHaveBeenCalled();
  });

  it('still applies a zero gain while gaining axp', () => {
    const player = makeExpPlayer(10.5);
    player.gainingAXP = true;
    playerExpGain(player, 0);
    expect(player.exp).toBe(10);
    expect(mocks.trinketExpGain).toHaveBeenCalledWith(player, 0);
  });

  it('applies losses while gaining axp or dead, without bonuses', () => {
    mocks.dead = true;
    mocks.bonus = 100;
    mocks.premiumMult = 2;
    const player = makeExpPlayer();
    player.gainingAXP = true;
    playerExpGain(player, -30);
    expect(player.exp).toBe(70);
    expect(mocks.trinketExpGain).toHaveBeenCalledWith(player, -30);
  });

  it('clamps xp between 1 and the max', () => {
    mocks.maxExp = 120;
    const low = makeExpPlayer();
    playerExpGain(low, -500);
    const high = makeExpPlayer();
    playerExpGain(high, 50);
    expect([low.exp, high.exp]).toEqual([1, 120]);
  });

  it('floors fractional results', () => {
    const player = makeExpPlayer(10.7);
    playerExpGain(player, -0.5);
    expect(player.exp).toBe(10);
  });
});

describe('playerExpLose', () => {
  it('removes xp', () => {
    const player = makeExpPlayer();
    playerExpLose(player, 40);
    expect(player.exp).toBe(60);
  });
});
