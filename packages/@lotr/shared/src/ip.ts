// a proxy lists the original client first in x-forwarded-for
export function clientIp(
  forwardedFor: string | string[] | undefined,
  remoteAddress: string | undefined,
): string {
  const forwarded = Array.isArray(forwardedFor)
    ? forwardedFor.join(',')
    : forwardedFor;
  const first = forwarded?.split(',')[0]?.trim();

  return first || remoteAddress || '';
}
