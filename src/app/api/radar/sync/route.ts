import { NextResponse } from 'next/server';
import { upsertSyncedRadarGames, type SyncedRadarInput } from '@/lib/radar';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const expectedSecret = process.env.RADAR_SYNC_SECRET?.trim();
    if (!expectedSecret) {
      return NextResponse.json(
        { ok: false, error: 'RADAR_SYNC_SECRET is not configured on Railway.' },
        { status: 500 }
      );
    }

    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : (request.headers.get('x-sync-secret') || '').trim();

    if (!token || token !== expectedSecret) {
      return NextResponse.json({ ok: false, error: 'Unauthorized.' }, { status: 401 });
    }

    const body = (await request.json()) as { games?: SyncedRadarInput[] };
    if (!Array.isArray(body.games) || body.games.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No games array provided.' },
        { status: 400 }
      );
    }

    const result = await upsertSyncedRadarGames(body.games);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Sync failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}