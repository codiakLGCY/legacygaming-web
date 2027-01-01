import type { Article, ContentCategory, GameHub, VideoChapter } from './content';
import { fetchSteamGridDBArtwork } from './steamgriddb';

const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';
const CHANNEL_HANDLE = 'LegacyGamingUS';
export const REVIEWS_PLAYLIST_ID = 'PL3cd64h-4d1A6UKS5YS51Qg-FEdwD1wsW';
const REVALIDATE_SECONDS = 1800; // 30-minute cache

const NON_GAME_PLAYLIST_PATTERNS = [
  /brutally honest review/i,
  /\breviews?\b/i,
  /\bshorts?\b/i,
  /\blive\s*streams?\b/i,
  /\bpodcasts?\b/i,
  /\bnews\b/i,
  /wish i knew sooner/i,
  /steam.*sale/i,
  /game awards/i,
  /summer game fest/i,
  /best games/i,
  /top \d+/i
];

const NEWS_TITLE_PATTERNS = [
  /game awards/i,
  /summer game fest/i,
  /steam.*sale/i,
  /winter sale|summer sale|autumn sale|spring sale/i,
  /state of play|xbox showcase|nintendo direct|gamescom|tgs|pax/i,
  /\bnews\b|\breveal|\bdelay|\bannounced|\bupcoming|\btrailer\b/i,
  /games coming|release date|must-play games|worth grabbing/i
];

const BOILERPLATE_PATTERNS = [
  /legacy gaming merch/i,
  /join this channel/i,
  /follow legacy gaming/i,
  /subscribe to/i,
  /business inquiries/i,
  /use code\b/i,
  /promo code/i,
  /tiktok:|discord:|twitter:|instagram:|twitch:/i,
  /https?:\/\/(www\.)?(tiktok|discord|twitter|x|instagram|youtube|bit\.ly|legacygaming\.gg\/shop)/i
];

interface YTThumbnailSet {
  maxres?: { url: string };
  standard?: { url: string };
  high?: { url: string };
  medium?: { url: string };
  default?: { url: string };
}

interface YTPlaylistItem {
  snippet: {
    title: string;
    description: string;
    publishedAt: string;
    thumbnails?: YTThumbnailSet;
    resourceId?: { videoId?: string };
  };
  contentDetails?: {
    videoId?: string;
    videoPublishedAt?: string;
  };
}

interface YTPlaylist {
  id: string;
  snippet: {
    title: string;
    description: string;
    publishedAt: string;
    thumbnails?: YTThumbnailSet;
  };
  contentDetails: {
    itemCount: number;
  };
}

interface YTVideo {
  id: string;
  snippet: {
    title: string;
    description: string;
    publishedAt: string;
    thumbnails?: YTThumbnailSet;
  };
  contentDetails: {
    duration: string;
  };
}

export interface YouTubeSiteData {
  games: GameHub[];
  articles: Article[];
}

function getApiKey(): string | null {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  return key || null;
}

