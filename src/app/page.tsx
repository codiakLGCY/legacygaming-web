import Link from 'next/link';
import { ArrowRight, Gamepad2, Sparkles, BookOpen, Newspaper } from 'lucide-react';
import { getLiveSiteData } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';
import { GameHubStrip } from '@/components/GameHubStrip';
import { SpotlightHero } from '@/components/SpotlightHero';

export default async function HomePage() {
  const { games, articles } = await getLiveSiteData();

  const spotlightItems = articles.slice(0, 5);
  const latestReviews = articles.filter((a) => a.category === 'review').slice(0, 3);
  const latestGuides = articles.filter((a) => a.category === 'guide').slice(0, 6);
  const latestNews = articles.filter((a) => a.category === 'news').slice(0, 3);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Active Game Hubs Strip */}
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.22em] text-lg-sky">
            <Gamepad2 className="h-4 w-4" />
            Active Game Hubs
          </div>
          <Link
            href="/games"
            className="flex items-center gap-1 font-display text-xs font-bold uppercase tracking-wider text-lg-muted transition hover:text-lg-sky"
          >
            All {games.length} Games <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <GameHubStrip games={games.slice(0, 16)} />
      </section>

      {/* Auto-Rotating Spotlight Hero + Highlighted Latest Drops */}
      <SpotlightHero items={spotlightItems} />

      {/* Latest Reviews (Signature Series Elevated) */}
      {latestReviews.length > 0 && (
        <section className="mt-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-lg-border pb-4">
            <div>
              <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.22em] text-lg-sky">
                <Sparkles className="h-3.5 w-3.5" />
                Brutally Honest Reviews
              </div>
              <h2 className="mt-1 font-display text-3xl font-black uppercase tracking-wide text-lg-white">
                Latest Reviews
              </h2>
            </div>
            <Link
              href="/reviews"
              className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky transition hover:border-lg-bright hover:text-lg-white"
            >
              All Reviews <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestReviews.map((review) => (
              <ArticleCard key={review.slug} article={review} />
            ))}
          </div>
        </section>
      )}

      {/* Latest Guides & Wish I Knew Sooner */}
      {latestGuides.length > 0 && (
        <section className="mt-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-lg-border pb-4">
            <div>
              <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.22em] text-lg-sky">
                <BookOpen className="h-3.5 w-3.5" />
                Wish I Knew Sooner &amp; Deep-Dive Builds
              </div>
              <h2 className="mt-1 font-display text-3xl font-black uppercase tracking-wide text-lg-white">
                Latest Guides &amp; Tips
              </h2>
            </div>
            <Link
              href="/guides"
              className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky transition hover:border-lg-bright hover:text-lg-white"
            >
              All Guides <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestGuides.map((guide) => (
              <ArticleCard key={guide.slug} article={guide} />
            ))}
          </div>
        </section>
      )}

      {/* Latest News & Events */}
      {latestNews.length > 0 && (
        <section className="mt-14">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-lg-border pb-4">
            <div>
              <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.22em] text-lg-sky">
                <Newspaper className="h-3.5 w-3.5" />
                Showcases, Sales &amp; Roundups
              </div>
              <h2 className="mt-1 font-display text-3xl font-black uppercase tracking-wide text-lg-white">
                News &amp; Events
              </h2>
            </div>
            <Link
              href="/news"
              className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky transition hover:border-lg-bright hover:text-lg-white"
            >
              All News &amp; Events <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {latestNews.map((item) => (
              <ArticleCard key={item.slug} article={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
