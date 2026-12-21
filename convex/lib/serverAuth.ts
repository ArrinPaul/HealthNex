// Gate for functions that only our own Next.js server may call (the Convex URL is public).
export function requireServerSecret(provided: string) {
  const expected = process.env.SERVER_API_SECRET;
  if (!expected) throw new Error("SERVER_API_SECRET is not set in the Convex deployment");
  let diff = provided.length ^ expected.length;
  for (let i = 0; i < expected.length; i++) diff |= (provided.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
  if (diff !== 0) throw new Error("Forbidden");
}
