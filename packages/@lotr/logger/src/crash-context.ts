import type { ICharacter } from '@lotr/interfaces';
import { consoleDebug } from './logger';

let shouldLogCrashContext = false;
let currentTick = 0;
const crashContext: string[] = [];

export function setShouldLogCrashContext(value: boolean) {
  shouldLogCrashContext = value;
}

export function setCrashContextTick(tick: number) {
  currentTick = tick;
}

export function characterLocation(char: ICharacter): string {
  return `${char.map}:${char.x},${char.y}`;
}

export function logCrashContextEntry(char: ICharacter, entry: string): void {
  const message = `${currentTick}|${characterLocation(char)}|${entry}`;

  crashContext.push(message);
  if (crashContext.length > 300) crashContext.shift();

  if (shouldLogCrashContext) {
    consoleDebug('CrashContext', message);
  }
}

export function currentCrashContext(): string[] {
  return crashContext;
}