async function ytFetch<T>(endpoint: string, params: Record<string, string>): Promise<T | null> {
  const key = getApiKey();
  if (!key) return null;

  const url = new URL(`${YT_API_BASE}/${endpoint}`);
  url.searchParams.set('key', key);
  for (const [k, v] of Object.entries(params)) {
    url.searchParams.set(k, v);
  }

  try {
    const res = await fetch(url.toString(), {
      next: { revalidate: REVALIDATE_SECONDS }
    });
    if (!res.ok) {
      console.error(`YouTube API error (${res.status}) on ${endpoint}`);
      return null;
    }
    return (await res.json()) as T;
  } catch (err) {
    console.error(`YouTube API fetch failed on ${endpoint}:`, err);
    return null;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72);
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function pickThumbnail(thumbs?: YTThumbnailSet, videoId?: string): string {
  if (thumbs?.maxres?.url) return thumbs.maxres.url;
  if (thumbs?.high?.url) return thumbs.high.url;
  if (thumbs?.standard?.url) return thumbs.standard.url;
  if (thumbs?.medium?.url) return thumbs.medium.url;
  if (videoId) return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
  return '';
}

function parseIsoDurationSeconds(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const h = Number(match[1] || 0);
  const m = Number(match[2] || 0);
  const s = Number(match[3] || 0);
  return h * 3600 + m * 60 + s;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

function formatDurationLabel(seconds: number): string {
  if (!seconds || seconds <= 0) return 'Video';
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins} min watch`;
}

function parseTimestampToSeconds(ts: string): number {
  const parts = ts.split(':').map((n) => Number(n));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

function extractChapters(desc: string): VideoChapter[] {
  const chapters: VideoChapter[] = [];
  const lines = desc.split(/\r?\n/);

  for (const raw of lines) {
    const line = raw.trim();
    const match = line.match(/^(\d{1,2}:\d{2}(?::\d{2})?)\s*[-–—|]?\s+(.+)$/);
    if (match) {
      const time = match[1];
      const label = match[2].trim();
      if (label.length >= 2) {
        chapters.push({
          time,
          seconds: parseTimestampToSeconds(time),
          label
        });
      }
    }
  }
  return chapters;
}

function isBoilerplateBlock(block: string): boolean {
  const trimmed = block.trim();
  if (!trimmed) return true;
  if (/^https?:\/\/\S+$/i.test(trimmed)) return true;
  if (/^#/.test(trimmed)) return true;
  if (BOILERPLATE_PATTERNS.some((re) => re.test(trimmed))) return true;
  const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const timestampLines = lines.filter((l) => /^\d{1,2}:\d{2}/.test(l));
  if (lines.length > 0 && timestampLines.length / lines.length >= 0.5) return true;
  return false;
}

function cleanDescriptionExcerpt(desc: string): string {
  const lines = desc
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(
      (l) =>
        l &&
        !/^https?:\/\//i.test(l) &&
        !/^#/.test(l) &&
        !/^\d{1,2}:\d{2}/.test(l) &&
        !BOILERPLATE_PATTERNS.some((re) => re.test(l))
    );
  const first = lines[0] || 'Watch the full Legacy Gaming breakdown and coverage.';
  return first.length > 180 ? `${first.slice(0, 177)}...` : first;
}

function buildSectionsFromDescription(desc: string, title: string): { heading: string; body: string }[] {
  const cleanParagraphs = desc
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => !isBoilerplateBlock(p))
    .slice(0, 3);

  if (cleanParagraphs.length === 0) {
    return [
      {
        heading: 'Video Overview',
        body: `Watch the full video above for Legacy Gaming's complete coverage of ${title}.`
      }
    ];
  }

  return cleanParagraphs.map((p, idx) => ({
    heading: idx === 0 ? 'Overview' : 'Additional Notes',
    body: p
  }));
}

function cleanGameTitleFromPlaylist(playlistTitle: string): string {
  return decodeHtml(playlistTitle)
    .replace(/\s*[-|–—]\s*(guides?|tips|walkthrough|coverage|videos?|gameplay|all videos).*$/i, '')
    .replace(/\s+(guides?\s*(&|and)\s*tips|guides?|tips|walkthrough|coverage)$/i, '')
    .trim();
}

function isGameHubPlaylist(playlist: YTPlaylist): boolean {
  if (playlist.id === REVIEWS_PLAYLIST_ID) return false;
  if (!playlist.contentDetails?.itemCount || playlist.contentDetails.itemCount < 1) return false;
  const title = playlist.snippet.title || '';
  return !NON_GAME_PLAYLIST_PATTERNS.some((re) => re.test(title));
}

function classifyVideo(title: string, isInReviewsPlaylist: boolean): ContentCategory {
  if (isInReviewsPlaylist || /\breview\b/i.test(title)) return 'review';
  if (NEWS_TITLE_PATTERNS.some((re) => re.test(title))) return 'news';
  return 'guide';
}

function matchGameHub(title: string, hubs: GameHub[]): GameHub | undefined {
  const lower = title.toLowerCase();
  const sorted = [...hubs].sort((a, b) => b.title.length - a.title.length);
  return sorted.find((hub) => hub.title.length >= 3 && lower.includes(hub.title.toLowerCase()));
}

