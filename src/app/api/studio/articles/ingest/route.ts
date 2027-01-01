import { NextResponse } from 'next/server';
import {
  createDraftArticle,
  findArticleByTrelloCardId,
  type ArticleSourceType
} from '@/lib/articles';
import { draftArticleWithGemini } from '@/lib/geminiArticle';
import { resolveRadarArtwork } from '@/lib/steamgriddb';
import { isStudioAuthenticated } from '@/lib/studioAuth';

export const dynamic = 'force-dynamic';

function isAuthorizedAutomation(request: Request): boolean {
  const expectedSecret = process.env.RADAR_SYNC_SECRET?.trim();
  if (!expectedSecret) return false;
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : (request.headers.get('x-sync-secret') || '').trim();
  return Boolean(token && token === expectedSecret);
}

function extractYoutubeId(raw?: string): string | undefined {
  if (!raw) return undefined;
  const clean = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) return clean;
  const match = clean.match(
    /(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/i
  );
  return match ? match[1] : undefined;
}

export async function POST(request: Request) {
  const authed = (await isStudioAuthenticated()) || isAuthorizedAutomation(request);
  if (!authed) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      trelloCardId?: string;
      cardTitle?: string;
      labels?: string[];
      scriptText?: string;
      youtubeUrl?: string;
      googleDocUrl?: string;
    };

    const trelloCardId = String(body.trelloCardId || '').trim() || undefined;
    const cardTitle = String(body.cardTitle || '').trim();
    const labels = Array.isArray(body.labels)
      ? body.labels.map((l) => String(l).trim()).filter(Boolean)
      : [];
    const scriptText = String(body.scriptText || '').trim();

    if (!cardTitle || !scriptText) {
      return NextResponse.json(
        { ok: false, error: 'cardTitle and scriptText are required.' },
        { status: 400 }
      );
    }

    // GUARDRAIL: Skip anything tagged or titled as CUTDOWN
    const isCutdown =
      labels.some((l) => /\bcutdown\b/i.test(l)) || /\bcutdown\b/i.test(cardTitle);
    if (isCutdown) {
      return NextResponse.json({
        ok: true,
        skipped: true,
        reason: 'Excluded by CUTDOWN guardrail.'
      });
    }

    // Prevent duplicate drafts if Trello poller sees the same card again
    if (trelloCardId) {
      const existing = await findArticleByTrelloCardId(trelloCardId);
      if (existing) {
        return NextResponse.json({
          ok: true,
          skipped: true,
          reason: 'Already drafted.',
          articleId: existing.id,
          slug: existing.slug
        });
      }
    }

    const isProducedShort =
      labels.some((l) => /produced\s*short/i.test(l)) || /produced\s*short/i.test(cardTitle);
    const sourceType: ArticleSourceType = isProducedShort
      ? 'produced_short'
      : trelloCardId
        ? 'longform'
        : 'manual';

    const youtubeId = extractYoutubeId(body.youtubeUrl);

    const draft = await draftArticleWithGemini({
      cardTitle,
      labels,
      scriptText,
      sourceType,
      youtubeUrl: body.youtubeUrl
    });

    // Resolve hero image: prefer official game art if gameTitle detected, fallback to YouTube thumbnail
    let heroUrl: string | undefined;
    if (draft.gameTitle) {
      const art = await resolveRadarArtwork({ title: draft.gameTitle });
      heroUrl = art.heroUrl;
    }
    if (!heroUrl && youtubeId) {
      heroUrl = `[https://i.ytimg.com/vi/$](https://i.ytimg.com/vi/$){youtubeId}/maxresdefault.jpg`;
    }

    const saved = await createDraftArticle({
      trelloCardId,
      title: draft.title,
      gameTitle: draft.gameTitle,
      category: draft.category,
      sourceType,
      summary: draft.summary,
      seoDescription: draft.seoDescription,
      contentMarkdown: draft.contentMarkdown,
      verdictBox: draft.verdictBox,
      visualMoments: draft.visualMoments,
      tags: draft.tags,
      youtubeId,
      heroUrl,
      googleDocUrl: body.googleDocUrl?.trim() || undefined
    });

    return NextResponse.json({
      ok: true,
      skipped: false,
      article: saved
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Article ingest failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
