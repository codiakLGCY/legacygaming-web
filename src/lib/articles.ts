import { getPool } from './db';
import { slugify } from './youtube';

export type ArticleCategory = 'review' | 'guide' | 'news';
export type ArticleStatus = 'draft' | 'published' | 'archived';
export type ArticleSourceType = 'longform' | 'produced_short' | 'manual';

export interface ReviewVerdictBox {
  verdict: string;
  playIf: string[];
  skipIf: string[];
  pros: string[];
  cons: string[];
}

export interface SuggestedVisualMoment {
  section: string;
  caption: string;
  visualCue: string;
  timestampHint?: string;
}

export interface StudioArticle {
  id: number;
  slug: string;
  trelloCardId?: string;
  title: string;
  gameTitle: string;
  gameSlug?: string;
  category: ArticleCategory;
  status: ArticleStatus;
  sourceType: ArticleSourceType;
  summary: string;
  seoDescription: string;
  contentMarkdown: string;
  verdictBox?: ReviewVerdictBox | null;
  visualMoments: SuggestedVisualMoment[];
  tags: string[];
  youtubeId?: string;
  heroUrl?: string;
  googleDocUrl?: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string | null;
}

const globalForArticles = globalThis as unknown as {
  articlesSchemaReady?: boolean;
};

export async function ensureArticlesSchema(): Promise<boolean> {
  if (globalForArticles.articlesSchemaReady) return true;
  const pool = getPool();
  if (!pool) return false;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS studio_articles (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      trello_card_id TEXT UNIQUE,
      title TEXT NOT NULL,
      game_title TEXT NOT NULL DEFAULT '',
      game_slug TEXT,
      category TEXT NOT NULL DEFAULT 'news',
      status TEXT NOT NULL DEFAULT 'draft',
      source_type TEXT NOT NULL DEFAULT 'longform',
      summary TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      content_markdown TEXT NOT NULL DEFAULT '',
      verdict_json JSONB,
      visual_moments_json JSONB NOT NULL DEFAULT '[]'::jsonb,
      tags TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
      youtube_id TEXT,
      hero_url TEXT,
      google_doc_url TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      published_at TIMESTAMPTZ
    );
  `);

  globalForArticles.articlesSchemaReady = true;
  return true;
}

function mapArticleRow(row: Record<string, unknown>): StudioArticle {
  const rawCategory = String(row.category || 'news');
  const category: ArticleCategory =
    rawCategory === 'review' || rawCategory === 'guide' ? rawCategory : 'news';

  const rawStatus = String(row.status || 'draft');
  const status: ArticleStatus =
    rawStatus === 'published' || rawStatus === 'archived' ? rawStatus : 'draft';

  const rawSource = String(row.source_type || 'longform');
  const sourceType: ArticleSourceType =
    rawSource === 'produced_short' || rawSource === 'manual' ? rawSource : 'longform';

  return {
    id: Number(row.id),
    slug: String(row.slug || ''),
    trelloCardId: row.trello_card_id ? String(row.trello_card_id) : undefined,
    title: String(row.title || ''),
    gameTitle: String(row.game_title || ''),
    gameSlug: row.game_slug ? String(row.game_slug) : undefined,
    category,
    status,
    sourceType,
    summary: String(row.summary || ''),
    seoDescription: String(row.seo_description || ''),
    contentMarkdown: String(row.content_markdown || ''),
    verdictBox: (row.verdict_json as ReviewVerdictBox | null) || null,
    visualMoments: Array.isArray(row.visual_moments_json)
      ? (row.visual_moments_json as SuggestedVisualMoment[])
      : [],
    tags: Array.isArray(row.tags) ? (row.tags as string[]) : [],
    youtubeId: row.youtube_id ? String(row.youtube_id) : undefined,
    heroUrl: row.hero_url ? String(row.hero_url) : undefined,
    googleDocUrl: row.google_doc_url ? String(row.google_doc_url) : undefined,
    createdAt: row.created_at ? new Date(String(row.created_at)).toISOString() : '',
    updatedAt: row.updated_at ? new Date(String(row.updated_at)).toISOString() : '',
    publishedAt: row.published_at ? new Date(String(row.published_at)).toISOString() : null
  };
}

export async function listStudioArticles(): Promise<StudioArticle[]> {
  const ready = await ensureArticlesSchema();
  const pool = getPool();
  if (!ready || !pool) return [];

  const res = await pool.query(`
    SELECT *
    FROM studio_articles
    ORDER BY
      CASE status WHEN 'draft' THEN 0 WHEN 'published' THEN 1 ELSE 2 END,
      updated_at DESC
  `);

  return res.rows.map(mapArticleRow);
}

export async function findArticleByTrelloCardId(
  trelloCardId: string
): Promise<StudioArticle | null> {
  const ready = await ensureArticlesSchema();
  const pool = getPool();
  if (!ready || !pool) return null;

  const res = await pool.query('SELECT * FROM studio_articles WHERE trello_card_id = $1', [
    trelloCardId
  ]);
  if (res.rowCount === 0) return null;
  return mapArticleRow(res.rows[0]);
}

export async function createDraftArticle(input: {
  trelloCardId?: string;
  title: string;
  gameTitle: string;
  category: ArticleCategory;
  sourceType: ArticleSourceType;
  summary: string;
  seoDescription: string;
  contentMarkdown: string;
  verdictBox?: ReviewVerdictBox | null;
  visualMoments?: SuggestedVisualMoment[];
  tags?: string[];
  youtubeId?: string;
  heroUrl?: string;
  googleDocUrl?: string;
}): Promise<StudioArticle> {
  const ready = await ensureArticlesSchema();
  const pool = getPool();
  if (!ready || !pool) throw new Error('Database unavailable');

  const baseSlug = slugify(input.title) || `article-${Date.now()}`;
  const gameSlug = input.gameTitle ? slugify(input.gameTitle) : null;

  // Ensure slug uniqueness
  let finalSlug = baseSlug;
  const existing = await pool.query('SELECT slug FROM studio_articles WHERE slug = $1', [
    finalSlug
  ]);
  if ((existing.rowCount || 0) > 0) {
    finalSlug = `${baseSlug}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const res = await pool.query(
    `
    INSERT INTO studio_articles (
      slug, trello_card_id, title, game_title, game_slug,
      category, status, source_type, summary, seo_description,
      content_markdown, verdict_json, visual_moments_json, tags,
      youtube_id, hero_url, google_doc_url
    )
    VALUES (
      $1, $2, $3, $4, $5,
      $6, 'draft', $7, $8, $9,
      $10, $11::jsonb, $12::jsonb, $13,
      $14, $15, $16
    )
    RETURNING *
    `,
    [
      finalSlug,
      input.trelloCardId || null,
      input.title.trim(),
      input.gameTitle.trim(),
      gameSlug,
      input.category,
      input.sourceType,
      input.summary.trim(),
      input.seoDescription.trim(),
      input.contentMarkdown.trim(),
      input.verdictBox ? JSON.stringify(input.verdictBox) : null,
      JSON.stringify(input.visualMoments || []),
      input.tags || [],
      input.youtubeId || null,
      input.heroUrl || null,
      input.googleDocUrl || null
    ]
  );

  return mapArticleRow(res.rows[0]);
}

