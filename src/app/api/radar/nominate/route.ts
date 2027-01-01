import { NextResponse } from 'next/server';
import { nominateRadarGame } from '@/lib/radar';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      title?: string;
      platforms?: string[];
      storeUrl?: string;
      note?: string;
    };

    const title = String(body.title || '').trim();
    if (title.length < 2) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a game title.' },
        { status: 400 }
      );
    }

    const result = await nominateRadarGame({
      title,
      platforms: Array.isArray(body.platforms) ? body.platforms : ['PC'],
      storeUrl: body.storeUrl,
      note: body.note
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Nomination failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
