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
  steps: 0,
  found: undefined as ICharacter | undefined,
  messages: [] as string[],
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
  playerActionQueueClear: () => undefined,
}));
vi.mock('@lotr/visibility', async (orig) => ({
  ...(await orig<object>()),
  targetGetPossibleAOE: () => s.targets,
  targetGetFirstPossibleInViewRange: () => s.found,
}));
vi.mock('@lotr/world', async (orig) => ({
  ...(await orig<object>()),
  worldNumStepsTo: () => s.steps,
  worldGetMapAndState: () => ({ map: { checkIfActualWallAt: () => false } }),
}));
vi.mock('@lotr/messages', async (orig) => ({
  ...(await orig<object>()),
  messageSendSimple: (_: unknown, message: string) => s.messages.push(message),
  messageSendLogToPlayer: (_: unknown, { message }: { message: string }) =>
    s.messages.push(message),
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

  run(char: ICharacter, stringArgs = '') {
    return this.castSpell(char, { stringArgs });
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
    s.found = undefined;
    s.messages = [];
    cmd = new TestSpellCommand({} as IServerGame);
  });

  it('does not cast when the target is not found', () => {
    s.castsAtGround = true;

    expect(cmd.run(caster, 'nobody')).toBe(false);
    expect(cmd.calls).toEqual([]);
    expect(s.vfx).toEqual([]);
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

describe('MacroCommand.getTarget', () => {
  let cmd: TestSpellCommand;

  beforeEach(() => {
    s.steps = 0;
    s.found = undefined;
    s.messages = [];
    cmd = new TestSpellCommand({} as IServerGame);
  });

  it('resolves an offset to a tile', () => {
    s.steps = 2;

    expect(cmd.getTarget(caster, '2 -1', false, true)).toEqual({
      x: 7,
      y: 5,
      map: 'Town',
    });
  });

  it('resolves a zero offset to the caster tile', () => {
    expect(cmd.getTarget(caster, '0 0', false, true)).toEqual({
      x: 5,
      y: 6,
      map: 'Town',
    });
  });

  it('rejects an offset past the directional cap', () => {
    s.steps = 5;

    expect(cmd.getTarget(caster, '5 0', false, true)).toBe(null);
    expect(s.messages).toEqual(['That target is too far away!']);
  });

  it('rejects an offset with something in the way', () => {
    s.steps = 4;

    expect(cmd.getTarget(caster, '2 0', false, true)).toBe(null);
    expect(s.messages).toEqual(["You can't reach that spot."]);
  });

  it('still walks direction words', () => {
    expect(cmd.getTarget(caster, 'w w', false, true)).toEqual({
      x: 3,
      y: 6,
      map: 'Town',
    });
  });

  it('still searches for a named target', () => {
    s.found = { name: 'other', x: 6, y: 6, map: 'Town' } as ICharacter;

    expect(cmd.getTarget(caster, 'other', false, true)).toBe(s.found);
  });

  it('treats an offset as a name when directions are not allowed', () => {
    expect(cmd.getTarget(caster, '2 0')).toBe(null);
    expect(s.messages).toEqual(["You don't see that person."]);
  });
});
