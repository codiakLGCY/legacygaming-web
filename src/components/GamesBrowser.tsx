'use client';

import Link from 'next/link';
import { useState, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { GAME_HUBS, getArticlesByGame } from '@/lib/content';

const PLATFORMS = ['All', 'PC', 'PS5', 'Xbox Series X|S', 'Switch 2'];

export function GamesBrowser() {
  const [selectedPlatform, setSelectedPlatform] = useState('All');

  const filteredGames = useMemo(() => {
    if (selectedPlatform === 'All') return GAME_HUBS;
    return GAME_HUBS.filter((g) => g.platforms.includes(selectedPlatform));
  }, [selectedPlatform]);

  return (
    <div>
      {/* Interactive Platform Filter Bar */}
      <div className="mb-7 flex flex-wrap items-center gap-2">
        <span className="mr-1 font-display text-xs font-bold uppercase tracking-widest text-lg-muted">
          Platform:
        </span>
        {PLATFORMS.map((platform) => {
          const active = selectedPlatform === platform;
          return (
            <button
              key={platform}
              type="button"
              onClick={() => setSelectedPlatform(platform)}
              className={`rounded-lg px-3.5 py-1.5 font-display text-sm font-bold uppercase tracking-wider transition ${
                active
                  ? 'bg-lg-blue text-lg-white shadow-[0_0_16px_rgba(0,136,206,0.35)]'
                  : 'border border-lg-border bg-lg-surface text-lg-silver/80 hover:border-lg-bright hover:text-lg-white'
              }`}
            >
              {platform}
            </button>
          );
        })}
      </div>

      {/* Game Hubs Grid */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredGames.map((game) => {
          const count = getArticlesByGame(game.slug).length;
          return (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-lg-border bg-lg-surface transition duration-200 hover:-translate-y-1 hover:border-lg-bright/80 hover:shadow-[0_12px_30px_rgba(0,136,206,0.16)]"
            >
              <div className="relative h-44 w-full overflow-hidden bg-lg-black">
                <img
                  src={game.coverImage}
                  alt={game.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-lg-surface via-lg-black/25 to-transparent" />
                <span className="absolute right-3 top-3 rounded bg-lg-black/85 px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky backdrop-blur">
                  {game.releaseWindow}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <p className="font-display text-xs font-bold uppercase tracking-[0.18em] text-lg-sky">
                  {game.genre}
                </p>
                <h2 className="mt-1 font-display text-2xl font-black uppercase tracking-wide text-lg-white transition group-hover:text-lg-sky">
                  {game.title}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm text-lg-muted">{game.summary}</p>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {game.platforms.map((platform) => (
                    <span
                      key={platform}
                      className="rounded border border-white/10 bg-lg-charcoal px-2 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-silver"
                    >
                      {platform}
                    </span>
                  ))}
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-4 font-display text-sm font-bold uppercase tracking-wider text-lg-sky">
                  <span>
                    {count} {count === 1 ? 'Piece' : 'Pieces'} of Coverage
                  </span>
                  <span className="flex items-center gap-1 transition group-hover:translate-x-1">
                    Open Hub <ArrowRight className="h-4 w-4" />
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
