import { describe, expect, it } from 'vitest';
import type { MacroCommand } from './command';
import {
  commandRegistryAdd,
  commandRegistryGet,
  commandRegistryNames,
} from './commandregistry';

const makeRegistryCommand = (aliases: string[]) =>
  ({ aliases }) as unknown as MacroCommand;

describe('commandRegistry', () => {
  it('registers every alias lowercased and with spaces removed', () => {
    const cmd = makeRegistryCommand(['Cast Fire Bolt', 'FB', '']);
    commandRegistryAdd(cmd);
    expect(commandRegistryGet('cast fire bolt')).toBe(cmd);
    expect(commandRegistryGet('castfirebolt')).toBe(cmd);
    expect(commandRegistryGet('fb')).toBe(cmd);
    expect(commandRegistryNames()).toEqual(
      expect.arrayContaining(['cast fire bolt', 'castfirebolt', 'fb']),
    );
    expect(commandRegistryNames()).not.toContain('');
  });

  it('looks up names case-insensitively', () => {
    const cmd = makeRegistryCommand(['heal']);
    commandRegistryAdd(cmd);
    expect(commandRegistryGet('HeAl')).toBe(cmd);
  });

  it('lets a later command replace an alias', () => {
    const first = makeRegistryCommand(['swap']);
    const second = makeRegistryCommand(['swap']);
    commandRegistryAdd(first);
    commandRegistryAdd(second);
    expect(commandRegistryGet('swap')).toBe(second);
  });

  it('does not resolve prototype names', () => {
    expect(commandRegistryGet('constructor')).toBeUndefined();
    expect(commandRegistryGet('missing')).toBeUndefined();
  });
});
