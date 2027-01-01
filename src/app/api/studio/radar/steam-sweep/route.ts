import { NextResponse } from 'next/server';
import { ensureSchema, getPool } from '@/lib/db';
import { isStudioAuthenticated } from '@/lib/studioAuth';
import { resolveRadarArtwork } from '@/lib/steamgriddb';
import { slugify } from '@/lib/youtube';

export const dynamic = 'force-dynamic';

interface SteamSearchItem {
  name?: string;
  logo?: string;
}

interface SteamAppDetails {
  type?: string;
  name?: string;
  short_description?: string;
  header_image?: string;
  genres?: { description?: string }[];
  categories?: { description?: string }[];
  release_date?: { coming_soon?: boolean; date?: string };
}

// Filter out viral meme/joke games, dating sims, NSFW, and idle/clicker filler
const BLOCKED_KEYWORDS =
  /\b(hentai|waifu|nsfw|eroge|dating sim|sex|porn|nude|femboy|furry|meme|clicker|idle|wallpaper|soundtrack|ost|playtest|demo|netanyahu|trump|biden|putin)\b/i;

const CORE_GENRES = new Set([
  'action',
  'adventure',
  'rpg',
  'strategy',
  'simulation',
  'racing',
  'sports',
  'massively multiplayer'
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

function passesQualityFilter(data: SteamAppDetails, title: string): boolean {
  const hay = `${title} ${data.short_description || ''}`;
  if (BLOCKED_KEYWORDS.test(hay)) return false;

  const genres = (data.genres || [])
    .map((g) => String(g.description || '').trim().toLowerCase())
    .filter(Boolean);

  // Skip games that are ONLY "Casual" (or "Casual" + "Indie") with no core genre
  const hasCoreGenre = genres.some((g) => CORE_GENRES.has(g));
  if (!hasCoreGenre) return false;

  return true;
}

function parseSteamDate(raw?: string): { releaseDate: string; releaseMonth: string } {
  const clean = String(raw || '').trim();
  if (!clean || /to be announced|coming soon|tba/i.test(clean)) {
    return { releaseDate: 'TBA 2027', releaseMonth: 'TBA 2027' };
  }

  const parsed = new Date(clean);
  if (!Number.isNaN(parsed.getTime()) && /\d{4}/.test(clean) && /\d{1,2}/.test(clean)) {
    const yyyy = parsed.getFullYear();
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const dd = String(parsed.getDate()).padStart(2, '0');
    const monthLabel = parsed.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric'
    });
    return { releaseDate: `${yyyy}-${mm}-${dd}`, releaseMonth: monthLabel };
  }

  const qMatch = clean.match(/\b(Q[1-4])\s*(\d{4})\b/i);
  if (qMatch) {
    const label = `${qMatch[1].toUpperCase()} ${qMatch[2]}`;
    return { releaseDate: label, releaseMonth: label };
  }

  return { releaseDate: clean, releaseMonth: 'TBA 2027' };
}

