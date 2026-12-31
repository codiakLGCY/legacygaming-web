import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getGameBySlug, getArticlesByGame } from '@/lib/content';
import { ArticleCard } from '@/components/ArticleCard';

export default async function GameHubPage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const game = getGameBySlug(slug);
  if (!game) notFound();

  const articles = getArticlesByGame(game.slug);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        href="/games"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-lg-muted transition hover:text-lg-sky"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to All Game Hubs
      </Link>

      {/* Game Hub Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-lg-border bg-lg-surface">
        <img
          src={game.coverImage}
          alt={game.title}
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-lg-bg via-lg-bg/85 to-lg-bg/40" />

        <div className="relative p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-lg-blue px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
              Game Hub
            </span>
            <span className="rounded-md border border-lg-border bg-lg-bg/80 px-2.5 py-1 text-xs font-semibold text-lg-sky">
              {game.releaseWindow}
            </span>
          </div>

          <h1 className="mt-3 text-3xl font-extrabold text-white sm:text-5xl">{game.title}</h1>
          <p className="mt-1 text-sm font-semibold text-lg-sky">{game.genre}</p>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {game.summary}
          </p>

          <div className="mt-5 flex flex-wrap gap-2">
            {game.platforms.map((platform) => (
              <span
                key={platform}
                className="rounded-md border border-lg-border bg-lg-bg/80 px-2.5 py-1 text-xs font-semibold text-slate-200"
              >
                {platform}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Coverage Feed */}
      <section className="mt-10">
        <h2 className="mb-6 text-xl font-extrabold text-white">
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
