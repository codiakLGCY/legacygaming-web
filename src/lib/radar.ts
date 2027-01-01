import { ensureSchema, getPool } from './db';
import { fetchSteamGridDBArtwork } from './steamgriddb';
import { slugify } from './youtube';

export type RadarTier = 'major' | 'indie';
export type RadarCoverageStatus = 'covering' | 'open';
export type RadarPublishStatus = 'published' | 'staged' | 'dismissed';

export interface RadarGame {
  slug: string;
  title: string;
  releaseDate: string;
  releaseMonth: string;
  platforms: string[];
  genre: string;
  multiplayer: string;
  synopsis: string;
  trailerYoutubeId?: string;
  storeUrl?: string;
  steamAppId?: number;
  heroUrl?: string;
  logoUrl?: string;
  iconUrl?: string;
  tier: RadarTier;
  coverageStatus: RadarCoverageStatus;
  status: RadarPublishStatus;
  voteCount: number;
  hasVoted?: boolean;
  linkedHubSlug?: string;
}

interface RadarSeedItem {
  title: string;
  releaseDate: string;
  releaseMonth: string;
  platforms: string[];
  genre: string;
  multiplayer: string;
  synopsis: string;
  trailerYoutubeId?: string;
  storeUrl?: string;
  steamAppId?: number;
  tier: RadarTier;
  coverageStatus: RadarCoverageStatus;
  voteCount: number;
}

const CATALOG_VERSION = '2027-v2';

const globalForRadar = globalThis as unknown as {
  radarSyncedVersion?: string;
  radarSyncPromise?: Promise<void>;
};

