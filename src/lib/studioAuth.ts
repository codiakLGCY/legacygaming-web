import crypto from 'crypto';
import { cookies } from 'next/headers';

export const STUDIO_COOKIE_NAME = 'lg_studio_session';
const SESSION_SALT = 'legacy-gaming-studio-v1';

export function getStudioSecret(): string | null {
  const secret =
    process.env.STUDIO_PASSWORD?.trim() || process.env.RADAR_SYNC_SECRET?.trim();
  return secret || null;
}

function sha256Buffer(value: string): Buffer {
  return crypto.createHash('sha256').update(value).digest();
}

export function verifyStudioPassword(input: string): boolean {
  const expected = getStudioSecret();
  if (!expected || !input) return false;
  return crypto.timingSafeEqual(sha256Buffer(input.trim()), sha256Buffer(expected));
}

export function createSessionToken(secret: string): string {
  return crypto.createHmac('sha256', secret).update(SESSION_SALT).digest('hex');
}

export function verifySessionToken(token?: string): boolean {
  const secret = getStudioSecret();
  if (!secret || !token) return false;
  const expected = createSessionToken(secret);
  return crypto.timingSafeEqual(sha256Buffer(token), sha256Buffer(expected));
}

export async function isStudioAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(STUDIO_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}