async function fetchChannelInfo(): Promise<{ channelId: string; uploadsPlaylistId: string } | null> {
  const data = await ytFetch<{
    items?: { id: string; contentDetails?: { relatedPlaylists?: { uploads?: string } } }[];
  }>('channels', {
    part: 'contentDetails',
    forHandle: CHANNEL_HANDLE
  });

  const item = data?.items?.[0];
  const uploadsPlaylistId = item?.contentDetails?.relatedPlaylists?.uploads;
  if (!item?.id || !uploadsPlaylistId) return null;
  return { channelId: item.id, uploadsPlaylistId };
}

async function fetchPlaylistItems(playlistId: string, maxResults = 30): Promise<YTPlaylistItem[]> {
  const data = await ytFetch<{ items?: YTPlaylistItem[] }>('playlistItems', {
    part: 'snippet,contentDetails',
    playlistId,
    maxResults: String(maxResults)
  });

  return (data?.items || []).filter((item) => {
    const t = item.snippet?.title;
    return t && t !== 'Private video' && t !== 'Deleted video';
  });
}

async function fetchVideosByIds(ids: string[]) {
  const map = new Map<string, YTVideo>();
  const unique = Array.from(new Set(ids)).filter(Boolean);

  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50);
    const data = await ytFetch<{ items?: YTVideo[] }>('videos', {
      part: 'snippet,contentDetails',
      id: batch.join(',')
    });
    for (const v of data?.items || []) {
      map.set(v.id, v);
    }
  }
  return map;
}

function toArticle(video: YTVideo, category: ContentCategory, matchedHub?: GameHub): Article {
  const title = decodeHtml(video.snippet.title);
  const desc = video.snippet.description || '';
  const seconds = parseIsoDurationSeconds(video.contentDetails?.duration || '');
  const excerpt = cleanDescriptionExcerpt(desc);
  const chapters = extractChapters(desc);

  return {
    slug: `${slugify(title)}--${video.id}`,
    title,
    category,
    gameSlug: matchedHub?.slug,
    gameTitle: matchedHub?.title,
    excerpt,
    publishedAt: formatDate(video.snippet.publishedAt),
    readTime: formatDurationLabel(seconds),
    author: 'Legacy Gaming',
    youtubeId: video.id,
    isProducedShort: false,
    thumbnail: pickThumbnail(video.snippet.thumbnails, video.id),
    chapters: chapters.length > 0 ? chapters : undefined,
    sections: buildSectionsFromDescription(desc, title)
  };
}

