const busyUsernames = new Set<string>();
const pendingWork = new Map<string, Promise<unknown>>();

export function lobbyAccountIsBusy(username: string): boolean {
  return busyUsernames.has(username);
}

// for work that changes the account's characters in the database without anyone awaiting it
export function lobbyAccountWorkTrack(
  username: string,
  work: Promise<unknown>,
): void {
  const tracked = Promise.allSettled([pendingWork.get(username), work]).then(
    () => {
      if (pendingWork.get(username) === tracked) pendingWork.delete(username);
    },
  );

  pendingWork.set(username, tracked);
}

// a login loads the characters from the database, so it waits for what is still being written
export async function lobbyAccountWorkSettled(username: string): Promise<void> {
  while (pendingWork.has(username)) {
    await pendingWork.get(username);
  }
}

// creating and joining both wait on the database, and a second one would see the character list mid-change
export async function lobbyAccountRunExclusive<T>(
  username: string,
  run: () => Promise<T>,
): Promise<T | undefined> {
  if (busyUsernames.has(username)) return undefined;

  busyUsernames.add(username);
  try {
    // a leave still saving goes first, since the run reads or deletes what it writes
    const running = Promise.resolve(pendingWork.get(username)).then(run);
    lobbyAccountWorkTrack(username, running);
    return await running;
  } finally {
    busyUsernames.delete(username);
  }
}
