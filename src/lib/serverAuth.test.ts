import { describe, it, expect, afterEach } from 'vitest';
import { requireServerSecret } from '../../convex/lib/serverAuth';

describe('requireServerSecret (AUDIT #3, #4)', () => {
  const saved = process.env.SERVER_API_SECRET;
  afterEach(() => { process.env.SERVER_API_SECRET = saved; });

  it('accepts the right secret', () => {
    expect(() => requireServerSecret('test-server-secret-0123456789abcdef')).not.toThrow();
  });
  it('rejects wrong, empty and prefix secrets', () => {
    for (const bad of ['', 'nope', 'test-server-secret-0123456789abcde']) {
      expect(() => requireServerSecret(bad)).toThrow('Forbidden');
    }
  });
  it('fails closed when the deployment has no secret', () => {
    delete process.env.SERVER_API_SECRET;
    expect(() => requireServerSecret('')).toThrow('not set');
  });
});
