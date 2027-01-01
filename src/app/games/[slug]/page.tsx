import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getLiveGameBySlug, getLiveArticlesByGame } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';

export default async function GameHubPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = await getLiveGameBySlug(slug);
  if (!game) notFound();

  const articles = await getLiveArticlesByGame(game);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/games"
        className="mb-6 inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-muted transition hover:text-lg-sky"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to All Game Hubs
      </Link>

      {/* Official Game Hub Banner (with branded Legacy Gaming fallback when hero art is missing) */}
      <section className="relative overflow-hidden rounded-2xl border border-lg-blue/40 bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black">
        {game.coverImage ? (
          <img
            src={game.coverImage}
            alt={game.title}
            className="absolute inset-0 h-full w-full object-cover opacity-45"
          />
        ) : (
          <>
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #7DC3E8 1px, transparent 1px), linear-gradient(to bottom, #7DC3E8 1px, transparent 1px)',
                backgroundSize: '36px 36px'
              }}
            />
            <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-lg-blue/20 blur-3xl" />
            <img
              src="/logo.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 top-1/2 h-64 w-64 -translate-y-1/2 select-none opacity-[0.08]"
            />
          </>
        )}

        <div className="absolute inset-0 bg-gradient-to-r from-lg-black via-lg-black/80 to-lg-black/30" />
        <div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-lg-blue via-lg-sky to-transparent" />

        <div className="relative p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-lg-blue px-2.5 py-0.5 font-display text-xs font-black uppercase tracking-widest text-lg-white">
              Game Hub
            </span>
            <span className="rounded border border-white/15 bg-lg-black/80 px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
              {game.releaseWindow}
            </span>
          </div>

          {game.logoUrl ? (
            <div className="mt-4">
              <img
                src={game.logoUrl}
                alt={game.title}
                className="max-h-20 max-w-xs object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] sm:max-h-24 sm:max-w-sm"
              />
              <h1 className="sr-only">{game.title}</h1>
            </div>
          ) : (
            <h1 className="mt-3 font-display text-4xl font-black uppercase tracking-wide text-lg-white sm:text-5xl">
              {game.title}
            </h1>
          )}

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-lg-silver/90 sm:text-base">
            {game.summary}
          </p>
        </div>
      </section>

      {/* Coverage Feed */}
      <section className="mt-10">
        <h2 className="mb-6 font-display text-2xl font-black uppercase tracking-wide text-lg-white">
          All {game.title} Coverage ({articles.length})
        </h2>

        {articles.length === 0 ? (
          <div className="rounded-xl border border-lg-border bg-lg-surface p-10 text-center text-sm text-lg-muted">
            Coverage for {game.title} is on the way. Check back soon!
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
