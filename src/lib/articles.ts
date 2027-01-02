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

export interface ArticleFaqItem {
  question: string;
  answer: string;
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
  authorName: string;
  summary: string;
  seoDescription: string;
  quickAnswer: string;
  contentMarkdown: string;
  verdictBox?: ReviewVerdictBox | null;
  faqs: ArticleFaqItem[];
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
      author_name TEXT NOT NULL DEFAULT 'Legacy Gaming',
      summary TEXT NOT NULL DEFAULT '',
      seo_description TEXT NOT NULL DEFAULT '',
      quick_answer TEXT NOT NULL DEFAULT '',
      content_markdown TEXT NOT NULL DEFAULT '',
      verdict_json JSONB,
      faq_json JSONB NOT NULL DEFAULT '[]'::jsonb,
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

  // Safe migrations for existing tables
  await pool.query(`
    ALTER TABLE studio_articles
      ADD COLUMN IF NOT EXISTS author_name TEXT NOT NULL DEFAULT 'Legacy Gaming',
      ADD COLUMN IF NOT EXISTS quick_answer TEXT NOT NULL DEFAULT '',
      ADD COLUMN IF NOT EXISTS faq_json JSONB NOT NULL DEFAULT '[]'::jsonb;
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
    authorName: String(row.author_name || 'Legacy Gaming'),
    summary: String(row.summary || ''),
    seoDescription: String(row.seo_description || ''),
    quickAnswer: String(row.quick_answer || ''),
    contentMarkdown: String(row.content_markdown || ''),
    verdictBox: (row.verdict_json as ReviewVerdictBox | null) || null,
    faqs: Array.isArray(row.faq_json) ? (row.faq_json as ArticleFaqItem[]) : [],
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

export async function getStudioArticleById(id: number): Promise<StudioArticle | null> {
  const ready = await ensureArticlesSchema();
  const pool = getPool();
  if (!ready || !pool) return null;

  const res = await pool.query('SELECT * FROM studio_articles WHERE id = $1', [id]);
  if (res.rowCount === 0) return null;
  return mapArticleRow(res.rows[0]);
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
  authorName?: string;
  summary: string;
  seoDescription: string;
  quickAnswer?: string;
  contentMarkdown: string;
  verdictBox?: ReviewVerdictBox | null;
  faqs?: ArticleFaqItem[];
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
      category, status, source_type, author_name,
      summary, seo_description, quick_answer, content_markdown,
      verdict_json, faq_json, visual_moments_json, tags,
      youtube_id, hero_url, google_doc_url
    )
    VALUES (
      $1, $2, $3, $4, $5,
      $6, 'draft', $7, $8,
      $9, $10, $11, $12,
      $13::jsonb, $14::jsonb, $15::jsonb, $16,
      $17, $18, $19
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
      (input.authorName || 'Legacy Gaming').trim(),
      input.summary.trim(),
      input.seoDescription.trim(),
      (input.quickAnswer || '').trim(),
      input.contentMarkdown.trim(),
      input.verdictBox ? JSON.stringify(input.verdictBox) : null,
      JSON.stringify(input.faqs || []),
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
    slug: string;
    title: string;
    gameTitle: string;
    category: ArticleCategory;
    status: ArticleStatus;
    authorName: string;
    summary: string;
    seoDescription: string;
    quickAnswer: string;
    contentMarkdown: string;
    verdictBox: ReviewVerdictBox | null;
    faqs: ArticleFaqItem[];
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

  const nextSlug =
    patch.slug !== undefined && slugify(patch.slug)
      ? slugify(patch.slug)
      : cur.slug;
  const nextTitle = patch.title !== undefined ? patch.title.trim() || cur.title : cur.title;
  const nextGameTitle =
    patch.gameTitle !== undefined ? patch.gameTitle.trim() : cur.gameTitle;
  const nextGameSlug = nextGameTitle ? slugify(nextGameTitle) : null;
  const nextCategory = patch.category || cur.category;
  const nextStatus = patch.status || cur.status;
  const nextAuthor =
    patch.authorName !== undefined
      ? patch.authorName.trim() || 'Legacy Gaming'
      : cur.authorName;
  const nextSummary = patch.summary !== undefined ? patch.summary.trim() : cur.summary;
  const nextSeo =
    patch.seoDescription !== undefined ? patch.seoDescription.trim() : cur.seoDescription;
  const nextQuickAnswer =
    patch.quickAnswer !== undefined ? patch.quickAnswer.trim() : cur.quickAnswer;
  const nextMarkdown =
    patch.contentMarkdown !== undefined ? patch.contentMarkdown : cur.contentMarkdown;
  const nextVerdict =
    patch.verdictBox !== undefined ? patch.verdictBox : cur.verdictBox || null;
  const nextFaqs = patch.faqs !== undefined ? patch.faqs : cur.faqs;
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
    SET slug = $2,
        title = $3,
        game_title = $4,
        game_slug = $5,
        category = $6,
        status = $7,
        author_name = $8,
        summary = $9,
        seo_description = $10,
        quick_answer = $11,
        content_markdown = $12,
        verdict_json = $13::jsonb,
        faq_json = $14::jsonb,
        tags = $15,
        youtube_id = $16,
        hero_url = $17,
        published_at = $18,
        updated_at = NOW()
    WHERE id = $1
    RETURNING *
    `,
    [
      id,
      nextSlug,
      nextTitle,
      nextGameTitle,
      nextGameSlug,
      nextCategory,
      nextStatus,
      nextAuthor,
      nextSummary,
      nextSeo,
      nextQuickAnswer,
      nextMarkdown,
      nextVerdict ? JSON.stringify(nextVerdict) : null,
      JSON.stringify(nextFaqs || []),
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
