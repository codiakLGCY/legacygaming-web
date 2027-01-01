import Link from 'next/link';
import { ArrowRight, Gamepad2, Sparkles, Flame } from 'lucide-react';
import { getLiveSiteData } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';

export default async function HomePage() {
  const { games, articles } = await getLiveSiteData();
  const [featured, ...rest] = articles;
  const latestStack = rest.slice(0, 4);
  const latestGrid = articles.slice(0, 9);
  const guides = articles.filter((a) => a.category === 'guide').slice(0, 4);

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

        <div className="flex gap-3 overflow-x-auto pb-2">
          {games.slice(0, 10).map((game) => (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="group flex shrink-0 items-center gap-3 rounded-xl border border-lg-border bg-lg-surface p-2 pr-4 transition hover:border-lg-bright"
            >
              <img
                src={game.coverImage}
                alt={game.title}
                className="h-10 w-10 rounded-lg object-cover"
              />
              <div>
                <p className="font-display text-base font-bold uppercase leading-none tracking-wide text-lg-white transition group-hover:text-lg-sky">
                  {game.title}
                </p>
                <p className="mt-0.5 text-[11px] text-lg-muted">{game.releaseWindow}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Split Editorial Hero */}
      {featured && (
        <section className="grid gap-6 lg:grid-cols-12">
          <Link
            href={`/articles/${featured.slug}`}
            className="group relative flex min-h-[400px] flex-col justify-end overflow-hidden rounded-2xl border border-lg-blue/40 bg-lg-black lg:col-span-8"
          >
            <img
              src={featured.thumbnail}
              alt={featured.title}
              className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-lg-black via-lg-black/75 to-transparent" />
            <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-lg-blue via-lg-sky to-transparent" />

            <div className="relative p-6 sm:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="rounded bg-lg-blue px-2.5 py-0.5 font-display text-xs font-black uppercase tracking-widest text-lg-white">
                  Latest Spotlight
                </span>
                {featured.gameTitle && (
                  <span className="rounded border border-white/15 bg-lg-black/80 px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                    {featured.gameTitle}
                  </span>
                )}
              </div>
              <h1 className="font-display text-3xl font-black uppercase leading-[1.05] tracking-wide text-lg-white transition group-hover:text-lg-sky sm:text-5xl">
                {featured.title}
              </h1>
              <p className="mt-3 max-w-2xl text-sm text-lg-silver/90 sm:text-base">
                {featured.excerpt}
              </p>
              {featured.quickReview && (
                <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-lg-sky/40 bg-lg-navy/85 px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                  <Sparkles className="h-3.5 w-3.5" />
                  Includes Quick Review Verdict
                </div>
              )}
            </div>
          </Link>

          {/* Latest Drops Stack */}
          <div className="flex flex-col rounded-2xl border border-lg-border bg-lg-surface p-5 lg:col-span-4">
            <div className="mb-4 flex items-center gap-2 border-b border-lg-border pb-3">
              <Flame className="h-4 w-4 text-lg-sky" />
              <h2 className="font-display text-lg font-black uppercase tracking-wider text-lg-white">
                Latest Drops
              </h2>
            </div>

            <div className="flex flex-1 flex-col divide-y divide-lg-border">
              {latestStack.map((item) => (
                <Link
                  key={item.slug}
                  href={`/articles/${item.slug}`}
                  className="group py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                    <span>{item.category}</span>
                    <span className="text-lg-muted">·</span>
                    <span className="font-sans text-[11px] font-normal text-lg-muted">
                      {item.publishedAt}
                    </span>
                  </div>
                  <h3 className="mt-1 font-display text-lg font-bold uppercase leading-snug tracking-wide text-lg-white transition group-hover:text-lg-sky">
                    {item.title}
                  </h3>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Latest Coverage Grid */}
      <section className="mt-14">
        <div className="mb-6 flex items-end justify-between border-b border-lg-border pb-4">
          <div>
            <h2 className="font-display text-3xl font-black uppercase tracking-wide text-lg-white">
              Latest Coverage
            </h2>
            <p className="mt-0.5 text-sm text-lg-muted">
              Reviews, deep-dive guides, and major gaming events.
            </p>
          </div>
          <div className="hidden gap-4 font-display text-sm font-bold uppercase tracking-wider sm:flex">
            <Link href="/reviews" className="text-lg-muted transition hover:text-lg-sky">
              Reviews
            </Link>
            <Link href="/guides" className="text-lg-muted transition hover:text-lg-sky">
              Guides
            </Link>
            <Link href="/news" className="text-lg-muted transition hover:text-lg-sky">
              News &amp; Events
            </Link>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {latestGrid.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      </section>

      {/* Signature Series Band */}
      {guides.length > 0 && (
        <section className="mt-16 rounded-2xl border border-lg-blue/40 bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="font-display text-xs font-bold uppercase tracking-[0.22em] text-lg-sky">
                Signature Series
              </span>
              <h2 className="mt-1 font-display text-3xl font-black uppercase tracking-wide text-lg-white">
                Wish I Knew Sooner &amp; Deep-Dive Guides
              </h2>
            </div>
            <Link
              href="/guides"
              className="inline-flex items-center gap-2 rounded-lg bg-lg-blue px-4 py-2 font-display text-sm font-bold uppercase tracking-wider text-lg-white transition hover:bg-lg-bright"
            >
              Browse All Guides <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {guides.map((guide) => (
              <ArticleCard key={guide.slug} article={guide} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
