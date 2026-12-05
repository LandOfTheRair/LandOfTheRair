const SECRET_KEYS = [
  'password',
  'oldPassword',
  'newPassword',
  'token',
  'verificationCode',
  'code',
];

export function redactSecrets(
  data: Record<string, unknown>,
): Record<string, unknown> {
  const copy = { ...data };
  SECRET_KEYS.forEach((key) => {
    if (key in copy) copy[key] = '[redacted]';
  });

  return copy;
}