async function fetchPopularUpcomingCandidates(): Promise<{ id: number; name: string }[]> {
  const results: { id: number; name: string }[] = [];
  const seen = new Set<number>();

  try {
    const res = await fetch(
      'https://store.steampowered.com/search/results/?query&filter=popularcomingsoon&category1=998&json=1',
      { cache: 'no-store' }
    );
    if (res.ok) {
      const json = (await res.json()) as { items?: SteamSearchItem[] };
      for (const item of json.items || []) {
        const name = String(item.name || '').trim();
        const match = String(item.logo || '').match(/\/apps\/(\d+)\//i);
        const id = match ? Number(match[1]) : 0;
        if (!id || !name || seen.has(id)) continue;
        seen.add(id);
        results.push({ id, name });
      }
    }
  } catch {
    // Fall through to secondary endpoint
  }

  if (results.length > 0) return results;

  const fallbackRes = await fetch(
    'https://store.steampowered.com/api/featuredcategories?cc=us&l=english',
    { cache: 'no-store' }
  );
  if (!fallbackRes.ok) return [];
  const fallbackJson = (await fallbackRes.json()) as {
    coming_soon?: { items?: { id: number; name: string }[] };
  };
  for (const item of fallbackJson.coming_soon?.items || []) {
    if (!item.id || !item.name || seen.has(item.id)) continue;
    seen.add(item.id);
    results.push({ id: item.id, name: item.name });
  }
  return results;
}

export async function POST(request: Request) {
  const authed = (await isStudioAuthenticated()) || isAuthorizedAutomation(request);
  if (!authed) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const ready = await ensureSchema();
    const pool = getPool();
    if (!ready || !pool) {
      return NextResponse.json({ ok: false, error: 'Database unavailable' }, { status: 500 });
    }

    const rawItems = await fetchPopularUpcomingCandidates();
    if (rawItems.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Steam returned no upcoming candidates right now.' },
        { status: 502 }
      );
    }

    const existingRes = await pool.query('SELECT slug, steam_app_id FROM radar_games');
    const existingSlugs = new Set<string>();
    const existingAppIds = new Set<number>();
    for (const r of existingRes.rows) {
      existingSlugs.add(String(r.slug));
      if (typeof r.steam_app_id === 'number') existingAppIds.add(r.steam_app_id);
    }

    const candidates: { id: number; name: string }[] = [];
    for (const item of rawItems) {
      const slug = slugify(item.name);
      if (!slug || existingSlugs.has(slug) || existingAppIds.has(item.id)) continue;
      candidates.push(item);
      if (candidates.length >= 15) break;
    }

    let added = 0;
    let skipped = 0;

    for (const item of candidates) {
      try {
        const detailsRes = await fetch(
          `https://store.steampowered.com/api/appdetails?appids=${item.id}&l=english`,
          { cache: 'no-store' }
        );
        if (!detailsRes.ok) {
          skipped++;
          continue;
        }
        const detailsJson = (await detailsRes.json()) as Record<
          string,
          { success?: boolean; data?: SteamAppDetails }
        >;
        const data = detailsJson[String(item.id)]?.data;
        if (!data || data.type !== 'game' || data.release_date?.coming_soon === false) {
          skipped++;
          continue;
        }

        const title = (data.name || item.name).trim();
        const slug = slugify(title);
        if (!slug || existingSlugs.has(slug) || !passesQualityFilter(data, title)) {
          skipped++;
          continue;
        }

        const genres = (data.genres || [])
          .map((g) => String(g.description || '').trim())
          .filter(Boolean);
        const categories = (data.categories || [])
          .map((c) => String(c.description || '').trim())
          .filter(Boolean);

        const isIndie = genres.some((g) => /^indie$/i.test(g));
        const displayGenres = genres.filter((g) => !/^indie$/i.test(g)).slice(0, 3).join(' / ');
        const hasCoop = categories.some((c) => /co-op/i.test(c));
        const hasMulti = categories.some((c) => /multi-player|pvp/i.test(c));
        const multiplayer = hasCoop
          ? 'Single-Player / Co-op'
          : hasMulti
            ? 'Multiplayer'
            : 'Single-Player';

        const { releaseDate, releaseMonth } = parseSteamDate(data.release_date?.date);
        const art = await resolveRadarArtwork({ title, steamAppId: item.id });
        const heroUrl = art.heroUrl || data.header_image || null;

        await pool.query(
          `
          INSERT INTO radar_games (
            slug, title, release_date, release_month, platforms, genre, multiplayer,
            synopsis, store_url, steam_app_id, hero_url, logo_url, icon_url,
            tier, coverage_status, status, vote_count
          )
          VALUES (
            $1, $2, $3, $4, $5, $6, $7,
            $8, $9, $10, $11, $12, $13,
            $14, 'open', 'staged', 0
          )
          ON CONFLICT (slug) DO NOTHING
          `,
          [
            slug,
            title,
            releaseDate,
            releaseMonth,
            ['PC'],
            displayGenres || 'Steam Popular Upcoming',
            multiplayer,
            String(data.short_description || '').trim().slice(0, 400),
            `https://store.steampowered.com/app/${item.id}/`,
            item.id,
            heroUrl,
            art.logoUrl || null,
            art.iconUrl || null,
            isIndie ? 'indie' : 'major'
          ]
        );

        existingSlugs.add(slug);
        added++;
      } catch {
        skipped++;
      }
    }

    return NextResponse.json({
      ok: true,
      added,
      skipped,
      scanned: rawItems.length
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Steam sweep failed';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
