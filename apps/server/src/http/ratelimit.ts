// the auth checks cost a hash or answer whether an account exists, so they get less than the global limit
export const authRateLimit = {
  config: { rateLimit: { max: 10, timeWindow: 15 * 1000 } },
};
