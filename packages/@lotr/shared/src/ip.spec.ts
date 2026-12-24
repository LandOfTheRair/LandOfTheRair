import { describe, expect, it } from 'vitest';
import { clientIp } from './ip';

describe('clientIp', () => {
  it('uses the first forwarded address', () => {
    expect(clientIp('1.1.1.1, 10.0.0.1', '127.0.0.1')).toBe('1.1.1.1');
    expect(clientIp(' 1.1.1.1 ,10.0.0.1', '127.0.0.1')).toBe('1.1.1.1');
  });

  it('reads a repeated header in order', () => {
    expect(clientIp(['1.1.1.1', '10.0.0.1'], '127.0.0.1')).toBe('1.1.1.1');
  });

  it('falls back to the remote address without a forwarded one', () => {
    expect(clientIp(undefined, '127.0.0.1')).toBe('127.0.0.1');
    expect(clientIp('', '127.0.0.1')).toBe('127.0.0.1');
    expect(clientIp(' , 10.0.0.1', '127.0.0.1')).toBe('127.0.0.1');
  });

  it('is empty when neither is known', () => {
    expect(clientIp(undefined, undefined)).toBe('');
  });
});
