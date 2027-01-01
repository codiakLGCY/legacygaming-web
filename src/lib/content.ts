import {
  fetchYouTubeSiteData,
  fetchYouTubePlaylistArticles,
  fetchSingleYouTubeArticle
} from './youtube';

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
  playlistId?: string;
  videoCount?: number;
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
    summary:
      'Playground Games reimagines Albion with reactive choice-driven combat, dry British humor, and sprawling open-world exploration.',
    accentColor: '#0088CE',
    coverImage:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    videoCount: 1
  },
  {
    slug: 'aniimo',
    title: 'Aniimo',
    genre: 'Creature-Collector Action RPG',
    platforms: ['PC', 'PS5', 'Switch 2'],
    releaseWindow: 'Live (Season 2)',
    summary:
      'Fast-paced creature bonding and seasonal co-op raids with deep build crafting and evolving world zones.',
    accentColor: '#7DC3E8',
    coverImage:
      'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    videoCount: 1
  }
];

export const ARTICLES: Article[] = [
  {
    slug: 'fable-brutally-honest-review',
    title: 'Fable Review: The Albion Revival We Actually Needed',
    category: 'review',
    gameSlug: 'fable',
    gameTitle: 'Fable',
    excerpt:
      'After 45 hours in Playground Games’ Albion, here is what hits, what stumbles, and whether it earns its legendary name.',
    publishedAt: 'Dec 28, 2026',
    readTime: '7 min read',
    author: 'Codiak',
    youtubeId: 'dQw4w9WgXcQ',
    thumbnail:
      'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    quickReview: {
      verdict:
        'Fable nails the charm, sharp writing, and reactive world that made the originals special—even if its late-game combat loop gets a little repetitive. If you love RPGs that actually remember your choices, this is an easy recommendation.',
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
        body: 'From the first village you step into, Albion feels alive in a way few modern open-world RPGs pull off.'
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

// Live YouTube-backed loaders (gracefully fall back to sample data if YOUTUBE_API_KEY is unset)
export async function getLiveSiteData(): Promise<{
  games: GameHub[];
  articles: Article[];
  isLive: boolean;
}> {
  const live = await fetchYouTubeSiteData();
  if (live && live.articles.length > 0) {
    return {
      games: live.games.length > 0 ? live.games : GAME_HUBS,
      articles: live.articles,
      isLive: true
    };
  }
  return { games: GAME_HUBS, articles: ARTICLES, isLive: false };
}

export async function getLiveArticlesByCategory(category: ContentCategory): Promise<Article[]> {
  const { articles } = await getLiveSiteData();
  return articles.filter((a) => a.category === category);
}

export async function getLiveGameBySlug(slug: string): Promise<GameHub | undefined> {
  const { games } = await getLiveSiteData();
  return games.find((g) => g.slug === slug);
}

export async function getLiveArticlesByGame(hub: GameHub): Promise<Article[]> {
  if (hub.playlistId) {
    const playlistArticles = await fetchYouTubePlaylistArticles(hub);
    if (playlistArticles.length > 0) return playlistArticles;
  }
  const { articles } = await getLiveSiteData();
  return articles.filter((a) => a.gameSlug === hub.slug);
}

export async function getLiveArticleBySlug(slug: string): Promise<Article | undefined> {
  const { games, articles } = await getLiveSiteData();
  const found = articles.find((a) => a.slug === slug);
  if (found) return found;

  // Support clicking any video from a Game Hub playlist even if it's older than the latest 50 uploads
  const videoIdMatch = slug.match(/--([a-zA-Z0-9_-]{11})$/);
  if (videoIdMatch) {
    const fetched = await fetchSingleYouTubeArticle(videoIdMatch[1], games);
    if (fetched) return fetched;
  }
  return undefined;
}
