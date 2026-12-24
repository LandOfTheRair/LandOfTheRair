import { describe, expect, it } from 'vitest';
import { attemptsPrune, attemptTry, type AttemptLog } from './attempts';

describe('attemptTry', () => {
  it('allows up to max attempts in a window, then refuses', () => {
    const log: AttemptLog = new Map();

    expect(attemptTry(log, 'a', 2, 1000, 0)).toBe(true);
    expect(attemptTry(log, 'a', 2, 1000, 500)).toBe(true);
    expect(attemptTry(log, 'a', 2, 1000, 999)).toBe(false);
  });

  it('starts a new window once the old one has passed', () => {
    const log: AttemptLog = new Map();

    attemptTry(log, 'a', 1, 1000, 0);
    expect(attemptTry(log, 'a', 1, 1000, 999)).toBe(false);
    expect(attemptTry(log, 'a', 1, 1000, 1000)).toBe(true);
    expect(attemptTry(log, 'a', 1, 1000, 1001)).toBe(false);
  });

  it('does not extend the window on refused attempts', () => {
    const log: AttemptLog = new Map();

    attemptTry(log, 'a', 1, 1000, 0);
    attemptTry(log, 'a', 1, 1000, 900);
    expect(attemptTry(log, 'a', 1, 1000, 1000)).toBe(true);
  });

  it('tracks each key on its own', () => {
    const log: AttemptLog = new Map();

    attemptTry(log, 'a', 1, 1000, 0);
    expect(attemptTry(log, 'b', 1, 1000, 0)).toBe(true);
  });
});

describe('attemptsPrune', () => {
  it('drops only the windows that have passed', () => {
    const log: AttemptLog = new Map();
    attemptTry(log, 'old', 1, 1000, 0);
    attemptTry(log, 'new', 1, 1000, 500);

    attemptsPrune(log, 1000);

    expect([...log.keys()]).toEqual(['new']);
  });
});
