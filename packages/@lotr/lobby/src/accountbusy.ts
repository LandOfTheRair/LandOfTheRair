const busyUsernames = new Set<string>();

export function lobbyAccountIsBusy(username: string): boolean {
  return busyUsernames.has(username);
}

// creating and joining both wait on the database, and a second one would see the character list mid-change
export async function lobbyAccountRunExclusive<T>(
  username: string,
  run: () => Promise<T>,
): Promise<T | undefined> {
  if (busyUsernames.has(username)) return undefined;

  busyUsernames.add(username);
  try {
    return await run();
  } finally {
    busyUsernames.delete(username);
  }
}
