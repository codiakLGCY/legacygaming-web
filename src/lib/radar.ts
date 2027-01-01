import { ensureSchema, getPool } from './db';
import { resolveRadarArtwork } from './steamgriddb';
import { slugify } from './youtube';

export type RadarTier = 'major' | 'indie';
export type RadarCoverageStatus = 'covering' | 'open';
export type RadarPublishStatus = 'published' | 'staged' | 'dismissed';

export interface RadarGame {
  slug: string;
  title: string;
  releaseDate: string;
  releaseMonth: string;
  platforms: string[];
  genre: string;
  multiplayer: string;
  synopsis: string;
  trailerYoutubeId?: string;
  storeUrl?: string;
  steamAppId?: number;
  heroUrl?: string;
  logoUrl?: string;
  iconUrl?: string;
  tier: RadarTier;
  coverageStatus: RadarCoverageStatus;
  status: RadarPublishStatus;
  voteCount: number;
  hasVoted?: boolean;
  linkedHubSlug?: string;
}

export interface SyncedRadarInput {
  title: string;
  releaseDate?: string;
  releaseMonth?: string;
  platforms?: string[];
  genre?: string;
  multiplayer?: string;
  synopsis?: string;
  trailerYoutubeId?: string;
  storeUrl?: string;
  steamAppId?: number;
  heroUrl?: string;
  tier?: RadarTier;
  coverageStatus?: RadarCoverageStatus;
}

const CATALOG_VERSION = '2027-v5-auto-art';

const globalForRadar = globalThis as unknown as {
  radarSyncedVersion?: string;
  radarSyncPromise?: Promise<void>;
};

function normalizePlatforms(raw: unknown): string[] {
  const arr = Array.isArray(raw) ? raw.map((p) => String(p).trim()).filter(Boolean) : [];
  const out: string[] = [];
  for (let i = 0; i < arr.length; i++) {
    const cur = arr[i];
    const next = arr[i + 1];
    if (/^xbox series x$/i.test(cur) && /^s$/i.test(next || '')) {
      out.push('Xbox Series X|S');
      i++;
      continue;
    }
    if (/^s$/i.test(cur)) continue;
    if (!out.includes(cur)) out.push(cur);
  }
  return out.length > 0 ? out : ['PC'];
}

function extractSteamAppIdFromUrl(url?: string | null): number | undefined {
  if (!url) return undefined;
  const m = url.match(/store\.steampowered\.com\/app\/(\d+)/i);
  return m ? Number(m[1]) : undefined;
}

function mapRow(row: Record<string, unknown>): RadarGame {
  return {
    slug: String(row.slug || ''),
    title: String(row.title || ''),
    releaseDate: String(row.release_date || 'TBA 2027'),
    releaseMonth: String(row.release_month || 'TBA 2027'),
    platforms: normalizePlatforms(row.platforms),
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
    voteCount: Number(row.vote_count || 0),
    hasVoted: Boolean(row.has_voted)
  };
}

function deriveReleaseMonth(releaseDate: string, fallbackMonth?: string): string {
  if (fallbackMonth && fallbackMonth.trim()) return fallbackMonth.trim();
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

export async function syncRadarCatalog(): Promise<void> {
  if (globalForRadar.radarSyncedVersion === CATALOG_VERSION) return;
  if (globalForRadar.radarSyncPromise) {
    await globalForRadar.radarSyncPromise;
    return;
  }

  globalForRadar.radarSyncPromise = (async () => {
    const ready = await ensureSchema();
    const pool = getPool();
    if (!ready || !pool) return;

    // One-time sweep to upgrade all published games onto the 3-tier automated image pipeline
    const res = await pool.query(`
      SELECT slug, title, steam_app_id, store_url, hero_url
      FROM radar_games
      WHERE status = 'published'
    `);

    const rows = res.rows;
    const BATCH_SIZE = 6;
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const batch = rows.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map(async (row) => {
          const slug = String(row.slug);
          const title = String(row.title);
          const appId =
            (typeof row.steam_app_id === 'number' ? row.steam_app_id : undefined) ||
            extractSteamAppIdFromUrl(row.store_url ? String(row.store_url) : undefined);

          const art = await resolveRadarArtwork({ title, steamAppId: appId });
          if (!art.heroUrl && !art.logoUrl && !art.iconUrl) return;

          await pool.query(
            `
            UPDATE radar_games
            SET steam_app_id = COALESCE($2, steam_app_id),
                hero_url = COALESCE($3, hero_url),
                logo_url = $4,
                icon_url = COALESCE($5, icon_url),
                updated_at = NOW()
            WHERE slug = $1
            `,
            [slug, appId || null, art.heroUrl || null, art.logoUrl || null, art.iconUrl || null]
          );
        })
      );
    }

    globalForRadar.radarSyncedVersion = CATALOG_VERSION;
  })().finally(() => {
    globalForRadar.radarSyncPromise = undefined;
  });

  await globalForRadar.radarSyncPromise;
}

