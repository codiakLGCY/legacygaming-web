import { ensureSchema, getPool } from './db';
import { fetchSteamGridDBArtwork } from './steamgriddb';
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

interface RadarSeedItem {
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
  tier: RadarTier;
  coverageStatus: RadarCoverageStatus;
  voteCount: number;
}

const STARTER_RADAR_SEED: RadarSeedItem[] = [
  {
    title: 'Ananta',
    releaseDate: '2027-01-15',
    releaseMonth: 'Jan 2027',
    platforms: ['PC', 'PS5', 'Mobile'],
    genre: 'Urban Open-World Action RPG',
    multiplayer: 'Single-Player & Co-op',
    synopsis:
      'High-speed urban traversal, anime-styled combat, and paranormal investigation across a dense neon metropolis.',
    storeUrl: 'https://www.anantagame.com/',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 34
  },
  {
    title: 'Fable',
    releaseDate: '2027-02-23',
    releaseMonth: 'Feb 2027',
    platforms: ['PC', 'Xbox Series X|S', 'PS5'],
    genre: 'Open-World Action RPG',
    multiplayer: 'Single-Player',
    synopsis:
      'Playground Games reimagines Albion with reactive choice-driven storytelling, dry British humor, and fluid melee-plus-magic combat.',
    storeUrl: 'https://www.xbox.com/games/fable',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 68
  },
  {
    title: 'Tomb Raider: Legacy of Atlantis',
    releaseDate: '2027-02-12',
    releaseMonth: 'Feb 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Action-Adventure',
    multiplayer: 'Single-Player',
    synopsis:
      'Lara Croft returns in a globetrotting adventure blending classic tomb-raiding puzzles with modern traversal and stealth combat.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 29
  },
  {
    title: 'Metro 2039',
    releaseDate: '2027-02-04',
    releaseMonth: 'Feb 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Story-Driven Survival FPS',
    multiplayer: 'Single-Player',
    synopsis:
      'A gritty return to the post-apocalyptic wasteland with atmospheric survival mechanics, scarce ammo, and tense mutant encounters.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 41
  },
  {
    title: 'Subnautica 2',
    releaseDate: '2027-03-18',
    releaseMonth: 'Mar 2027',
    platforms: ['PC', 'Xbox Series X|S'],
    genre: 'Underwater Survival Crafting',
    multiplayer: 'Solo & 4-Player Co-op',
    synopsis:
      'Dive into an all-new alien ocean world with optional co-op, upgraded base building, and brand-new leviathans lurking in the deep.',
    storeUrl: 'https://store.steampowered.com/app/1962700/',
    steamAppId: 1962700,
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 57
  },
  {
    title: 'HUNGER',
    releaseDate: '2027-03-25',
    releaseMonth: 'Mar 2027',
    platforms: ['PC'],
    genre: 'Extraction Horror RPG',
    multiplayer: 'Solo & Squad PvPvE',
    synopsis:
      'A Napoleonic-era horror extraction shooter-slasher blending flintlock gunplay, brutal melee combat, and RPG progression.',
    storeUrl: 'https://store.steampowered.com/app/1752080/',
    steamAppId: 1752080,
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 46
  },
  {
    title: 'Persona 4 Revival',
    releaseDate: '2027-04-16',
    releaseMonth: 'Apr 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: 'Turn-Based JRPG',
    multiplayer: 'Single-Player',
    synopsis:
      'A full ground-up remake of the beloved murder-mystery JRPG set in rural Inaba, rebuilt with modern visuals and combat refinements.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 52
  },
  {
    title: 'Judas',
    releaseDate: '2027-05-20',
    releaseMonth: 'May 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Narrative Immersive Sim FPS',
    multiplayer: 'Single-Player',
    synopsis:
      'From Ghost Story Games: survive a disintegrating starship where shifting alliances dynamically reshape the story and your survival.',
    storeUrl: 'https://store.steampowered.com/app/388860/',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 38
  },
  {
    title: 'Light No Fire',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5'],
    genre: 'Fantasy Survival Sandbox',
    multiplayer: 'Multiplayer Shared World',
    synopsis:
      'Hello Games’ Earth-sized fantasy planet featuring dragons, deep oceans, real-scale mountains, and collaborative kingdom building.',
    storeUrl: 'https://store.steampowered.com/app/2719590/',
    steamAppId: 2719590,
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 63
  },
  {
    title: 'Exodus',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Sci-Fi Action RPG',
    multiplayer: 'Single-Player',
    synopsis:
      'A narrative sci-fi RPG built around time dilation—where every deep-space mission causes decades to pass back home.',
    storeUrl: 'https://www.exodusgame.com/',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 49
  },
  {
    title: 'Total War: WARHAMMER 40,000',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC'],
    genre: 'Grand Strategy / Real-Time Tactics',
    multiplayer: 'Single-Player & Multiplayer',
    synopsis:
      'Large-scale grimdark warfare across the 41st Millennium combining galactic campaign strategy with massive real-time battles.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 74
  },
  {
    title: 'Intergalactic: The Heretic Prophet',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PS5'],
    genre: 'Sci-Fi Action-Adventure',
    multiplayer: 'Single-Player',
    synopsis:
      'Naughty Dog’s retro-futuristic bounty hunter adventure stranded on a mysterious, isolated planet cut off from the universe.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 44
  }
];

