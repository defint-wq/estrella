const WINDOW_MS = 60 * 60 * 1000;
const MAX_EMAIL_SENDS = 5;

const buckets = new Map<string, number[]>();
let checksSinceCleanup = 0;

export const allowEmailSend = (ip: string, email: string) => {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const keys = [`ip:${ip}`, `email:${email.trim().toLowerCase()}`];

  if (++checksSinceCleanup >= 100) {
    for (const [key, bucket] of buckets) {
      const recentRequests = bucket.filter((timestamp) => timestamp > cutoff);
      if (recentRequests.length === 0) buckets.delete(key);
      else buckets.set(key, recentRequests);
    }
    checksSinceCleanup = 0;
  }

  const recentByKey = new Map(
    keys.map((key) => [
      key,
      (buckets.get(key) ?? []).filter((timestamp) => timestamp > cutoff),
    ]),
  );
  if (
    keys.some(
      (key) => (recentByKey.get(key)?.length ?? 0) >= MAX_EMAIL_SENDS,
    )
  ) {
    return false;
  }

  for (const key of keys) {
    buckets.set(key, [...(recentByKey.get(key) ?? []), now]);
  }
  return true;
};
