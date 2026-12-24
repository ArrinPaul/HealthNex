// Turns a Convex error into a short line for a toast or inline message.
// Only messages we throw on purpose ("Uncaught Error: X") are shown; anything else is generic.
export function friendlyError(e: unknown, fallback = 'Could not save, please try again'): string {
  const msg = String((e as any)?.message ?? e ?? '');
  const m = /Uncaught Error: ([^\n]+)/.exec(msg);
  const x = m?.[1].trim();
  return x && x.length <= 200 && !/[\\/]|convex|validator/i.test(x) ? x : fallback;
}
