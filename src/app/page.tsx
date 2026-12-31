import Link from 'next/link';
import { ArrowRight, Gamepad2, Sparkles, Flame } from 'lucide-react';
import { ARTICLES, GAME_HUBS } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';

export default function HomePage() {
  const [featured, ...rest] = ARTICLES;
  const latestStack = rest.slice(0, 3);
  const guides = ARTICLES.filter((a) => a.category === 'guide');

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Trending Game Hubs Strip */}
      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-lg-sky">
            <Gamepad2 className="h-4 w-4" />
            Active Game Hubs
          </div>
          <Link
            href="/games"
            className="flex items-center gap-1 text-xs font-semibold text-lg-muted transition hover:text-lg-sky"
          >
            All Games <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2">
          {GAME_HUBS.map((game) => (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="group flex shrink-0 items-center gap-3 rounded-xl border border-lg-border bg-lg-surface p-2 pr-4 transition hover:border-lg-blue"
            >
              <img
                src={game.coverImage}
                alt={game.title}
                className="h-10 w-10 rounded-lg object-cover"
              />
              <div>
                <p className="text-sm font-bold text-white transition group-hover:text-lg-sky">
                  {game.title}
                </p>
                <p className="text-[11px] text-lg-muted">{game.genre}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Split Editorial Hero */}
      <section className="grid gap-6 lg:grid-cols-12">
        <Link
          href={`/articles/${featured.slug}`}
          className="group relative flex min-h-[380px] flex-col justify-end overflow-hidden rounded-2xl border border-lg-border bg-lg-surface lg:col-span-8"
        >
          <img
            src={featured.thumbnail}
            alt={featured.title}
            className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-lg-bg via-lg-bg/70 to-transparent" />

          <div className="relative p-6 sm:p-8">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-lg-blue px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
                Latest Spotlight
              </span>
              {featured.gameTitle && (
                <span className="rounded-md border border-white/15 bg-lg-bg/80 px-2.5 py-1 text-xs font-semibold text-lg-sky">
                  {featured.gameTitle}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-extrabold leading-tight text-white transition group-hover:text-lg-sky sm:text-4xl">
              {featured.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm text-slate-300 sm:text-base">
              {featured.excerpt}
            </p>
            {featured.quickReview && (
              <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-lg-blue/40 bg-lg-blue/15 px-3 py-1.5 text-xs font-semibold text-lg-sky">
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
            <h2 className="text-sm font-bold uppercase tracking-wider text-white">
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
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-lg-sky">
                  <span>{item.category}</span>
                  <span className="text-lg-muted">·</span>
                  <span className="font-normal text-lg-muted">{item.publishedAt}</span>
                </div>
                <h3 className="mt-1 text-sm font-bold leading-snug text-white transition group-hover:text-lg-sky">
                  {item.title}
                </h3>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Coverage Grid */}
      <section className="mt-14">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-white">Latest Coverage</h2>
            <p className="mt-1 text-sm text-lg-muted">
              Reviews, deep-dive guides, and major gaming events.
            </p>
          </div>
          <div className="hidden gap-4 text-sm font-semibold sm:flex">
            <Link href="/reviews" className="text-lg-muted hover:text-lg-sky">
              Reviews
            </Link>
            <Link href="/guides" className="text-lg-muted hover:text-lg-sky">
              Guides
            </Link>
            <Link href="/news" className="text-lg-muted hover:text-lg-sky">
              News & Events
            </Link>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {ARTICLES.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      </section>

      {/* Signature Series Band */}
      <section className="mt-16 rounded-2xl border border-lg-blue/30 bg-gradient-to-br from-lg-surface via-lg-surface to-lg-blue/15 p-6 sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-lg-sky">
              Signature Series
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-white">
              Wish I Knew Sooner &amp; Deep-Dive Guides
            </h2>
          </div>
          <Link
            href="/guides"
            className="inline-flex items-center gap-2 rounded-lg bg-lg-blue px-4 py-2 text-sm font-bold text-white transition hover:bg-lg-blue/90"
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
    </div>
  );
}