const CURATED_RADAR_SLATE: RadarSeedItem[] = [
  // JAN 2027
  {
    title: 'Ananta',
    releaseDate: '2027-01-14',
    releaseMonth: 'Jan 2027',
    platforms: ['PC', 'PS5', 'Mobile'],
    genre: 'Urban Open-World Action RPG',
    multiplayer: 'F2P / Online',
    synopsis:
      'An urban open-world action RPG featuring high-speed traversal, anime-styled combat, and paranormal investigation across a dense metropolis.',
    storeUrl: 'https://www.anantagame.com/',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 34
  },

  // FEB 2027
  {
    title: 'Metro 2039',
    releaseDate: '2027-02-04',
    releaseMonth: 'Feb 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Survival Horror FPS',
    multiplayer: 'Single-Player',
    synopsis:
      'The next landmark FPS from 4A Games—journey into the dark heart of the post-apocalyptic wasteland with tense survival mechanics.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 41
  },
  {
    title: 'Tomb Raider: Legacy of Atlantis',
    releaseDate: '2027-02-12',
    releaseMonth: 'Feb 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: 'Action-Adventure',
    multiplayer: 'Single-Player',
    synopsis:
      'A stunning reimagining of Lara Croft’s debut adventure—uncover the lost secrets of Atlantis with modern puzzles, traversal, and combat.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 29
  },
  {
    title: 'Fable',
    releaseDate: '2027-02-23',
    releaseMonth: 'Feb 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Open-World Action RPG',
    multiplayer: 'Single-Player',
    synopsis:
      'Become the Hero you want to be in Playground Games’ immersive open-world action-RPG where every choice shapes your journey and reputation.',
    storeUrl: 'https://store.steampowered.com/app/2769570/',
    steamAppId: 2769570,
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 68
  },

  // MAR 2027
  {
    title: 'God Save Birmingham',
    releaseDate: '2027-03-01',
    releaseMonth: 'Mar 2027',
    platforms: ['PC'],
    genre: 'Medieval Zombie Survival Sim',
    multiplayer: 'Single-Player / Co-op',
    synopsis:
      'Judgment Day hits medieval Birmingham as a plague of flesh-hungry ghouls overtakes the city in this grounded survival sim.',
    storeUrl: 'https://store.steampowered.com/app/3073940/',
    steamAppId: 3073940,
    tier: 'indie',
    coverageStatus: 'open',
    voteCount: 24
  },
  {
    title: 'No Rest for the Wicked',
    releaseDate: '2027-03-01',
    releaseMonth: 'Mar 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Action RPG / Soulslike',
    multiplayer: 'Single-Player / 4-Player Co-op & PvP',
    synopsis:
      'From Moon Studios, the creators of Ori—a visceral, handcrafted 1.0 Action RPG with precision combat, loot, and co-op.',
    storeUrl: 'https://store.steampowered.com/app/1371980/',
    steamAppId: 1371980,
    tier: 'indie',
    coverageStatus: 'open',
    voteCount: 45
  },
  {
    title: 'State of Decay 3',
    releaseDate: '2027-03-02',
    releaseMonth: 'Mar 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Open-World Zombie Survival',
    multiplayer: 'Co-op / Solo',
    synopsis:
      'Build up your settlements with friends, manage a community of survivors, and fight back against evolving threats across a harsh open world.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 54
  },
  {
    title: 'Wo Long 2: Wings of Ember',
    releaseDate: '2027-03-04',
    releaseMonth: 'Mar 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: 'Dark Fantasy Action RPG',
    multiplayer: 'Single-Player / Online Co-op & PvP',
    synopsis:
      'A dark fantasy Three Kingdoms action RPG from Team NINJA built around acrobatic martial arts, parries, and demonic bosses.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 33
  },
  {
    title: 'Gundam Rogue Orbit',
    releaseDate: '2027-03-05',
    releaseMonth: 'Mar 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'High-Mobility Mech Action RPG',
    multiplayer: 'Single-Player / Online Co-op (up to 3 players)',
    synopsis:
      'High-mobility mech combat and deep mobile suit customization in a new orbital war campaign playable solo or in 3-player co-op.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 27
  },
  {
    title: 'HUNGER',
    releaseDate: '2027-03-25',
    releaseMonth: 'Mar 2027',
    platforms: ['PC'],
    genre: 'Extraction Horror RPG',
    multiplayer: 'Solo & Squad PvPvE',
    synopsis:
      'A Napoleonic-era horror extraction shooter-slasher blending flintlock gunplay, brutal melee combat, and RPG progression.',
    storeUrl: 'https://store.steampowered.com/app/1752080/',
    steamAppId: 1752080,
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 46
  },

  // APR 2027
  {
    title: 'Spyro: A Realm Beyond',
    releaseDate: '2027-04-02',
    releaseMonth: 'Apr 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: '3D Platformer',
    multiplayer: 'Single-Player',
    synopsis:
      'Soar to new heights as Spyro and explore Emestria, an enchanting new realm filled with ancient mysteries and classic platforming.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 31
  },
  {
    title: 'Exodus',
    releaseDate: '2027-04-07',
    releaseMonth: 'Apr 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Sci-Fi Action RPG',
    multiplayer: 'Single-Player',
    synopsis:
      'A cinematic single-player sci-fi action RPG from Archetype Entertainment built around time dilation where every mission reshapes decades back home.',
    storeUrl: 'https://store.steampowered.com/app/3230960/',
    steamAppId: 3230960,
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 59
  },
  {
    title: 'Persona 4 Revival',
    releaseDate: '2027-04-16',
    releaseMonth: 'Apr 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: 'Turn-Based JRPG',
    multiplayer: 'Single-Player',
    synopsis:
      'A full ground-up remake of the beloved murder-mystery JRPG set in rural Inaba, rebuilt with modern visuals and combat refinements.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 52
  },
  {
    title: 'Megaman: Dual Override',
    releaseDate: '2027-04-22',
    releaseMonth: 'Apr 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: '2D Action Platformer',
    multiplayer: 'Single-Player',
    synopsis:
      'Mega Man and Proto Man bring their distinct combat styles to restore peace to the city in a high-speed 2D action platformer.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 28
  },
  {
    title: 'Lords of the Fallen II',
    releaseDate: '2027-04-29',
    releaseMonth: 'Apr 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: 'Soulslike Action RPG',
    multiplayer: 'Single-Player / Co-op',
    synopsis:
      'A brutal dark fantasy soulslike action RPG set in a fractured world with seamless co-op and expanded dual-realm combat.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 47
  },

  // MAY 2027
  {
    title: 'God of War: Laufey',
    releaseDate: '2027-05-20',
    releaseMonth: 'May 2027',
    platforms: ['PS5'],
    genre: 'Action-Adventure',
    multiplayer: 'Single-Player',
    synopsis:
      'Santa Monica Studio’s next chapter in the God of War saga—an action-adventure exploring Laufey’s story across the Nine Realms.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 72
  },

  // JUN 2027
  {
    title: 'Squadron 42',
    releaseDate: '2027-06-30',
    releaseMonth: 'Jun 2027',
    platforms: ['PC'],
    genre: 'Sci-Fi Space Combat / Narrative',
    multiplayer: 'Single-Player',
    synopsis:
      'Enlist in the UEE Navy in a cinematic single-player space adventure combining dogfighting, on-foot combat, and branching story.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 51
  },

  // Q1 2027
  {
    title: 'Game of Thrones: War for Westeros',
    releaseDate: 'Q1 2027',
    releaseMonth: 'Q1 2027',
    platforms: ['PC'],
    genre: 'Real-Time Strategy',
    multiplayer: 'Solo / Multiplayer',
    synopsis:
      'Classic real-time strategy set in the world of Westeros—command great houses solo or battle rivals for the Iron Throne.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 26
  },
  {
    title: 'Out of Words',
    releaseDate: 'Q1 2027',
    releaseMonth: 'Q1 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: 'Co-op Narrative Platformer',
    multiplayer: '2-Player Co-op',
    synopsis:
      'A handcrafted 2-player cooperative platform adventure from Kong Orange and WiredFly built around communication and timing.',
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 22
  },

  // Q2 2027
  {
    title: 'The Expanse: Osiris Reborn',
    releaseDate: 'Spring / Q2 2027',
    releaseMonth: 'Q2 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Sci-Fi Action RPG',
    multiplayer: 'Single-Player',
    synopsis:
      'A third-person Action RPG set in The Expanse universe—step into the boots of a mercenary caught in an interplanetary conspiracy.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 44
  },
  {
    title: 'Turok: Origins',
    releaseDate: 'Spring 2027',
    releaseMonth: 'Q2 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: 'Action-Adventure / Third-Person Shooter',
    multiplayer: 'Single-Player / Crossplay Co-op',
    synopsis:
      'Play as legendary Turok warriors battling ferocious dinosaurs and an alien threat solo or in crossplay co-op.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 25
  },

  // Q3 2027
  {
    title: 'Beautiful Light',
    releaseDate: 'Q3 2027',
    releaseMonth: 'Q3 2027',
    platforms: ['PC'],
    genre: 'Tactical PvPvE Extraction Horror FPS',
    multiplayer: 'Multiplayer (PvPvE Extraction)',
    synopsis:
      'A tactical first-person extraction horror shooter where six squads of operators compete to secure artifacts amid anomalies.',
    tier: 'indie',
    coverageStatus: 'open',
    voteCount: 31
  },
  {
    title: 'PVKK: Planetenverteidigungskanonenkommandant',
    releaseDate: 'Q3 2027',
    releaseMonth: 'Q3 2027',
    platforms: ['PC'],
    genre: 'Tactile Bunker Defense Sim',
    multiplayer: 'Single-Player',
    synopsis:
      'Operate your planetary defense cannon using tactile analog switches and dials to fend off an interplanetary invasion from your cozy bunker.',
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 39
  },

  // Q4 2027
  {
    title: 'Kingdom Hearts IV',
    releaseDate: 'Late / Q4 2027',
    releaseMonth: 'Q4 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2'],
    genre: 'Action RPG',
    multiplayer: 'Single-Player',
    synopsis:
      'Sora awakens in the realistic city of Quadratum as Donald and Goofy search the underworld for a way to bring him home.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 64
  },

  // TBA 2027
  {
    title: 'Total War: WARHAMMER 40,000',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Grand Strategy / Real-Time Tactics',
    multiplayer: 'Single-Player / Multiplayer',
    synopsis:
      'The brutal fusion of galactic campaign strategy and massive real-time grimdark warfare across the 41st Millennium.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 74
  },
  {
    title: 'Light No Fire',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5'],
    genre: 'Fantasy Survival Sandbox',
    multiplayer: 'Multiplayer Shared World',
    synopsis:
      'Hello Games’ Earth-sized fantasy planet featuring dragons, deep oceans, real-scale mountains, and collaborative kingdom building.',
    storeUrl: 'https://store.steampowered.com/app/2719590/',
    steamAppId: 2719590,
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 63
  },
  {
    title: 'Intergalactic: The Heretic Prophet',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PS5'],
    genre: 'Sci-Fi Action-Adventure',
    multiplayer: 'Single-Player',
    synopsis:
      'Naughty Dog’s retro-futuristic bounty hunter adventure stranded on a mysterious planet cut off from the universe.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 48
  },
  {
    title: 'Clockwork Revolution',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'Xbox Series X|S'],
    genre: 'Steampunk Time-Bending RPG',
    multiplayer: 'Single-Player',
    synopsis:
      'Change the past and rewrite the future in inXile’s reactive first-person steampunk RPG set in the Victorian metropolis of Avalon.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 53
  },
  {
    title: 'Judas',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Narrative Sci-Fi FPS',
    multiplayer: 'Single-Player',
    synopsis:
      'A disintegrating starship and a desperate escape plan—make or break alliances with the ship’s leaders to survive.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 38
  },
  {
    title: 'Armored Core: Prisoner’s Vigil',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Mech Action',
    multiplayer: 'Single-Player / Multiplayer',
    synopsis:
      'The largest entry in the Armored Core franchise—assemble and customize high-speed mechs for brutal planetary campaigns.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 49
  },
  {
    title: 'Kena: Scars of Kosmora',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5'],
    genre: 'Action-Adventure',
    multiplayer: 'Single-Player',
    synopsis:
      'Kena journeys to the island of Kosmora to cure her affliction while confronting a mysterious new corruption.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 35
  },
  {
    title: 'The Cube',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Shared-World RPG Shooter / MMORPG',
    multiplayer: 'Solo / Online Co-op / PvP (Cross-Platform)',
    synopsis:
      'A shared-world RPG shooter set in the Atomic Heart universe—explore a vast, rotating anomalous Cube with friends.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 42
  },
  {
    title: 'Tides of Annihilation',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Action-Adventure / Hack-and-Slash',
    multiplayer: 'Single-Player',
    synopsis:
      'An Arthurian hack-and-slash action-adventure set in a shattered London invaded by otherworldly forces.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 40
  },
  {
    title: 'Marvel’s Iron Man',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Action-Adventure',
    multiplayer: 'Single-Player',
    synopsis:
      'Step into the armor, harness Tony Stark’s arsenal, and take flight in an original single-player Iron Man adventure.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 46
  },
  {
    title: 'Marvel 1943: Rise of Hydra',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Narrative Action-Adventure',
    multiplayer: 'Single-Player',
    synopsis:
      'A WWII-era narrative adventure teaming up Captain America and Black Panther across occupied Paris and Wakanda.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 37
  },
  {
    title: 'No Law',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Cyberpunk First-Person RPG',
    multiplayer: 'Single-Player',
    synopsis:
      'Welcome to Port Desire, a lawless cyberpunk city where ex-mercenary Grey Harker carves his own path.',
    tier: 'major',
    coverageStatus: 'covering',
    voteCount: 29
  },
  {
    title: 'Pokemon Winds & Pokemon Waves',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['Switch 2'],
    genre: 'Creature-Collector RPG',
    multiplayer: 'Solo / Online Co-op & PvP',
    synopsis:
      'The next generation of mainline Pokémon built natively for Nintendo Switch 2.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 58
  },
  {
    title: 'Temtem: Pioneers',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC'],
    genre: 'Action / Adventure / RPG',
    multiplayer: 'Single-Player / Online Co-op',
    synopsis:
      'Tame monsters, battle in real time, gather resources, and build your home in a new co-op Temtem adventure.',
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 28
  },
  {
    title: 'NAKWON: LAST PARADISE',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC'],
    genre: 'Zombie Extraction Survival',
    multiplayer: 'Multiplayer PvPvE',
    synopsis:
      'A tense urban zombie extraction survival game set in South Korea where noise attracts both the infected and rival scavengers.',
    tier: 'indie',
    coverageStatus: 'open',
    voteCount: 32
  },
  {
    title: 'Nodus Fall',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC'],
    genre: 'Dark Fantasy Co-op Action RPG',
    multiplayer: 'Online Co-op (4-player squads)',
    synopsis:
      'A dark fantasy 4-player co-op action RPG focused on squad synergy, challenging bosses, and loot progression.',
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 21
  },
  {
    title: 'Ontos',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    genre: 'Sci-Fi Horror / Thriller',
    multiplayer: 'Single-Player',
    synopsis:
      'A sci-fi mystery set inside the repurposed moon hotel Samsara—uncover cryptic experiments and unsettling encounters.',
    tier: 'indie',
    coverageStatus: 'covering',
    voteCount: 23
  },
  {
    title: 'Vindictus: Defying Fate',
    releaseDate: 'TBA 2027',
    releaseMonth: 'TBA 2027',
    platforms: ['PC', 'PS5'],
    genre: 'Action RPG',
    multiplayer: 'Single-Player / Co-op',
    synopsis:
      'A dark medieval fantasy action RPG inspired by Celtic mythology with weighty, high-impact melee combat.',
    tier: 'major',
    coverageStatus: 'open',
    voteCount: 30
  }
];