export async function upsertSyncedRadarGames(
  items: SyncedRadarInput[]
): Promise<{ synced: number; skipped: number }> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) throw new Error('Database not available');

  const existingRes = await pool.query(
    'SELECT slug, hero_url, logo_url, icon_url, steam_app_id, tier FROM radar_games'
  );
  const existingMap = new Map<
    string,
    {
      heroUrl?: string;
      logoUrl?: string;
      iconUrl?: string;
      steamAppId?: number;
      tier?: string;
    }
  >();
  for (const r of existingRes.rows) {
    existingMap.set(String(r.slug), {
      heroUrl: r.hero_url ? String(r.hero_url) : undefined,
      logoUrl: r.logo_url ? String(r.logo_url) : undefined,
      iconUrl: r.icon_url ? String(r.icon_url) : undefined,
      steamAppId: typeof r.steam_app_id === 'number' ? r.steam_app_id : undefined,
      tier: r.tier ? String(r.tier) : undefined
    });
  }

  let synced = 0;
  let skipped = 0;

  for (const raw of items) {
    const title = String(raw.title || '').trim();
    const slug = slugify(title);
    if (!title || !slug) {
      skipped++;
      continue;
    }

    const releaseDate = String(raw.releaseDate || 'TBA 2027').trim() || 'TBA 2027';
    const releaseMonth = deriveReleaseMonth(releaseDate, raw.releaseMonth);
    const platforms = normalizePlatforms(raw.platforms);
    const genre = String(raw.genre || '').trim();
    const multiplayer = String(raw.multiplayer || '').trim();
    const synopsis = String(raw.synopsis || '').trim();
    const trailerYoutubeId = raw.trailerYoutubeId ? String(raw.trailerYoutubeId).trim() : null;
    const storeUrl = raw.storeUrl ? String(raw.storeUrl).trim() : null;
    const existing = existingMap.get(slug);

    const steamAppId =
      (typeof raw.steamAppId === 'number' && Number.isFinite(raw.steamAppId)
        ? raw.steamAppId
        : undefined) ||
      extractSteamAppIdFromUrl(storeUrl) ||
      existing?.steamAppId ||
      null;

    const tier: RadarTier =
      raw.tier === 'indie' ||
      /\bindie\b/i.test(genre) ||
      (!raw.tier && existing?.tier === 'indie')
        ? 'indie'
        : 'major';

    const coverageStatus: RadarCoverageStatus =
      raw.coverageStatus === 'covering' ? 'covering' : 'open';

    const customHero = raw.heroUrl?.trim() || undefined;
    const appIdChanged = Boolean(steamAppId && steamAppId !== existing?.steamAppId);
    const needsArt = Boolean(customHero) || !existing?.heroUrl || appIdChanged;

    let heroUrl = existing?.heroUrl || null;
    let logoUrl = existing?.logoUrl || null;
    let iconUrl = existing?.iconUrl || null;

    if (needsArt) {
      const art = await resolveRadarArtwork({
        title,
        steamAppId: steamAppId || undefined,
        customHeroUrl: customHero
      });
      heroUrl = art.heroUrl || heroUrl;
      logoUrl = art.heroUrl ? art.logoUrl || null : logoUrl;
      iconUrl = art.iconUrl || iconUrl;
    }

    await pool.query(
      `
      INSERT INTO radar_games (
        slug, title, release_date, release_month, platforms, genre, multiplayer,
        synopsis, trailer_youtube_id, store_url, steam_app_id,
        hero_url, logo_url, icon_url, tier, coverage_status, status, vote_count
      )
      VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11,
        $12, $13, $14, $15, $16, 'published', 0
      )
      ON CONFLICT (slug) DO UPDATE SET
        title = EXCLUDED.title,
        release_date = EXCLUDED.release_date,
        release_month = EXCLUDED.release_month,
        platforms = EXCLUDED.platforms,
        genre = CASE WHEN EXCLUDED.genre <> '' THEN EXCLUDED.genre ELSE radar_games.genre END,
        multiplayer = CASE WHEN EXCLUDED.multiplayer <> '' THEN EXCLUDED.multiplayer ELSE radar_games.multiplayer END,
        synopsis = CASE WHEN EXCLUDED.synopsis <> '' THEN EXCLUDED.synopsis ELSE radar_games.synopsis END,
        trailer_youtube_id = COALESCE(EXCLUDED.trailer_youtube_id, radar_games.trailer_youtube_id),
        store_url = COALESCE(EXCLUDED.store_url, radar_games.store_url),
        steam_app_id = COALESCE(EXCLUDED.steam_app_id, radar_games.steam_app_id),
        hero_url = COALESCE(EXCLUDED.hero_url, radar_games.hero_url),
        logo_url = EXCLUDED.logo_url,
        icon_url = COALESCE(EXCLUDED.icon_url, radar_games.icon_url),
        tier = EXCLUDED.tier,
        coverage_status = EXCLUDED.coverage_status,
        status = 'published',
        updated_at = NOW()
      `,
      [
        slug,
        title,
        releaseDate,
        releaseMonth,
        platforms,
        genre,
        multiplayer,
        synopsis,
        trailerYoutubeId,
        storeUrl,
        steamAppId,
        heroUrl,
        logoUrl,
        iconUrl,
        tier,
        coverageStatus
      ]
    );

    synced++;
  }

  return { synced, skipped };
}

