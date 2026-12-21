import { checkRateLimit, getClientIp } from './rateLimit';
import { checkSharedRateLimit } from './rateLimitShared';
import { JWTService } from './jwt';

// shortcut: one flat daily cap for every AI route; split it per route if their costs differ a lot.
const DAILY_AI_CALLS_PER_USER = 300;

// Per-minute limit by IP (fast, per instance) and by user (shared across instances), plus a daily
// cap per user so a free account cannot burn the AI quota. Public routes fall back to the IP.
export async function checkAiLimit(request: Request, name: string, perMinute: number) {
  const ip = getClientIp(request);
  const local = checkRateLimit(`${name}:${ip}`, perMinute, 60000);
  if (!local.allowed) return { allowed: false, retryAfterMs: local.retryAfterMs };

  const bearer = request.headers.get('authorization');
  const token = bearer?.startsWith('Bearer ') ? bearer.slice(7)
    : /(?:^|;\s*)auth-token=([^;]+)/.exec(request.headers.get('cookie') ?? '')?.[1];
  const who = (token && JWTService.verifyToken(token)?.userId) || ip;
  const minute = await checkSharedRateLimit(`${name}:${who}`, perMinute, 60000);
  if (!minute.allowed) return minute;
  return checkSharedRateLimit(`ai-day:${who}`, DAILY_AI_CALLS_PER_USER, 24 * 60 * 60000);
}
