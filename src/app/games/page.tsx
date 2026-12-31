import Link from 'next/link';
import { Gamepad2, ArrowRight } from 'lucide-react';
import { GAME_HUBS, getArticlesByGame } from '@/lib/content';

export const metadata = {
  title: 'Game Hubs'
};

export default function GamesDirectoryPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-lg-border pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-lg-sky">
          <Gamepad2 className="h-4 w-4" />
          Find Your Game
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">Game Hubs</h1>
        <p className="mt-2 max-w-2xl text-sm text-lg-muted">
          Every review, guide, and quick-hit breakdown we publish automatically rolls up into its
          game hub so you can find everything in one place.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {GAME_HUBS.map((game) => {
          const count = getArticlesByGame(game.slug).length;
          return (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-lg-border bg-lg-surface transition hover:-translate-y-0.5 hover:border-lg-blue"
            >
              <div className="relative h-44 w-full overflow-hidden bg-lg-card">
                <img
                  src={game.coverImage}
                  alt={game.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-lg-surface via-transparent to-transparent" />
                <span className="absolute right-3 top-3 rounded-md bg-lg-bg/85 px-2.5 py-1 text-xs font-semibold text-lg-sky backdrop-blur">
                  {game.releaseWindow}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-lg-sky">
                  {game.genre}
                </p>
                <h2 className="mt-1 text-xl font-extrabold text-white transition group-hover:text-lg-sky">
                  {game.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm text-lg-muted">{game.summary}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {game.platforms.map((platform) => (
                    <span
                      key={platform}
                      className="rounded bg-lg-card px-2 py-0.5 text-[11px] font-semibold text-slate-300"
                    >
                      {platform}
                    </span>
                  ))}
                </div>

                <div className="mt-auto flex items-center justify-between pt-5 text-xs font-semibold text-lg-sky">
                  <span>
                    {count} {count === 1 ? 'piece' : 'pieces'} of coverage
                  </span>
                  <span className="flex items-center gap-1 transition group-hover:translate-x-0.5">
                    Open Hub <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
