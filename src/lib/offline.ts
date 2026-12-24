import { toast } from 'sonner';

export const OFFLINE_MESSAGE = 'You are offline. Connect to the internet and try again.';

export function isOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

// Call at the top of a save/send handler: when offline it tells the user and returns false (keep the form as it is).
export function ensureOnline(): boolean {
  if (!isOffline()) return true;
  toast.error(OFFLINE_MESSAGE);
  return false;
}
