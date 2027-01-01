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

interface SGDBAssetResponse {
  success: boolean;
  data?: { url?: string; thumb?: string; mime?: string }[];
}

const PENALIZED_WORDS = /\b(underground|multiplayer|mod|remixed|demo|playtest|soundtrack|ost|dlc|expansion)\b/i;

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

    // Prefer shorter, cleaner official titles over bloated spin-off names
    score -= Math.abs(normName.length - normQuery.length) * 0.4;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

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
  slug?: string
): Promise<GameArtwork> {
  const override = slug ? GAME_OVERRIDES[slug] : undefined;

  // If all three assets are manually pinned, skip API calls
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

  const searchQuery = (override?.searchName || gameTitle).trim();
  const searchRes = await sgdbFetch<SGDBSearchResponse>(
    `/search/autocomplete/${encodeURIComponent(searchQuery)}`
  );
  const match = pickBestGameMatch(searchQuery, searchRes?.data || []);

  if (!match?.id) {
    return {
      heroUrl: override?.heroUrl,
      logoUrl: override?.logoUrl,
      iconUrl: override?.iconUrl
    };
  }

  const [iconsRes, logosRes, heroesRes] = await Promise.all([
    override?.iconUrl ? Promise.resolve(null) : sgdbFetch<SGDBAssetResponse>(`/icons/game/${match.id}?limit=3`),
    override?.logoUrl ? Promise.resolve(null) : sgdbFetch<SGDBAssetResponse>(`/logos/game/${match.id}?limit=2`),
    override?.heroUrl ? Promise.resolve(null) : sgdbFetch<SGDBAssetResponse>(`/heroes/game/${match.id}?limit=2`)
  ]);

  return {
    iconUrl: override?.iconUrl || pickBestAsset(iconsRes),
    logoUrl: override?.logoUrl || pickBestAsset(logosRes),
    heroUrl: override?.heroUrl || pickBestAsset(heroesRes)
  };
}
