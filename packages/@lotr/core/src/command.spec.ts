import type {
  ICharacter,
  IMacroCommandArgs,
  IServerGame,
} from '@lotr/interfaces';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SpellCommand, spellAoECenterGet } from './command';

const s = vi.hoisted(() => ({
  castsAtGround: false,
  aoe: true,
  targets: [] as ICharacter[],
  vfx: [] as unknown[],
}));

vi.mock('./spellcast', async (orig) => ({
  ...(await orig<object>()),
  spellRefGet: () => ({ castsAtGround: s.castsAtGround }),
  spellCastVFX: (...args: unknown[]) => s.vfx.push(args),
}));
vi.mock('@lotr/content', async (orig) => ({
  ...(await orig<object>()),
  spellGet: () => ({
    spellName: 'Darkness',
    spellMeta: { aoe: s.aoe, allowDirectional: true, range: 1 },
  }),
}));
vi.mock('@lotr/characters', async (orig) => ({
  ...(await orig<object>()),
  isPlayer: () => true,
}));
vi.mock('@lotr/visibility', async (orig) => ({
  ...(await orig<object>()),
  targetGetPossibleAOE: () => s.targets,
}));

class TestSpellCommand extends SpellCommand {
  override spellRef = 'Darkness';
  calls: unknown[][] = [];

  protected override castSpellAt(
    char?: ICharacter,
    target?: ICharacter,
    args?: Partial<IMacroCommandArgs>,
    ...rest: unknown[]
  ): boolean {
    this.calls.push([char, target, { ...args }, ...rest]);
    return true;
  }

  run(char: ICharacter) {
    return this.castSpell(char, { stringArgs: '' });
  }
}

const caster = { name: 'me', x: 5, y: 6, map: 'Town' } as ICharacter;

describe('spellAoECenterGet', () => {
  it('prefers the primary target position', () => {
    expect(spellAoECenterGet(caster, { x: 1, y: 2, map: 'Cave' })).toEqual({
      x: 1,
      y: 2,
      map: 'Cave',
    });
  });

  it('falls back to the caster', () => {
    expect(spellAoECenterGet(caster, null)).toEqual({
      x: 5,
      y: 6,
      map: 'Town',
    });
  });

  it('returns nothing for an invalid position', () => {
    expect(spellAoECenterGet(undefined, { x: 0, y: 2, map: 'Town' })).toBe(
      undefined,
    );
    expect(spellAoECenterGet(undefined, null)).toBe(undefined);
  });
});

describe('SpellCommand.castSpell', () => {
  let cmd: TestSpellCommand;

  beforeEach(() => {
    s.castsAtGround = false;
    s.aoe = true;
    s.targets = [];
    s.vfx = [];
    cmd = new TestSpellCommand({} as IServerGame);
  });

  it('casts at the ground for ground spells', () => {
    s.castsAtGround = true;

    expect(cmd.run(caster)).toBe(true);
    expect(cmd.calls).toEqual([
      [caster, undefined, { stringArgs: '' }, { x: 5, y: 6, map: 'Town' }],
    ]);
    expect(s.vfx).toEqual([['Darkness', caster, 5, 6, 'Town']]);
  });

  it('casts at the ground after hitting targets', () => {
    s.castsAtGround = true;
    const other = { name: 'other', x: 5, y: 6, map: 'Town' } as ICharacter;
    s.targets = [other];

    cmd.run(caster);
    expect(cmd.calls.map((c) => c[1])).toEqual([other, undefined]);
  });

  it('does not charge mana again for the ground cast after a target', () => {
    s.castsAtGround = true;
    s.targets = [{ name: 'other', x: 5, y: 6, map: 'Town' } as ICharacter];

    cmd.run(caster);
    expect(
      cmd.calls.map((c) => (c[2] as IMacroCommandArgs).targetNumber),
    ).toEqual([0, 1]);
  });

  it('charges the first target that is cast at', () => {
    const other = { name: 'other', x: 5, y: 6, map: 'Town' } as ICharacter;
    s.targets = [caster, other];

    cmd.run(caster);
    expect(
      cmd.calls.map((c) => [c[1], (c[2] as IMacroCommandArgs).targetNumber]),
    ).toEqual([[other, 0]]);
  });

  it('does not cast at the ground for other aoe spells', () => {
    expect(cmd.run(caster)).toBe(true);
    expect(cmd.calls).toEqual([]);
    expect(s.vfx).toHaveLength(1);
  });

  it('does not cast at the ground for non-aoe spells', () => {
    s.castsAtGround = true;
    s.aoe = false;

    cmd.run(caster);
    expect(cmd.calls).toEqual([]);
    expect(s.vfx).toEqual([]);
  });
});
