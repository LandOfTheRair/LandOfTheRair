import { describe, expect, it } from 'vitest';
import { redactSecrets } from './redact';

describe('redactSecrets', () => {
  it('should redact secret keys and keep the rest', () => {
    expect(
      redactSecrets({ type: 'login', username: 'bob', password: 'hunter2' }),
    ).toEqual({ type: 'login', username: 'bob', password: '[redacted]' });
  });

  it('should not add missing secret keys', () => {
    expect(redactSecrets({ type: 'chat' })).toEqual({ type: 'chat' });
  });

  it('should not mutate the input', () => {
    const data = { newPassword: 'a', oldPassword: 'b' };
    redactSecrets(data);

    expect(data).toEqual({ newPassword: 'a', oldPassword: 'b' });
  });
});