function mapRow(row: Record<string, unknown>): RadarGame {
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
    voteCount: Number(row.vote_count || 0),
    hasVoted: Boolean(row.has_voted)
  };
}

export async function seedInitialRadarGames(): Promise<void> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) return;

  const countRes = await pool.query('SELECT COUNT(*)::int AS count FROM radar_games');
  if ((countRes.rows[0]?.count || 0) > 0) return;

  const enriched = await Promise.all(
    STARTER_RADAR_SEED.map(async (item) => {
      const slug = slugify(item.title);
      const art = await fetchSteamGridDBArtwork(item.title, slug);
      return { ...item, slug, art };
    })
  );

  for (const g of enriched) {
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
        $12, $13, $14, $15, $16, 'published', $17
      )
      ON CONFLICT (slug) DO NOTHING
      `,
      [
        g.slug,
        g.title,
        g.releaseDate,
        g.releaseMonth,
        g.platforms,
        g.genre,
        g.multiplayer,
        g.synopsis,
        g.trailerYoutubeId || null,
        g.storeUrl || null,
        g.steamAppId || null,
        g.art.heroUrl || null,
        g.art.logoUrl || null,
        g.art.iconUrl || null,
        g.tier,
        g.coverageStatus,
        g.voteCount
      ]
    );
  }
}

export async function getPublishedRadarGames(voterHash?: string): Promise<RadarGame[]> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) return [];

  await seedInitialRadarGames();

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
          g.vote_count DESC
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
          g.vote_count DESC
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

  const art = await fetchSteamGridDBArtwork(cleanTitle, slug);
  const platforms =
    input.platforms && input.platforms.length > 0 ? input.platforms : ['PC'];

  await pool.query(
    `
    INSERT INTO radar_games (
      slug, title, release_date, release_month, platforms, genre, multiplayer,
      synopsis, store_url, hero_url, logo_url, icon_url,
      tier, coverage_status, status, vote_count
    )
    VALUES (
      $1, $2, 'TBA 2027', 'TBA 2027', $3, 'Reader Nomination', '',
      $4, $5, $6, $7, $8,
      'indie', 'open', 'staged', 1
    )
    `,
    [
      slug,
      cleanTitle,
      platforms,
      (input.note || '').trim().slice(0, 400),
      (input.storeUrl || '').trim().slice(0, 300) || null,
      art.heroUrl || null,
      art.logoUrl || null,
      art.iconUrl || null
    ]
  );

  return { slug, alreadyExists: false };
}
