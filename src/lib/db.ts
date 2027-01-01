import { Pool } from 'pg';

const globalForPg = globalThis as unknown as {
  pgPool?: Pool;
  schemaReady?: Promise<void>;
};

export function hasDatabase(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getPool(): Pool | null {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) return null;

  if (!globalForPg.pgPool) {
    globalForPg.pgPool = new Pool({
      connectionString: url,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000
    });
  }

  return globalForPg.pgPool;
}

export async function ensureSchema(): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;

  if (!globalForPg.schemaReady) {
    globalForPg.schemaReady = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS articles (
          slug TEXT PRIMARY KEY,
          youtube_id TEXT UNIQUE,
          title TEXT NOT NULL,
          category TEXT NOT NULL DEFAULT 'guide',
          game_slug TEXT,
          game_title TEXT,
          event_tag TEXT,
          excerpt TEXT NOT NULL DEFAULT '',
          author TEXT NOT NULL DEFAULT 'Legacy Gaming',
          thumbnail TEXT NOT NULL DEFAULT '',
          published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          read_time TEXT NOT NULL DEFAULT '5 min read',
          quick_review JSONB,
          sections JSONB NOT NULL DEFAULT '[]'::jsonb,
          checklist JSONB,
          status TEXT NOT NULL DEFAULT 'draft',
          source TEXT NOT NULL DEFAULT 'manual',
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS radar_games (
          slug TEXT PRIMARY KEY,
          title TEXT NOT NULL,
          release_date TEXT NOT NULL DEFAULT 'TBA 2027',
          release_month TEXT NOT NULL DEFAULT 'TBA 2027',
          platforms TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
          genre TEXT NOT NULL DEFAULT '',
          multiplayer TEXT NOT NULL DEFAULT '',
          synopsis TEXT NOT NULL DEFAULT '',
          trailer_youtube_id TEXT,
          store_url TEXT,
          steam_app_id INTEGER,
          hero_url TEXT,
          logo_url TEXT,
          icon_url TEXT,
          tier TEXT NOT NULL DEFAULT 'major',
          coverage_status TEXT NOT NULL DEFAULT 'open',
          status TEXT NOT NULL DEFAULT 'staged',
          vote_count INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS radar_votes (
          id SERIAL PRIMARY KEY,
          game_slug TEXT NOT NULL REFERENCES radar_games(slug) ON DELETE CASCADE,
          voter_hash TEXT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          UNIQUE (game_slug, voter_hash)
        );
      `);
    })().catch((err) => {
      globalForPg.schemaReady = undefined;
      throw err;
    });
  }

  await globalForPg.schemaReady;
  return true;
}
