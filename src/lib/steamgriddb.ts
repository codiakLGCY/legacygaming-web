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
  release_date?: number | null;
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

// Unix timestamps (seconds) for release-year scoring
const TS_2025_START = 1735689600; // 2025-01-01
const TS_2024_START = 1704067200; // 2024-01-01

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

async function urlExists(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      next: { revalidate: REVALIDATE_SECONDS }
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function fetchSteamStoreHeader(appId: number): Promise<string | undefined> {
  try {
    const res = await fetch(
      `https://store.steampowered.com/api/appdetails?appids=${appId}&l=english`,
      { next: { revalidate: REVALIDATE_SECONDS } }
    );
    if (!res.ok) return undefined;
    const json = (await res.json()) as Record<
      string,
      { success?: boolean; data?: { header_image?: string; capsule_image?: string } }
    >;
    const entry = json[String(appId)];
    if (!entry?.success || !entry.data) return undefined;
    return entry.data.header_image || entry.data.capsule_image || undefined;
  } catch {
    return undefined;
  }
}

function normalizeTitle(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function pickBestGameMatch(
  query: string,
  candidates: SGDBGame[],
  preferUpcoming = false
): SGDBGame | undefined {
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

    if (preferUpcoming) {
      const rd = item.release_date;
      if (!rd || rd >= TS_2025_START) {
        score += 40; // Unreleased or 2025+ match
      } else if (rd < TS_2024_START) {
        score -= 55; // Penalize older originals/classics when looking up upcoming games
      }
    }

    score -= Math.abs(normName.length - normQuery.length) * 0.4;

    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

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

/**
 * Automated 3-Tier Artwork Resolver for Release Radar (zero hardcoded overrides):
 * 1. Exact Steam App ID -> Valve official CDN + SteamGridDB exact Steam ID lookup + Steam Store API header
 * 2. Release-year-aware SteamGridDB search for console exclusives / non-Steam titles
 * 3. Custom hero URL from Coverage Hub sheet if explicitly provided
 */
export async function resolveRadarArtwork(input: {
  title: string;
  steamAppId?: number;
  customHeroUrl?: string;
}): Promise<GameArtwork> {
  const title = input.title.trim();
  const appId =
    typeof input.steamAppId === 'number' && Number.isFinite(input.steamAppId)
      ? input.steamAppId
      : undefined;

  if (input.customHeroUrl?.trim()) {
    return {
      heroUrl: input.customHeroUrl.trim()
    };
  }

  // TIER 1: Exact Steam App ID (zero fuzzy guessing)
  if (appId) {
    const steamHeroCandidate = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/library_hero.jpg`;
    const steamLogoCandidate = `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${appId}/logo.png`;

    const [sgdbBySteam, hasSteamHero, hasSteamLogo] = await Promise.all([
      sgdbFetch<SGDBSingleGameResponse>(`/games/steam/${appId}`),
      urlExists(steamHeroCandidate),
      urlExists(steamLogoCandidate)
    ]);

    let sgdbHero: string | undefined;
    let sgdbLogo: string | undefined;
    let sgdbIcon: string | undefined;

    if (sgdbBySteam?.data?.id) {
      const matchId = sgdbBySteam.data.id;
      const [heroesRes, logosRes, iconsRes] = await Promise.all([
        hasSteamHero
          ? Promise.resolve(null)
          : sgdbFetch<SGDBAssetResponse>(`/heroes/game/${matchId}?limit=2`),
        hasSteamLogo
          ? Promise.resolve(null)
          : sgdbFetch<SGDBAssetResponse>(`/logos/game/${matchId}?limit=2`),
        sgdbFetch<SGDBAssetResponse>(`/icons/game/${matchId}?limit=3`)
      ]);
      sgdbHero = pickBestAsset(heroesRes);
      sgdbLogo = pickBestAsset(logosRes);
      sgdbIcon = pickBestAsset(iconsRes);
    }

    const cleanHero = hasSteamHero ? steamHeroCandidate : sgdbHero;
    const cleanLogo = hasSteamLogo ? steamLogoCandidate : sgdbLogo;

    if (cleanHero) {
      return {
        heroUrl: cleanHero,
        logoUrl: cleanLogo,
        iconUrl: sgdbIcon
      };
    }

    // Fallback to Valve's official Store API header_image (works for hashed 2025-2027 URLs)
    // Intentionally omit logoUrl because header_image already contains the game's title
    const storeHeader = await fetchSteamStoreHeader(appId);
    if (storeHeader) {
      return {
        heroUrl: storeHeader,
        logoUrl: undefined,
        iconUrl: sgdbIcon
      };
    }
  }

  // TIER 2: Release-year-aware SteamGridDB search for non-Steam / console exclusives
  if (!getSgdbKey() || !title) {
    return {};
  }

  const searchRes = await sgdbFetch<SGDBSearchResponse>(
    `/search/autocomplete/${encodeURIComponent(title)}`
  );
  const match = pickBestGameMatch(title, searchRes?.data || [], true);
  if (!match?.id) return {};

  const [iconsRes, logosRes, heroesRes] = await Promise.all([
    sgdbFetch<SGDBAssetResponse>(`/icons/game/${match.id}?limit=3`),
    sgdbFetch<SGDBAssetResponse>(`/logos/game/${match.id}?limit=2`),
    sgdbFetch<SGDBAssetResponse>(`/heroes/game/${match.id}?limit=2`)
  ]);

  return {
    iconUrl: pickBestAsset(iconsRes),
    logoUrl: pickBestAsset(logosRes),
    heroUrl: pickBestAsset(heroesRes)
  };
}

/**
 * Legacy helper used by YouTube Game Hubs.
 */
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

  if (resolvedAppId) {
    const bySteam = await sgdbFetch<SGDBSingleGameResponse>(`/games/steam/${resolvedAppId}`);
    matchId = bySteam?.data?.id;
  }

  if (!matchId) {
    const searchQuery = (override?.searchName || gameTitle).trim();
    const searchRes = await sgdbFetch<SGDBSearchResponse>(
      `/search/autocomplete/${encodeURIComponent(searchQuery)}`
    );
    const match = pickBestGameMatch(searchQuery, searchRes?.data || [], false);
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
