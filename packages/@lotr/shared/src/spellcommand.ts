export function spellNameFromCommand(command: string): string | undefined {
  const match = /^#(?:cast )?(\w+)$/i.exec(command.trim());
  return match ? match[1]!.toLowerCase() : undefined;
}
