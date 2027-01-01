import { NextResponse } from 'next/server';
import { ensureSchema, getPool } from '@/lib/db';
import { isStudioAuthenticated } from '@/lib/studioAuth';
import { resolveRadarArtwork } from '@/lib/steamgriddb';
import type { RadarGame } from '@/lib/radar';

export const dynamic = 'force-dynamic';

function deriveReleaseMonth(releaseDate: string): string {
  const clean = releaseDate.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const d = new Date(`${clean}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    }
  }
  const qMatch = clean.match(/\b(Q[1-4])\s*(\d{4})\b/i);
  if (qMatch) return `${qMatch[1].toUpperCase()} ${qMatch[2]}`;
  if (/spring/i.test(clean)) return 'Q2 2027';
  if (/summer/i.test(clean)) return 'Q3 2027';
  if (/fall|autumn|late|holiday/i.test(clean)) return 'Q4 2027';
  if (/early/i.test(clean)) return 'Q1 2027';
  return 'TBA 2027';
}

function mapStudioRow(row: Record<string, unknown>): RadarGame {
  return {
    slug: String(row.slug || ''),
    title: String(row.title || ''),
    releaseDate: String(row.release_date || 'TBA 2027'),
    releaseMonth: String(row.release_month || 'TBA 2027'),
    platforms: Array.isArray(row.platforms) ? (row.platforms as string[]) : [],
    genre: String(row.genre || ''),
    multiplayer: String(row.multiplayer || ''),
    synopsis: String(row.synopsis || ''),
    trailerYoutubeId: row.trailer_youtube_id ? String(row.trailer_youtube_id) : undefined,
    storeUrl: row.store_url ? String(row.store_url) : undefined,
    steamAppId: typeof row.steam_app_id === 'number' ? row.steam_app_id : undefined,
    heroUrl: row.hero_url ? String(row.hero_url) : undefined,
    logoUrl: row.logo_url ? String(row.logo_url) : undefined,
    iconUrl: row.icon_url ? String(row.icon_url) : undefined,
    tier: row.tier === 'indie' ? 'indie' : 'major',
    coverageStatus: row.coverage_status === 'covering' ? 'covering' : 'open',
    status:
      row.status === 'published' || row.status === 'dismissed' ? row.status : 'staged',
    voteCount: Number(row.vote_count || 0)
  };
}

export async function GET() {
  if (!(await isStudioAuthenticated())) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const ready = await ensureSchema();
    const pool = getPool();
    if (!ready || !pool) {
      return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
    }

    const res = await pool.query(`
      SELECT *
      FROM radar_games
      ORDER BY
        CASE status WHEN 'staged' THEN 0 WHEN 'published' THEN 1 ELSE 2 END,
        updated_at DESC,
        title ASC
    `);

    return NextResponse.json({
      ok: true,
      games: res.rows.map(mapStudioRow)
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load studio games';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  if (!(await isStudioAuthenticated())) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const ready = await ensureSchema();
    const pool = getPool();
    if (!ready || !pool) {
      return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
    }

    const body = (await request.json()) as {
      slug?: string;
      title?: string;
      status?: 'published' | 'staged' | 'dismissed';
      coverageStatus?: 'covering' | 'open';
      tier?: 'major' | 'indie';
      releaseDate?: string;
      genre?: string;
      multiplayer?: string;
      synopsis?: string;
      platforms?: string[];
      storeUrl?: string;
      trailerYoutubeId?: string;
      heroUrl?: string;
      refreshArtwork?: boolean;
    };

    const slug = String(body.slug || '').trim();
    if (!slug) {
      return NextResponse.json({ ok: false, error: 'Missing slug.' }, { status: 400 });
    }

    const currentRes = await pool.query('SELECT * FROM radar_games WHERE slug = $1', [slug]);
    if (currentRes.rowCount === 0) {
      return NextResponse.json({ ok: false, error: 'Game not found.' }, { status: 404 });
    }
    const cur = currentRes.rows[0];

    const nextTitle = body.title !== undefined ? body.title.trim() || String(cur.title) : String(cur.title);
    const nextStatus =
      body.status === 'published' || body.status === 'staged' || body.status === 'dismissed'
        ? body.status
        : String(cur.status);
    const nextCoverage =
      body.coverageStatus === 'covering' || body.coverageStatus === 'open'
        ? body.coverageStatus
        : String(cur.coverage_status);
    const nextTier =
      body.tier === 'major' || body.tier === 'indie' ? body.tier : String(cur.tier);
    const nextReleaseDate =
      body.releaseDate !== undefined
        ? body.releaseDate.trim() || 'TBA 2027'
        : String(cur.release_date || 'TBA 2027');
    const nextReleaseMonth =
      body.releaseDate !== undefined
        ? deriveReleaseMonth(nextReleaseDate)
        : String(cur.release_month || 'TBA 2027');
    const nextGenre = body.genre !== undefined ? body.genre.trim() : String(cur.genre || '');
    const nextMulti =
      body.multiplayer !== undefined ? body.multiplayer.trim() : String(cur.multiplayer || '');
    const nextSynopsis =
      body.synopsis !== undefined ? body.synopsis.trim() : String(cur.synopsis || '');
    const nextPlatforms =
      Array.isArray(body.platforms) && body.platforms.length > 0
        ? body.platforms.map((p) => String(p).trim()).filter(Boolean)
        : (cur.platforms as string[]) || ['PC'];
    const nextStoreUrl =
      body.storeUrl !== undefined
        ? body.storeUrl.trim() || null
        : (cur.store_url as string | null);
    const nextTrailer =
      body.trailerYoutubeId !== undefined
        ? body.trailerYoutubeId.trim() || null
        : (cur.trailer_youtube_id as string | null);

    let nextHero =
      body.heroUrl !== undefined ? body.heroUrl.trim() || null : (cur.hero_url as string | null);
    let nextLogo = cur.logo_url as string | null;
    let nextIcon = cur.icon_url as string | null;

    // If user pasted a custom hero URL, clear floating logo overlay to avoid double text
    if (body.heroUrl !== undefined && body.heroUrl.trim() !== String(cur.hero_url || '')) {
      nextLogo = null;
    }

    if (body.refreshArtwork) {
      const appMatch = nextStoreUrl?.match(/store\.steampowered\.com\/app\/(\d+)/i);
      const appId =
        (appMatch ? Number(appMatch[1]) : undefined) ||
        (typeof cur.steam_app_id === 'number' ? cur.steam_app_id : undefined);
      const art = await resolveRadarArtwork({ title: nextTitle, steamAppId: appId });
      nextHero = art.heroUrl || nextHero;
      nextLogo = art.logoUrl || null;
      nextIcon = art.iconUrl || nextIcon;
    }

    const updatedRes = await pool.query(
      `
      UPDATE radar_games
      SET title = $2,
          status = $3,
          coverage_status = $4,
          tier = $5,
          release_date = $6,
          release_month = $7,
          genre = $8,
          multiplayer = $9,
          synopsis = $10,
          platforms = $11,
          store_url = $12,
          trailer_youtube_id = $13,
          hero_url = $14,
          logo_url = $15,
          icon_url = $16,
          updated_at = NOW()
      WHERE slug = $1
      RETURNING *
      `,
      [
        slug,
        nextTitle,
        nextStatus,
        nextCoverage,
        nextTier,
        nextReleaseDate,
        nextReleaseMonth,
        nextGenre,
        nextMulti,
        nextSynopsis,
        nextPlatforms,
        nextStoreUrl,
        nextTrailer,
        nextHero,
        nextLogo,
        nextIcon
      ]
    );

    return NextResponse.json({
      ok: true,
      game: mapStudioRow(updatedRes.rows[0])
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Update failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  if (!(await isStudioAuthenticated())) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const ready = await ensureSchema();
    const pool = getPool();
    if (!ready || !pool) {
      return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
    }

    const { searchParams } = new URL(request.url);
    const slug = String(searchParams.get('slug') || '').trim();
    if (!slug) {
      return NextResponse.json({ ok: false, error: 'Missing slug.' }, { status: 400 });
    }

    await pool.query('DELETE FROM radar_games WHERE slug = $1', [slug]);
    return NextResponse.json({ ok: true, slug });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Delete failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
