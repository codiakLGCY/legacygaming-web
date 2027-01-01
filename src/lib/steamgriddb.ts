import { GAME_OVERRIDES } from './gameOverrides';

const SGDB_BASE = 'https://www.steamgriddb.com/api/v2';
const REVALIDATE_SECONDS = 86400; // 24-hour cache

export interface GameArtwork {
  iconUrl?: string;
  logoUrl?: string;
  heroUrl?: string;
}

interface SGDBGame {
  id: number;
  name: string;
}

interface SGDBSearchResponse {
  success: boolean;
  data?: SGDBGame[];
}

interface SGDBSingleGameResponse {
  success: boolean;
  data?: SGDBGame;
}

interface SGDBAssetResponse {
  success: boolean;
  data?: { url?: string; thumb?: string; mime?: string }[];
}

const PENALIZED_WORDS =
  /\b(underground|multiplayer|mod|remixed|demo|playtest|soundtrack|ost|dlc|expansion)\b/i;

function getSgdbKey(): string | null {
  const key = process.env.STEAMGRIDDB_API_KEY?.trim();
  return key || null;
}

async function sgdbFetch<T>(path: string): Promise<T | null> {
  const key = getSgdbKey();
  if (!key) return null;

  try {
    const res = await fetch(`${SGDB_BASE}${path}`, {
      headers: {
        Authorization: `Bearer ${key}`
      },
      next: { revalidate: REVALIDATE_SECONDS }
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

function normalizeTitle(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function pickBestGameMatch(query: string, candidates: SGDBGame[]): SGDBGame | undefined {
  if (!candidates.length) return undefined;
  const normQuery = normalizeTitle(query);
  const queryHasPenalized = PENALIZED_WORDS.test(query);

  let best = candidates[0];
  let bestScore = -999;

  for (const item of candidates) {
    const normName = normalizeTitle(item.name);
    let score = 0;

    if (normName === normQuery) score += 100;
    else if (normName.endsWith(normQuery) || normName.startsWith(normQuery)) score += 60;
    else if (normName.includes(normQuery)) score += 35;

    if (!queryHasPenalized && PENALIZED_WORDS.test(item.name)) {
      score -= 80;
    }

    score -= Math.abs(normName.length - normQuery.length) * 0.4;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  // Reject wildly unrelated fuzzy matches
  if (bestScore < 10) return undefined;
  return best;
}

function pickBestAsset(res: SGDBAssetResponse | null): string | undefined {
  const items = res?.data || [];
  if (items.length === 0) return undefined;
  const preferred = items.find((item) => item.mime !== 'image/vnd.microsoft.icon' && item.url);
  const chosen = preferred || items[0];
  return chosen.url || chosen.thumb;
}

export async function fetchSteamGridDBArtwork(
  gameTitle: string,
  slug?: string,
  steamAppId?: number
): Promise<GameArtwork> {
  const override = slug ? GAME_OVERRIDES[slug] : undefined;
  const resolvedAppId = override?.steamAppId || steamAppId;

  if (override?.heroUrl && override?.logoUrl && override?.iconUrl) {
    return {
      heroUrl: override.heroUrl,
      logoUrl: override.logoUrl,
      iconUrl: override.iconUrl
    };
  }

  if (!getSgdbKey() || !gameTitle.trim()) {
    return {
      heroUrl: override?.heroUrl,
      logoUrl: override?.logoUrl,
      iconUrl: override?.iconUrl
    };
  }

  let matchId: number | undefined;

  // 1. Exact Steam App ID lookup (from overrides or Coverage Hub Steam link)
  if (resolvedAppId) {
    const bySteam = await sgdbFetch<SGDBSingleGameResponse>(`/games/steam/${resolvedAppId}`);
    matchId = bySteam?.data?.id;
  }

  // 2. Fallback to smart autocomplete scoring
  if (!matchId) {
    const searchQuery = (override?.searchName || gameTitle).trim();
    const searchRes = await sgdbFetch<SGDBSearchResponse>(
      `/search/autocomplete/${encodeURIComponent(searchQuery)}`
    );
    const match = pickBestGameMatch(searchQuery, searchRes?.data || []);
    matchId = match?.id;
  }

  if (!matchId) {
    return {
      heroUrl: override?.heroUrl,
      logoUrl: override?.logoUrl,
      iconUrl: override?.iconUrl
    };
  }

  const [iconsRes, logosRes, heroesRes] = await Promise.all([
    override?.iconUrl
      ? Promise.resolve(null)
      : sgdbFetch<SGDBAssetResponse>(`/icons/game/${matchId}?limit=3`),
    override?.logoUrl
      ? Promise.resolve(null)
      : sgdbFetch<SGDBAssetResponse>(`/logos/game/${matchId}?limit=2`),
    override?.heroUrl
      ? Promise.resolve(null)
      : sgdbFetch<SGDBAssetResponse>(`/heroes/game/${matchId}?limit=2`)
  ]);

  return {
    iconUrl: override?.iconUrl || pickBestAsset(iconsRes),
    logoUrl: override?.logoUrl || pickBestAsset(logosRes),
    heroUrl: override?.heroUrl || pickBestAsset(heroesRes)
  };
}
