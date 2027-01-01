const SGDB_BASE = 'https://www.steamgriddb.com/api/v2';
const REVALIDATE_SECONDS = 86400; // 24-hour cache

export interface GameArtwork {
  iconUrl?: string;
  logoUrl?: string;
  heroUrl?: string;
}

interface SGDBSearchResponse {
  success: boolean;
  data?: { id: number; name: string }[];
}

interface SGDBAssetResponse {
  success: boolean;
  data?: { url?: string; thumb?: string; mime?: string }[];
}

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

function pickBestAsset(res: SGDBAssetResponse | null): string | undefined {
  const items = res?.data || [];
  if (items.length === 0) return undefined;
  // Prefer PNG/WEBP over ICO for browser reliability
  const preferred = items.find((item) => item.mime !== 'image/vnd.microsoft.icon' && item.url);
  const chosen = preferred || items[0];
  return chosen.url || chosen.thumb;
}

export async function fetchSteamGridDBArtwork(gameTitle: string): Promise<GameArtwork> {
  if (!getSgdbKey() || !gameTitle.trim()) return {};

  const searchRes = await sgdbFetch<SGDBSearchResponse>(
    `/search/autocomplete/${encodeURIComponent(gameTitle.trim())}`
  );
  const match = searchRes?.data?.[0];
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
