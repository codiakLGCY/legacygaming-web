import { NextResponse } from 'next/server';
import {
  STUDIO_COOKIE_NAME,
  createSessionToken,
  getStudioSecret,
  verifyStudioPassword
} from '@/lib/studioAuth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const secret = getStudioSecret();
    if (!secret) {
      return NextResponse.json(
        { ok: false, error: 'Set STUDIO_PASSWORD or RADAR_SYNC_SECRET in Railway Variables.' },
        { status: 500 }
      );
    }

    const body = (await request.json()) as { password?: string };
    const password = String(body.password || '');

    if (!verifyStudioPassword(password)) {
      return NextResponse.json({ ok: false, error: 'Invalid passphrase.' }, { status: 401 });
    }

    const token = createSessionToken(secret);
    const res = NextResponse.json({ ok: true });
    res.cookies.set(STUDIO_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      maxAge: 60 * 60 * 24 * 30, // 30 days
      path: '/'
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Login failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(STUDIO_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 0,
    path: '/'
  });
  return res;
}
