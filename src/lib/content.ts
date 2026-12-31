export type ContentCategory = 'review' | 'guide' | 'news';

export interface GameHub {
  slug: string;
  title: string;
  genre: string;
  platforms: string[];
  releaseWindow: string;
  summary: string;
  accentColor: string;
  coverImage: string;
}

export interface QuickReview {
  verdict: string;
  playIf: string[];
  skipIf: string[];
}

export interface Article {
  slug: string;
  title: string;
  category: ContentCategory;
  gameSlug?: string;
  gameTitle?: string;
  eventTag?: string;
  excerpt: string;
  publishedAt: string;
  readTime: string;
  author: string;
  youtubeId?: string;
  isProducedShort?: boolean;
  thumbnail: string;
  quickReview?: QuickReview;
  sections: {
    heading: string;
    body: string;
  }[];
}

export const GAME_HUBS: GameHub[] = [
  {
    slug: 'fable',
    title: 'Fable',
    genre: 'Open-World Action RPG',
    platforms: ['PC', 'PS5', 'Xbox Series X|S'],
    releaseWindow: 'Feb 2027',
    summary: 'Playground Games reimagines Albion with reactive choice-driven combat, dry British humor, and sprawling open-world exploration.',
    accentColor: '#1188C9',
    coverImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80'
  },
  {
    slug: 'aniimo',
    title: 'Aniimo',
    genre: 'Creature-Collector Action RPG',
    platforms: ['PC', 'PS5', 'Switch 2'],
    releaseWindow: 'Live (Season 2)',
    summary: 'Fast-paced creature bonding and seasonal co-op raids with deep build crafting and evolving world zones.',
    accentColor: '#7DC3E8',
    coverImage: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80'
  },
  {
    slug: 'dawn-of-war-4',
    title: 'Warhammer 40,000: Dawn of War IV',
    genre: 'Real-Time Strategy',
    platforms: ['PC'],
    releaseWindow: '2027',
    summary: 'Brutal squad-based tactical warfare returns to the 41st millennium with full army painting and large-scale skirmishes.',
    accentColor: '#E11D48',
    coverImage: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=1200&q=80'
  },
  {
    slug: 'state-of-decay-3',
    title: 'State of Decay 3',
    genre: 'Open-World Zombie Survival',
    platforms: ['PC', 'Xbox Series X|S'],
    releaseWindow: 'Mar 2027',
    summary: 'Co-op community building and permadeath survival elevated with dynamic weather and smarter undead threats.',
    accentColor: '#10B981',
    coverImage: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1200&q=80'
  }
];