function mapRow(row: Record<string, unknown>): RadarGame {
  return {
    slug: String(row.slug || ''),
    title: String(row.title || ''),
    releaseDate: String(row.release_date || 'TBA 2027'),
    releaseMonth: String(row.release_month || 'TBA 2027'),
    platforms: Array.isArray(row.platforms) ? (row.platforms as string[]) : [],
    genre: String(row.genre || ''),
    multiplayer: String(row.multiplayer || ''),
    synopsis: String(row.synopsis || ''),
    trailerYoutubeId: row.trailer_youtube_id ? String(row.trailer_youtube_id) : undefined,
    storeUrl: row.store_url ? String(row.store_url) : undefined,
    steamAppId: typeof row.steam_app_id === 'number' ? row.steam_app_id : undefined,
    heroUrl: row.hero_url ? String(row.hero_url) : undefined,
    logoUrl: row.logo_url ? String(row.logo_url) : undefined,
    iconUrl: row.icon_url ? String(row.icon_url) : undefined,
    tier: row.tier === 'indie' ? 'indie' : 'major',
    coverageStatus: row.coverage_status === 'covering' ? 'covering' : 'open',
    status:
      row.status === 'published' || row.status === 'dismissed' ? row.status : 'staged',
    voteCount: Number(row.vote_count || 0),
    hasVoted: Boolean(row.has_voted)
  };
}

