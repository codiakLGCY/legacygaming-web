import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import crypto from 'crypto';
import { toggleRadarVote } from '@/lib/radar';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { slug?: string };
    const slug = String(body.slug || '').trim();
    if (!slug) {
      return NextResponse.json({ ok: false, error: 'Missing game slug.' }, { status: 400 });
    }

    const cookieStore = await cookies();
    let voterId = cookieStore.get('lg_voter_id')?.value;
    let isNewCookie = false;

    if (!voterId) {
      voterId = crypto.randomUUID();
      isNewCookie = true;
    }

    const result = await toggleRadarVote(slug, voterId);
    if (!result) {
      return NextResponse.json({ ok: false, error: 'Game not found.' }, { status: 404 });
    }

    const res = NextResponse.json({
      ok: true,
      slug,
      voteCount: result.voteCount,
      hasVoted: result.hasVoted
    });

    if (isNewCookie) {
      res.cookies.set('lg_voter_id', voterId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 60 * 60 * 24 * 365,
        path: '/'
      });
    }

    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Vote failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