export const ARTICLES: Article[] = [
  {
    slug: 'fable-brutally-honest-review',
    title: 'Fable Review: The Albion Revival We Actually Needed',
    category: 'review',
    gameSlug: 'fable',
    gameTitle: 'Fable',
    excerpt: 'After 45 hours in Playground Games’ Albion, here is what hits, what stumbles, and whether it earns its legendary name.',
    publishedAt: 'Dec 28, 2026',
    readTime: '7 min read',
    author: 'Codiak',
    youtubeId: 'dQw4w9WgXcQ',
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    quickReview: {
      verdict: 'Fable nails the charm, sharp writing, and reactive world that made the originals special—even if its late-game combat loop gets a little repetitive. If you love RPGs that actually remember your choices, this is an easy recommendation.',
      playIf: [
        'You want an open-world RPG with genuine humor and meaningful player choices',
        'You enjoy fluid melee-plus-magic combat that rewards experimentation'
      ],
      skipIf: [
        'You are looking for punishing Soulslike difficulty or hardcore min-maxing',
        'You prefer tightly linear 15-hour story campaigns'
      ]
    },
    sections: [
      {
        heading: 'A World That Actually Reacts to You',
        body: 'From the first village you step into, Albion feels alive in a way few modern open-world RPGs pull off. Townsfolk remember how you resolved side quests hours earlier, and your reputation tangibly shifts prices, dialogue, and even which factions will back you.'
      },
      {
        heading: 'Combat: Smooth, Stylish, Slightly Safe',
        body: 'Swapping between swordplay, ranged flourishes, and spellcasting feels effortless. The only real drawback shows up around hour 30, when enemy variety starts to plateau before the final act ramps back up.'
      }
    ]
  },
  {
    slug: 'aniimo-season-2-wish-i-knew-sooner',
    title: 'Aniimo Season 2: 12 Things I Wish I Knew Sooner',
    category: 'guide',
    gameSlug: 'aniimo',
    gameTitle: 'Aniimo',
    excerpt: 'Don’t waste your Season 2 upgrade materials early—these progression shortcuts, hidden vendors, and synergy tips will save you hours.',
    publishedAt: 'Dec 24, 2026',
    readTime: '6 min read',
    author: 'Codiak',
    youtubeId: 'dQw4w9WgXcQ',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    sections: [
      {
        heading: 'Save Your Resonance Shards Until Tier 4',
        body: 'The biggest trap in Season 2 is dumping Resonance Shards into starter companions during the opening zone. Wait until you unlock the Tier 4 Nexus vendor, where the same shards unlock permanent cross-squad passives.'
      },
      {
        heading: 'Fast-Travel Beacons Double as Co-op Checkpoints',
        body: 'Activating every ridge beacon before starting the Part 1 boss chain lets your squad respawn right outside the arena without burning a single repair kit.'
      }
    ]
  },
  {
    slug: 'the-game-awards-2026-biggest-reveals',
    title: 'The Game Awards 2026: The Biggest Reveals You Need on Your Radar',
    category: 'news',
    eventTag: 'The Game Awards',
    excerpt: 'From surprise 2027 RPG dates to jaw-dropping world premieres, here is our curated breakdown of every reveal worth caring about.',
    publishedAt: 'Dec 18, 2026',
    readTime: '5 min read',
    author: 'Team Legacy',
    youtubeId: 'dQw4w9WgXcQ',
    thumbnail: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?auto=format&fit=crop&w=1200&q=80',
    sections: [
      {
        heading: '2027 Is Stacked for Action RPG Fans',
        body: 'Between firm Q1 release dates and surprise gameplay deep dives, 2027 is shaping up to be one of the densest years for RPGs and co-op survival games in recent memory.'
      }
    ]
  },
  {
    slug: 'steam-winter-sale-2026-20-must-play-games',
    title: '2026 Steam Winter Sale: 20 Must-Play Games Worth Grabbing Now',
    category: 'news',
    eventTag: 'Steam Sales',
    excerpt: 'We combed through hundreds of discounts to pull the 20 best deals—from deep-cut indie gems to all-time low AAA hits.',
    publishedAt: 'Dec 21, 2026',
    readTime: '8 min read',
    author: 'Livid',
    youtubeId: 'dQw4w9WgXcQ',
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?auto=format&fit=crop&w=1200&q=80',
    sections: [
      {
        heading: 'Best All-Time Low Deals Under $20',
        body: 'If you only pick up three games this sale, prioritize complete editions that bundle every major expansion for less than the original launch price.'
      }
    ]
  },
  {
    slug: 'dawn-of-war-4-early-skirmish-tips',
    title: 'Dawn of War IV: 5 Opening Build Orders That Win Early Map Control',
    category: 'guide',
    gameSlug: 'dawn-of-war-4',
    gameTitle: 'Warhammer 40,000: Dawn of War IV',
    excerpt: 'A quick-hit breakdown of the fastest requisition openers for skirmish and multiplayer matches.',
    publishedAt: 'Dec 15, 2026',
    readTime: '3 min read',
    author: 'Livid',
    isProducedShort: true,
    thumbnail: 'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?auto=format&fit=crop&w=1200&q=80',
    sections: [
      {
        heading: 'Double-Scout Cap Into Heavy Cover',
        body: 'Skipping an early turret in favor of a second scout squad lets you lock down two central strategic points before the 90-second mark.'
      }
    ]
  }
];

export function getArticlesByCategory(category: ContentCategory): Article[] {
  return ARTICLES.filter((a) => a.category === category);
}

export function getArticlesByGame(gameSlug: string): Article[] {
  return ARTICLES.filter((a) => a.gameSlug === gameSlug);
}

export function getGameBySlug(slug: string): GameHub | undefined {
  return GAME_HUBS.find((g) => g.slug === slug);
}

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}
