import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getPublishedRadarGames } from '@/lib/radar';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const cookieStore = await cookies();
    const voterId = cookieStore.get('lg_voter_id')?.value;
    const games = await getPublishedRadarGames(voterId);
    return NextResponse.json({ ok: true, games });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Could not load radar games';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
