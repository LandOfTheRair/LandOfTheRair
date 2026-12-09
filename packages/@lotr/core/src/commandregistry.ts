import type { MacroCommand, SkillCommand } from './command';

// no prototype, so names like constructor don't resolve to a command
const commands: Record<string, MacroCommand> = Object.create(null);

export function commandRegistryAdd(command: MacroCommand): void {
  const aliases = command.aliases.filter(Boolean);

  aliases.forEach((alias) => {
    commands[alias.toLowerCase()] = command;
    commands[alias.toLowerCase().split(' ').join('')] = command;
  });
}

export function commandRegistryGet(name: string): SkillCommand {
  return commands[name.toLowerCase()] as SkillCommand;
}

export function commandRegistryNames(): string[] {
  return Object.keys(commands);
}