export async function updateStudioArticle(
  id: number,
  patch: Partial<{
    title: string;
    gameTitle: string;
    category: ArticleCategory;
    status: ArticleStatus;
    summary: string;
    seoDescription: string;
    contentMarkdown: string;
    verdictBox: ReviewVerdictBox | null;
    tags: string[];
    youtubeId: string;
    heroUrl: string;
  }>
): Promise<StudioArticle | null> {
  const ready = await ensureArticlesSchema();
  const pool = getPool();
  if (!ready || !pool) throw new Error('Database unavailable');

  const curRes = await pool.query('SELECT * FROM studio_articles WHERE id = $1', [id]);
  if (curRes.rowCount === 0) return null;
  const cur = mapArticleRow(curRes.rows[0]);

  const nextTitle = patch.title !== undefined ? patch.title.trim() || cur.title : cur.title;
  const nextGameTitle =
    patch.gameTitle !== undefined ? patch.gameTitle.trim() : cur.gameTitle;
  const nextGameSlug = nextGameTitle ? slugify(nextGameTitle) : null;
  const nextCategory = patch.category || cur.category;
  const nextStatus = patch.status || cur.status;
  const nextSummary = patch.summary !== undefined ? patch.summary.trim() : cur.summary;
  const nextSeo =
    patch.seoDescription !== undefined ? patch.seoDescription.trim() : cur.seoDescription;
  const nextMarkdown =
    patch.contentMarkdown !== undefined ? patch.contentMarkdown : cur.contentMarkdown;
  const nextVerdict =
    patch.verdictBox !== undefined ? patch.verdictBox : cur.verdictBox || null;
  const nextTags = patch.tags !== undefined ? patch.tags : cur.tags;
  const nextYoutubeId =
    patch.youtubeId !== undefined ? patch.youtubeId.trim() || null : cur.youtubeId || null;
  const nextHeroUrl =
    patch.heroUrl !== undefined ? patch.heroUrl.trim() || null : cur.heroUrl || null;

  const publishedAt =
    nextStatus === 'published'
      ? cur.publishedAt || new Date().toISOString()
      : cur.publishedAt || null;

  const updated = await pool.query(
    `
    UPDATE studio_articles
    SET title = $2,
        game_title = $3,
        game_slug = $4,
        category = $5,
        status = $6,
        summary = $7,
        seo_description = $8,
        content_markdown = $9,
        verdict_json = $10::jsonb,
        tags = $11,
        youtube_id = $12,
        hero_url = $13,
        published_at = $14,
        updated_at = NOW()
    WHERE id = $1
    RETURNING *
    `,
    [
      id,
      nextTitle,
      nextGameTitle,
      nextGameSlug,
      nextCategory,
      nextStatus,
      nextSummary,
      nextSeo,
      nextMarkdown,
      nextVerdict ? JSON.stringify(nextVerdict) : null,
      nextTags,
      nextYoutubeId,
      nextHeroUrl,
      publishedAt
    ]
  );

  return mapArticleRow(updated.rows[0]);
}

export async function deleteStudioArticle(id: number): Promise<boolean> {
  const ready = await ensureArticlesSchema();
  const pool = getPool();
  if (!ready || !pool) return false;
  const res = await pool.query('DELETE FROM studio_articles WHERE id = $1', [id]);
  return (res.rowCount || 0) > 0;
}