export async function getPublishedRadarGames(voterHash?: string): Promise<RadarGame[]> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) return [];

  await syncRadarCatalog();

  const res = voterHash
    ? await pool.query(
        `
        SELECT g.*,
               EXISTS (
                 SELECT 1 FROM radar_votes v
                 WHERE v.game_slug = g.slug AND v.voter_hash = $1
               ) AS has_voted
        FROM radar_games g
        WHERE g.status = 'published'
        ORDER BY
          CASE WHEN g.release_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN 0 ELSE 1 END,
          g.release_date ASC,
          g.vote_count DESC,
          g.title ASC
        `,
        [voterHash]
      )
    : await pool.query(
        `
        SELECT g.*, FALSE AS has_voted
        FROM radar_games g
        WHERE g.status = 'published'
        ORDER BY
          CASE WHEN g.release_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN 0 ELSE 1 END,
          g.release_date ASC,
          g.vote_count DESC,
          g.title ASC
        `
      );

  return res.rows.map(mapRow);
}

export async function toggleRadarVote(
  slug: string,
  voterHash: string
): Promise<{ voteCount: number; hasVoted: boolean } | null> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) return null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const exists = await client.query(
      'SELECT slug FROM radar_games WHERE slug = $1 AND status = $2',
      [slug, 'published']
    );
    if (exists.rowCount === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const existingVote = await client.query(
      'SELECT id FROM radar_votes WHERE game_slug = $1 AND voter_hash = $2',
      [slug, voterHash]
    );

    let hasVoted = false;
    if ((existingVote.rowCount || 0) > 0) {
      await client.query(
        'DELETE FROM radar_votes WHERE game_slug = $1 AND voter_hash = $2',
        [slug, voterHash]
      );
      await client.query(
        'UPDATE radar_games SET vote_count = GREATEST(0, vote_count - 1), updated_at = NOW() WHERE slug = $1',
        [slug]
      );
      hasVoted = false;
    } else {
      await client.query(
        'INSERT INTO radar_votes (game_slug, voter_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [slug, voterHash]
      );
      await client.query(
        'UPDATE radar_games SET vote_count = vote_count + 1, updated_at = NOW() WHERE slug = $1',
        [slug]
      );
      hasVoted = true;
    }

    const updated = await client.query(
      'SELECT vote_count FROM radar_games WHERE slug = $1',
      [slug]
    );
    await client.query('COMMIT');

    return {
      voteCount: Number(updated.rows[0]?.vote_count || 0),
      hasVoted
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function nominateRadarGame(input: {
  title: string;
  platforms?: string[];
  storeUrl?: string;
  note?: string;
}): Promise<{ slug: string; alreadyExists: boolean }> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) throw new Error('Database not available');

  const cleanTitle = input.title.trim().slice(0, 120);
  const slug = slugify(cleanTitle);
  if (!slug) throw new Error('Please enter a valid game title.');

  const existing = await pool.query('SELECT slug, status FROM radar_games WHERE slug = $1', [slug]);
  if ((existing.rowCount || 0) > 0) {
    await pool.query(
      'UPDATE radar_games SET vote_count = vote_count + 1, updated_at = NOW() WHERE slug = $1',
      [slug]
    );
    return { slug, alreadyExists: true };
  }

  const storeUrl = (input.storeUrl || '').trim().slice(0, 300) || undefined;
  const steamAppId = extractSteamAppIdFromUrl(storeUrl);
  const art = await resolveRadarArtwork({ title: cleanTitle, steamAppId });
  const platforms = normalizePlatforms(input.platforms);

  await pool.query(
    `
    INSERT INTO radar_games (
      slug, title, release_date, release_month, platforms, genre, multiplayer,
      synopsis, store_url, steam_app_id, hero_url, logo_url, icon_url,
      tier, coverage_status, status, vote_count
    )
    VALUES (
      $1, $2, 'TBA 2027', 'TBA 2027', $3, 'Reader Nomination', '',
      $4, $5, $6, $7, $8, $9,
      'indie', 'open', 'staged', 1
    )
    `,
    [
      slug,
      cleanTitle,
      platforms,
      (input.note || '').trim().slice(0, 400),
      storeUrl || null,
      steamAppId || null,
      art.heroUrl || null,
      art.logoUrl || null,
      art.iconUrl || null
    ]
  );

  return { slug, alreadyExists: false };
}
