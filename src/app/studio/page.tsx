import type { Metadata } from 'next';
import { ensureSchema, getPool } from '@/lib/db';
import { isStudioAuthenticated } from '@/lib/studioAuth';
import { listStudioArticles } from '@/lib/articles';
import { StudioClient } from '@/components/StudioClient';
import type { RadarGame } from '@/lib/radar';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Legacy Studio',
  robots: { index: false, follow: false }
};

async function getAllStudioRadarGames(): Promise<RadarGame[]> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) return [];

  const res = await pool.query(`
    SELECT *
    FROM radar_games
    ORDER BY
      CASE status WHEN 'staged' THEN 0 WHEN 'published' THEN 1 ELSE 2 END,
      updated_at DESC,
      title ASC
  `);

  return res.rows.map((row) => ({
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
  }));
}

export default async function StudioPage() {
  const authenticated = await isStudioAuthenticated();
  const [games, articles] = authenticated
    ? await Promise.all([getAllStudioRadarGames(), listStudioArticles()])
    : [[], []];

  return (
    <StudioClient
      initialAuthenticated={authenticated}
      initialGames={games}
      initialArticles={articles}
    />
  );
}
