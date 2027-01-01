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

interface ChannelVideoCandidate {
  id: string;
  title: string;
}

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'this',
  'that',
  'from',
  'your',
  'you',
  'are',
  'was',
  'have',
  'what',
  'how',
  'why',
  'into',
  'about',
  'new',
  'video',
  'guide',
  'review',
  'misc'
]);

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

function expandShorthand(text: string): string {
  return text
    .toLowerCase()
    .replace(/\bwiks\b/g, 'wish i knew sooner')
    .replace(/\bb4ub\b/g, 'before you buy')
    .replace(/\btga\b/g, 'the game awards')
    .replace(/\bs(\d+)\b/g, 'season $1')
    .replace(/\bp(\d+)\b/g, 'part $1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  return expandShorthand(text)
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

async function fetchRecentChannelVideos(): Promise<ChannelVideoCandidate[]> {
  const channelId = process.env.YOUTUBE_CHANNEL_ID?.trim();
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!channelId) return [];

  // Primary: YouTube Data API uploads playlist (1 quota unit, returns last 50 uploads)
  if (apiKey && channelId.startsWith('UC')) {
    try {
      const uploadsPlaylistId = `UU${channelId.slice(2)}`;
      const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(
        uploadsPlaylistId
      )}&key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as {
          items?: { snippet?: { title?: string; resourceId?: { videoId?: string } } }[];
        };
        const list = (json.items || [])
          .map((item) => ({
            id: String(item.snippet?.resourceId?.videoId || '').trim(),
            title: String(item.snippet?.title || '').trim()
          }))
          .filter((v) => v.id && v.title);
        if (list.length > 0) return list;
      }
    } catch {
      // Fall through to free RSS feed
    }
  }

  // Fallback: Public YouTube RSS feed (0 quota, last 15 uploads)
  try {
    const rssRes = await fetch(
      `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`,
      { cache: 'no-store' }
    );
    if (!rssRes.ok) return [];
    const xml = await rssRes.text();
    const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) || [];
    const list: ChannelVideoCandidate[] = [];
    for (const entry of entries) {
      const idMatch = entry.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
      const titleMatch = entry.match(/<title>([^<]+)<\/title>/);
      if (idMatch?.[1] && titleMatch?.[1]) {
        list.push({ id: idMatch[1].trim(), title: titleMatch[1].trim() });
      }
    }
    return list;
  } catch {
    return [];
  }
}

async function autoMatchChannelVideoId(
  cardTitle: string,
  draftTitle: string,
  gameTitle: string
): Promise<string | undefined> {
  const candidates = await fetchRecentChannelVideos();
  if (candidates.length === 0) return undefined;

  const queryTokens = new Set<string>([
    ...tokenize(cardTitle),
    ...tokenize(draftTitle),
    ...tokenize(gameTitle)
  ]);
  const gameTokens = tokenize(gameTitle);

  if (queryTokens.size === 0) return undefined;

  let bestId: string | undefined;
  let bestScore = 0;

  for (const video of candidates) {
    const videoTokens = new Set(tokenize(video.title));
    if (videoTokens.size === 0) continue;

    let overlap = 0;
    for (const t of queryTokens) {
      if (videoTokens.has(t)) overlap++;
    }

    // Bonus if the primary game title appears in the YouTube title
    let gameBonus = 0;
    if (gameTokens.length > 0 && gameTokens.every((t) => videoTokens.has(t))) {
      gameBonus = 2;
    }

    const score = overlap + gameBonus;
    if (score > bestScore) {
      bestScore = score;
      bestId = video.id;
    }
  }

  // Require at least 2 meaningful word matches (or exact game + 1 keyword) to avoid false matches
  return bestScore >= 3 ? bestId : undefined;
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

    // GUARDRAIL: Skip anything tagged "Short-Form Video (Cutdown)" or titled with CUTDOWN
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

    // Match "Short-Form Video (Produced)" or "Produced Short"
    const isProducedShort =
      labels.some(
        (l) => /produced\s*short/i.test(l) || (/short/i.test(l) && /\bproduced\b/i.test(l))
      ) || /produced\s*short/i.test(cardTitle);

    const sourceType: ArticleSourceType = isProducedShort
      ? 'produced_short'
      : trelloCardId
        ? 'longform'
        : 'manual';

    const explicitYoutubeId = extractYoutubeId(body.youtubeUrl);

    const draft = await draftArticleWithGemini({
      cardTitle,
      labels,
      scriptText,
      sourceType,
      youtubeUrl: body.youtubeUrl
    });

    // Auto-match against Legacy Gaming's YouTube channel if no link was on the Trello card
    const youtubeId =
      explicitYoutubeId ||
      (await autoMatchChannelVideoId(cardTitle, draft.title, draft.gameTitle));

    // Resolve hero image: prefer official game art if gameTitle detected, fallback to YouTube thumbnail
    let heroUrl: string | undefined;
    if (draft.gameTitle) {
      const art = await resolveRadarArtwork({ title: draft.gameTitle });
      heroUrl = art.heroUrl;
    }
    if (!heroUrl && youtubeId) {
      heroUrl = `https://i.ytimg.com/vi/${youtubeId}/maxresdefault.jpg`;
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
      autoMatchedYoutubeId: !explicitYoutubeId && Boolean(youtubeId),
      article: saved
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Article ingest failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