export async function syncRadarCatalog(): Promise<void> {
  if (globalForRadar.radarSyncedVersion === CATALOG_VERSION) return;
  if (globalForRadar.radarSyncPromise) {
    await globalForRadar.radarSyncPromise;
    return;
  }

  globalForRadar.radarSyncPromise = (async () => {
    const ready = await ensureSchema();
    const pool = getPool();
    if (!ready || !pool) return;

    // 1. Remove games that shouldn't be on the radar
    await pool.query(`DELETE FROM radar_games WHERE slug = 'subnautica-2'`);

    // 2. Check which slugs already exist (and which ones need art refreshed)
    const existingRes = await pool.query(
      'SELECT slug, hero_url, logo_url, icon_url FROM radar_games'
    );
    const existingMap = new Map<
      string,
      { heroUrl?: string; logoUrl?: string; iconUrl?: string }
    >();
    for (const r of existingRes.rows) {
      existingMap.set(String(r.slug), {
        heroUrl: r.hero_url ? String(r.hero_url) : undefined,
        logoUrl: r.logo_url ? String(r.logo_url) : undefined,
        iconUrl: r.icon_url ? String(r.icon_url) : undefined
      });
    }

    const forceArtRefresh = new Set(['fable', 'exodus', 'god-save-birmingham', 'no-rest-for-the-wicked']);

    // 3. Upsert all curated slate games (preserving existing vote counts)
    const prepared = await Promise.all(
      CURATED_RADAR_SLATE.map(async (item) => {
        const slug = slugify(item.title);
        const existing = existingMap.get(slug);
        const needsArt = !existing || !existing.heroUrl || forceArtRefresh.has(slug);

        let art = {
          heroUrl: existing?.heroUrl,
          logoUrl: existing?.logoUrl,
          iconUrl: existing?.iconUrl
        };

        if (needsArt) {
          const fetched = await fetchSteamGridDBArtwork(item.title, slug);
          const steamFallbackHero = item.steamAppId
            ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${item.steamAppId}/header.jpg`
            : undefined;
          art = {
            heroUrl: fetched.heroUrl || steamFallbackHero,
            logoUrl: fetched.logoUrl,
            iconUrl: fetched.iconUrl
          };
        }

        return { ...item, slug, art };
      })
    );

    for (const g of prepared) {
      await pool.query(
        `
        INSERT INTO radar_games (
          slug, title, release_date, release_month, platforms, genre, multiplayer,
          synopsis, trailer_youtube_id, store_url, steam_app_id,
          hero_url, logo_url, icon_url, tier, coverage_status, status, vote_count
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11,
          $12, $13, $14, $15, $16, 'published', $17
        )
        ON CONFLICT (slug) DO UPDATE SET
          title = EXCLUDED.title,
          release_date = EXCLUDED.release_date,
          release_month = EXCLUDED.release_month,
          platforms = EXCLUDED.platforms,
          genre = EXCLUDED.genre,
          multiplayer = EXCLUDED.multiplayer,
          synopsis = EXCLUDED.synopsis,
          store_url = COALESCE(EXCLUDED.store_url, radar_games.store_url),
          steam_app_id = COALESCE(EXCLUDED.steam_app_id, radar_games.steam_app_id),
          hero_url = COALESCE(EXCLUDED.hero_url, radar_games.hero_url),
          logo_url = EXCLUDED.logo_url,
          icon_url = COALESCE(EXCLUDED.icon_url, radar_games.icon_url),
          tier = EXCLUDED.tier,
          coverage_status = EXCLUDED.coverage_status,
          updated_at = NOW()
        `,
        [
          g.slug,
          g.title,
          g.releaseDate,
          g.releaseMonth,
          g.platforms,
          g.genre,
          g.multiplayer,
          g.synopsis,
          g.trailerYoutubeId || null,
          g.storeUrl || null,
          g.steamAppId || null,
          g.art.heroUrl || null,
          g.art.logoUrl || null,
          g.art.iconUrl || null,
          g.tier,
          g.coverageStatus,
          g.voteCount
        ]
      );
    }

    globalForRadar.radarSyncedVersion = CATALOG_VERSION;
  })().finally(() => {
    globalForRadar.radarSyncPromise = undefined;
  });

  await globalForRadar.radarSyncPromise;
}

export async function getPublishedRadarGames(voterHash?: string): Promise<RadarGame[]> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) return [];

  await syncRadarCatalog();

  const res = voterHash
    ? await pool.query(
        `
        SELECT g.*,
               EXISTS (
                 SELECT 1 FROM radar_votes v
                 WHERE v.game_slug = g.slug AND v.voter_hash = $1
               ) AS has_voted
        FROM radar_games g
        WHERE g.status = 'published'
        ORDER BY
          CASE WHEN g.release_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN 0 ELSE 1 END,
          g.release_date ASC,
          g.vote_count DESC
        `,
        [voterHash]
      )
    : await pool.query(
        `
        SELECT g.*, FALSE AS has_voted
        FROM radar_games g
        WHERE g.status = 'published'
        ORDER BY
          CASE WHEN g.release_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' THEN 0 ELSE 1 END,
          g.release_date ASC,
          g.vote_count DESC
        `
      );

  return res.rows.map(mapRow);
}

export async function toggleRadarVote(
  slug: string,
  voterHash: string
): Promise<{ voteCount: number; hasVoted: boolean } | null> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) return null;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const exists = await client.query(
      'SELECT slug FROM radar_games WHERE slug = $1 AND status = $2',
      [slug, 'published']
    );
    if (exists.rowCount === 0) {
      await client.query('ROLLBACK');
      return null;
    }

    const existingVote = await client.query(
      'SELECT id FROM radar_votes WHERE game_slug = $1 AND voter_hash = $2',
      [slug, voterHash]
    );

    let hasVoted = false;
    if ((existingVote.rowCount || 0) > 0) {
      await client.query(
        'DELETE FROM radar_votes WHERE game_slug = $1 AND voter_hash = $2',
        [slug, voterHash]
      );
      await client.query(
        'UPDATE radar_games SET vote_count = GREATEST(0, vote_count - 1), updated_at = NOW() WHERE slug = $1',
        [slug]
      );
      hasVoted = false;
    } else {
      await client.query(
        'INSERT INTO radar_votes (game_slug, voter_hash) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [slug, voterHash]
      );
      await client.query(
        'UPDATE radar_games SET vote_count = vote_count + 1, updated_at = NOW() WHERE slug = $1',
        [slug]
      );
      hasVoted = true;
    }

    const updated = await client.query(
      'SELECT vote_count FROM radar_games WHERE slug = $1',
      [slug]
    );
    await client.query('COMMIT');

    return {
      voteCount: Number(updated.rows[0]?.vote_count || 0),
      hasVoted
    };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function nominateRadarGame(input: {
  title: string;
  platforms?: string[];
  storeUrl?: string;
  note?: string;
}): Promise<{ slug: string; alreadyExists: boolean }> {
  const ready = await ensureSchema();
  const pool = getPool();
  if (!ready || !pool) throw new Error('Database not available');

  const cleanTitle = input.title.trim().slice(0, 120);
  const slug = slugify(cleanTitle);
  if (!slug) throw new Error('Please enter a valid game title.');

  const existing = await pool.query('SELECT slug, status FROM radar_games WHERE slug = $1', [slug]);
  if ((existing.rowCount || 0) > 0) {
    await pool.query(
      'UPDATE radar_games SET vote_count = vote_count + 1, updated_at = NOW() WHERE slug = $1',
      [slug]
    );
    return { slug, alreadyExists: true };
  }

  const art = await fetchSteamGridDBArtwork(cleanTitle, slug);
  const platforms =
    input.platforms && input.platforms.length > 0 ? input.platforms : ['PC'];

  await pool.query(
    `
    INSERT INTO radar_games (
      slug, title, release_date, release_month, platforms, genre, multiplayer,
      synopsis, store_url, hero_url, logo_url, icon_url,
      tier, coverage_status, status, vote_count
    )
    VALUES (
      $1, $2, 'TBA 2027', 'TBA 2027', $3, 'Reader Nomination', '',
      $4, $5, $6, $7, $8,
      'indie', 'open', 'staged', 1
    )
    `,
    [
      slug,
      cleanTitle,
      platforms,
      (input.note || '').trim().slice(0, 400),
      (input.storeUrl || '').trim().slice(0, 300) || null,
      art.heroUrl || null,
      art.logoUrl || null,
      art.iconUrl || null
    ]
  );

  return { slug, alreadyExists: false };
}
