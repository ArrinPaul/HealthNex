// Constant-time string compare (no early exit on the first differing character).
export function safeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) diff |= (a.charCodeAt(i) || 0) ^ b.charCodeAt(i);
  return diff === 0;
}

// Gate for functions that only our own Next.js server may call (the Convex URL is public).
export function requireServerSecret(provided: string) {
  const expected = process.env.SERVER_API_SECRET;
  if (!expected) throw new Error("SERVER_API_SECRET is not set in the Convex deployment");
  if (!safeEqual(provided, expected)) throw new Error("Forbidden");
}
