import { describe, it, expect, vi, afterEach } from 'vitest';

vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
import { toast } from 'sonner';
import { ensureOnline, isOffline, OFFLINE_MESSAGE } from './offline';

afterEach(() => vi.unstubAllGlobals());

describe('offline helper', () => {
  it('is online when navigator.onLine is true', () => {
    vi.stubGlobal('navigator', { onLine: true });
    expect(isOffline()).toBe(false);
    expect(ensureOnline()).toBe(true);
  });
  it('blocks and tells the user when offline', () => {
    vi.stubGlobal('navigator', { onLine: false });
    expect(ensureOnline()).toBe(false);
    expect(toast.error).toHaveBeenCalledWith(OFFLINE_MESSAGE);
  });
});