export async function fetchYouTubeSiteData(): Promise<YouTubeSiteData | null> {
  if (!getApiKey()) return null;

  const channel = await fetchChannelInfo();
  if (!channel) return null;

  const [playlistsRes, reviewItems, uploadItems] = await Promise.all([
    ytFetch<{ items?: YTPlaylist[] }>('playlists', {
      part: 'snippet,contentDetails',
      channelId: channel.channelId,
      maxResults: '50'
    }),
    fetchPlaylistItems(REVIEWS_PLAYLIST_ID, 25),
    fetchPlaylistItems(channel.uploadsPlaylistId, 50)
  ]);

  const rawPlaylists = playlistsRes?.items || [];
  const baseGames: GameHub[] = rawPlaylists
    .filter(isGameHubPlaylist)
    .map((pl) => {
      const cleanTitle = cleanGameTitleFromPlaylist(pl.snippet.title);
      const plTime = new Date(pl.snippet.publishedAt).getTime();
      return {
        slug: slugify(cleanTitle),
        title: cleanTitle,
        genre: 'Game Coverage Hub',
        platforms: ['YouTube Playlist'],
        releaseWindow: `${pl.contentDetails.itemCount} ${pl.contentDetails.itemCount === 1 ? 'Video' : 'Videos'}`,
        summary:
          pl.snippet.description?.trim() ||
          `All Legacy Gaming reviews, guides, and deep-dive videos for ${cleanTitle}.`,
        accentColor: '#0088CE',
        coverImage: '', // Populated from SteamGridDB only (never a noisy YouTube thumbnail)
        playlistId: pl.id,
        videoCount: pl.contentDetails.itemCount,
        lastCoveredAt: Number.isNaN(plTime) ? 0 : plTime
      };
    });

  const seenGameSlugs = new Set<string>();
  const dedupedGames = baseGames.filter((g) => {
    if (!g.slug || seenGameSlugs.has(g.slug)) return false;
    seenGameSlugs.add(g.slug);
    return true;
  });

  // Enrich Game Hubs with official SteamGridDB art (with smart overrides)
  const enrichedGames = await Promise.all(
    dedupedGames.map(async (game) => {
      const art = await fetchSteamGridDBArtwork(game.title, game.slug);
      return {
        ...game,
        coverImage: art.heroUrl || '',
        iconUrl: art.iconUrl,
        logoUrl: art.logoUrl
      };
    })
  );

  const reviewVideoIds = new Set(
    reviewItems
      .map((i) => i.contentDetails?.videoId || i.snippet?.resourceId?.videoId || '')
      .filter(Boolean)
  );
  const uploadVideoIds = uploadItems
    .map((i) => i.contentDetails?.videoId || i.snippet?.resourceId?.videoId || '')
    .filter(Boolean);

  const allIds = Array.from(new Set([...uploadVideoIds, ...Array.from(reviewVideoIds)]));
  const videoMap = await fetchVideosByIds(allIds);

  // Track the most recent video publish timestamp per Game Hub
  const latestByGameSlug = new Map<string, number>();

  const articles: Article[] = [];
  for (const id of allIds) {
    const video = videoMap.get(id);
    if (!video) continue;

    const seconds = parseIsoDurationSeconds(video.contentDetails?.duration || '');
    const isShort = seconds > 0 && seconds <= 180 && !reviewVideoIds.has(id);
    const hasShortsTag = /#shorts\b/i.test(`${video.snippet.title} ${video.snippet.description}`);

    if (isShort || hasShortsTag) continue;

    const category = classifyVideo(video.snippet.title, reviewVideoIds.has(id));
    const matchedHub = matchGameHub(video.snippet.title, enrichedGames);

    if (matchedHub) {
      const pubMs = new Date(video.snippet.publishedAt).getTime();
      if (!Number.isNaN(pubMs)) {
        const prev = latestByGameSlug.get(matchedHub.slug) || 0;
        if (pubMs > prev) latestByGameSlug.set(matchedHub.slug, pubMs);
      }
    }

    articles.push(toArticle(video, category, matchedHub));
  }

  // Update each Game Hub's lastCoveredAt with its newest video timestamp and sort newest first
  const finalGames = enrichedGames
    .map((g) => ({
      ...g,
      lastCoveredAt: Math.max(g.lastCoveredAt || 0, latestByGameSlug.get(g.slug) || 0)
    }))
    .sort((a, b) => (b.lastCoveredAt || 0) - (a.lastCoveredAt || 0));

  articles.sort((a, b) => {
    const va = videoMap.get(a.youtubeId || '');
    const vb = videoMap.get(b.youtubeId || '');
    const ta = va ? new Date(va.snippet.publishedAt).getTime() : 0;
    const tb = vb ? new Date(vb.snippet.publishedAt).getTime() : 0;
    return tb - ta;
  });

  return { games: finalGames, articles };
}

export async function fetchYouTubePlaylistArticles(hub: GameHub): Promise<Article[]> {
  if (!getApiKey() || !hub.playlistId) return [];

  const items = await fetchPlaylistItems(hub.playlistId, 30);
  const ids = items
    .map((i) => i.contentDetails?.videoId || i.snippet?.resourceId?.videoId || '')
    .filter(Boolean);

  if (ids.length === 0) return [];
  const videoMap = await fetchVideosByIds(ids);

  const articles: Article[] = [];
  for (const id of ids) {
    const video = videoMap.get(id);
    if (!video) continue;
    const category = classifyVideo(video.snippet.title, false);
    articles.push(toArticle(video, category, hub));
  }
  return articles;
}

export async function fetchSingleYouTubeArticle(
  videoId: string,
  hubs: GameHub[]
): Promise<Article | null> {
  if (!getApiKey() || !videoId) return null;
  const videoMap = await fetchVideosByIds([videoId]);
  const video = videoMap.get(videoId);
  if (!video) return null;

  const category = classifyVideo(video.snippet.title, false);
  const matchedHub = matchGameHub(video.snippet.title, hubs);
  return toArticle(video, category, matchedHub);
}
