'use client';

import Link from 'next/link';
import { useState, useMemo } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { GameHub } from '@/lib/content';

export function GamesBrowser({ games }: { games: GameHub[] }) {
  const [filterText, setFilterText] = useState('');

  const filteredGames = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return games;
    return games.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q)
    );
  }, [filterText, games]);

  return (
    <div>
      {/* Instant Game Hub Filter */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lg-sky" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Filter Game Hubs by title..."
            className="w-full rounded-xl border border-lg-border bg-lg-surface py-2.5 pl-10 pr-4 text-sm text-lg-white placeholder-lg-muted outline-none transition focus:border-lg-bright"
          />
        </div>
        <span className="font-display text-xs font-bold uppercase tracking-widest text-lg-muted">
          Showing {filteredGames.length} of {games.length} Hubs
        </span>
      </div>

      {/* Game Hubs Grid */}
      {filteredGames.length === 0 ? (
        <div className="rounded-xl border border-lg-border bg-lg-surface p-10 text-center text-sm text-lg-muted">
          No Game Hubs match &ldquo;{filterText}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGames.map((game) => (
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

                <div className="mt-auto flex items-center justify-between border-t border-white/5 pt-4 font-display text-sm font-bold uppercase tracking-wider text-lg-sky">
                  <span>{game.releaseWindow}</span>
                  <span className="flex items-center gap-1 transition group-hover:translate-x-1">
                    Open Hub <ArrowRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
