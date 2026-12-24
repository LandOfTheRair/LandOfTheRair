import { beforeEach, describe, expect, it } from 'vitest';
import { errorRepeatCount, errorRepeatReset } from './error-repeat';

describe('errorRepeatCount', () => {
  beforeEach(() => {
    errorRepeatReset();
  });

  it('should count a new error as 1', () => {
    expect(errorRepeatCount('a', 0)).toBe(1);
  });

  it('should count repeats inside the window', () => {
    errorRepeatCount('a', 0);

    expect(errorRepeatCount('a', 1000)).toBe(2);
    expect(errorRepeatCount('a', 59_999)).toBe(3);
  });

  it('should start over once the window has passed', () => {
    errorRepeatCount('a', 0);
    errorRepeatCount('a', 1000);

    expect(errorRepeatCount('a', 60_000)).toBe(1);
  });

  it('should count keys separately', () => {
    errorRepeatCount('a', 0);

    expect(errorRepeatCount('b', 0)).toBe(1);
  });

  it('should drop expired keys when full', () => {
    for (let i = 0; i < 500; i++) errorRepeatCount(`old${i}`, 0);
    errorRepeatCount('new', 70_000);

    expect(errorRepeatCount('old0', 70_001)).toBe(1);
    expect(errorRepeatCount('new', 70_001)).toBe(2);
  });

  it('should stay bounded when every key is still live', () => {
    for (let i = 0; i < 500; i++) errorRepeatCount(`live${i}`, 0);
    errorRepeatCount('extra', 1);

    expect(errorRepeatCount('live0', 2)).toBe(1);
  });
});
