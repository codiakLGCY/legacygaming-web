import Link from 'next/link';
import { ArrowRight, Gamepad2, Sparkles, Flame, Play } from 'lucide-react';
import { getLiveSiteData } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';

export default async function HomePage() {
  const { games, articles } = await getLiveSiteData();
  const [featured, ...rest] = articles;
  const latestStack = rest.slice(0, 4);

  // Deduplicate: start Latest Coverage grid after the Hero + Latest Drops
  const seenHeroSlugs = new Set([
    ...(featured ? [featured.slug] : []),
    ...latestStack.map((a) => a.slug)
  ]);
  const remaining = articles.filter((a) => !seenHeroSlugs.has(a.slug));
  const latestGrid = (remaining.length >= 6 ? remaining : rest).slice(0, 9);

  const gridSlugs = new Set([...seenHeroSlugs, ...latestGrid.map((a) => a.slug)]);
  const freshGuides = articles.filter((a) => a.category === 'guide' && !gridSlugs.has(a.slug));
  const guides = (freshGuides.length >= 2
    ? freshGuides
    : articles.filter((a) => a.category === 'guide')
  ).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Active Game Hubs Strip (Official Icons, No Scrollbar) */}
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

        <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1">
          {games.slice(0, 12).map((game) => (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="group flex shrink-0 items-center gap-2.5 rounded-xl border border-lg-border bg-lg-surface px-3 py-2 transition hover:border-lg-bright hover:bg-lg-card"
            >
              {game.iconUrl ? (
                <img
                  src={game.iconUrl}
                  alt=""
                  className="h-7 w-7 shrink-0 rounded-md object-contain"
                />
              ) : (
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-lg-ocean/80 font-display text-xs font-black uppercase text-lg-sky">
                  {game.title.slice(0, 2)}
                </div>
              )}
              <div className="pr-1">
                <p className="font-display text-sm font-bold uppercase leading-none tracking-wide text-lg-white transition group-hover:text-lg-sky">
                  {game.title}
                </p>
                <p className="mt-0.5 text-[11px] text-lg-muted">{game.releaseWindow}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Clean Split Editorial Hero (Zero Text-on-Thumbnail Clash) */}
      {featured && (
        <section className="grid gap-6 lg:grid-cols-12">
          <Link
            href={`/articles/${featured.slug}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-lg-blue/40 bg-lg-surface transition hover:border-lg-bright lg:col-span-8"
          >
            <div className="relative aspect-video w-full overflow-hidden bg-lg-black">
              <img
                src={featured.thumbnail}
                alt={featured.title}
                className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              />
              {featured.youtubeId && !featured.isProducedShort && (
                <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-md border border-white/15 bg-lg-black/85 px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-lg-white backdrop-blur">
                  <Play className="h-3.5 w-3.5 fill-lg-sky text-lg-sky" />
                  {featured.readTime}
                </span>
              )}
            </div>

            <div className="relative flex flex-1 flex-col justify-between p-5 sm:p-6">
              <div className="absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r from-lg-blue via-lg-sky to-transparent" />
              <div>
                <div className="mb-2.5 flex flex-wrap items-center gap-2">
                  <span className="rounded bg-lg-blue px-2.5 py-0.5 font-display text-xs font-black uppercase tracking-widest text-lg-white">
                    Latest Spotlight
                  </span>
                  {featured.gameTitle && (
                    <span className="rounded border border-lg-border bg-lg-charcoal px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                      {featured.gameTitle}
                    </span>
                  )}
                  <span className="ml-auto text-xs text-lg-muted">{featured.publishedAt}</span>
                </div>
                <h1 className="font-display text-2xl font-black uppercase leading-[1.08] tracking-wide text-lg-white transition group-hover:text-lg-sky sm:text-4xl">
                  {featured.title}
                </h1>
                <p className="mt-2.5 line-clamp-2 text-sm text-lg-silver/85 sm:text-base">
                  {featured.excerpt}
                </p>
              </div>

              {featured.quickReview && (
                <div className="mt-4 inline-flex w-fit items-center gap-2 rounded-lg border border-lg-sky/40 bg-lg-navy/85 px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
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
