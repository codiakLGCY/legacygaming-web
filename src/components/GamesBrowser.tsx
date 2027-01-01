'use client';

import Link from 'next/link';
import { useState, useMemo } from 'react';
import { ArrowRight, Search, Flame } from 'lucide-react';
import type { GameHub } from '@/lib/content';

type SortOption = 'recent' | 'coverage' | 'alpha';

export function GamesBrowser({ games }: { games: GameHub[] }) {
  const [filterText, setFilterText] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('recent');

  const topGames = useMemo(() => {
    return [...games]
      .sort((a, b) => (b.lastCoveredAt || 0) - (a.lastCoveredAt || 0))
      .slice(0, 10);
  }, [games]);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    for (const g of games) {
      const ch = g.title.trim().charAt(0).toUpperCase();
      if (/[A-Z]/.test(ch)) set.add(ch);
      else if (ch) set.add('#');
    }
    return ['ALL', ...Array.from(set).sort()];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    const list = games.filter((g) => {
      const matchesText =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.summary.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q);
      if (!matchesText) return false;

      if (selectedLetter === 'ALL') return true;
      const first = g.title.trim().charAt(0).toUpperCase();
      if (selectedLetter === '#') return !/[A-Z]/.test(first);
      return first === selectedLetter;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'alpha') return a.title.localeCompare(b.title);
      if (sortBy === 'coverage') return (b.videoCount || 0) - (a.videoCount || 0);
      return (b.lastCoveredAt || 0) - (a.lastCoveredAt || 0);
    });
  }, [filterText, selectedLetter, sortBy, games]);

  return (
    <div>
      {/* Quick-Jump Strip for Most Recently Covered Games */}
      {topGames.length > 0 && (
        <div className="mb-6">
          <div className="mb-2 flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-[0.2em] text-lg-sky">
            <Flame className="h-3.5 w-3.5" />
            Quick Jump — Recently Covered
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
            {topGames.map((game) => (
              <Link
                key={game.slug}
                href={`/games/${game.slug}`}
                className="group flex shrink-0 items-center gap-2 rounded-lg border border-lg-border bg-lg-surface px-3 py-1.5 transition hover:border-lg-bright hover:bg-lg-card"
              >
                {game.iconUrl ? (
                  <img
                    src={game.iconUrl}
                    alt=""
                    className="h-5 w-5 shrink-0 rounded object-contain"
                  />
                ) : (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-lg-ocean font-display text-[10px] font-black text-lg-sky">
                    {game.title.slice(0, 2)}
                  </span>
                )}
                <span className="font-display text-sm font-bold uppercase tracking-wide text-lg-white group-hover:text-lg-sky">
                  {game.title}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Search + Sort Toggle Bar */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-lg-sky" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Find a game hub fast..."
            className="w-full rounded-xl border border-lg-border bg-lg-surface py-2.5 pl-10 pr-4 text-sm text-lg-white placeholder-lg-muted outline-none transition focus:border-lg-bright"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'recent', label: 'Most Recently Covered' },
              { id: 'coverage', label: 'Most Coverage' },
              { id: 'alpha', label: 'A–Z' }
            ] as const
          ).map((opt) => {
            const active = sortBy === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSortBy(opt.id)}
                className={`rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'bg-lg-blue text-lg-white shadow-[0_0_14px_rgba(0,136,206,0.35)]'
                    : 'border border-lg-border bg-lg-surface text-lg-silver/80 hover:border-lg-bright hover:text-lg-white'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
          <span className="ml-2 font-display text-xs font-bold uppercase tracking-widest text-lg-muted">
            {filteredGames.length} / {games.length}
          </span>
        </div>
      </div>

      {/* A-Z Quick Filter Pills */}
      <div className="no-scrollbar mb-7 flex gap-1.5 overflow-x-auto pb-1">
        {availableLetters.map((letter) => {
          const active = selectedLetter === letter;
          return (
            <button
              key={letter}
              type="button"
              onClick={() => setSelectedLetter(letter)}
              className={`shrink-0 rounded-md px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition ${
                active
                  ? 'bg-lg-ocean text-lg-white ring-1 ring-lg-sky/50'
                  : 'border border-lg-border bg-lg-surface text-lg-muted hover:border-lg-bright hover:text-lg-white'
              }`}
            >
              {letter}
            </button>
          );
        })}
      </div>

      {/* Game Hubs Grid */}
      {filteredGames.length === 0 ? (
        <div className="rounded-xl border border-lg-border bg-lg-surface p-10 text-center text-sm text-lg-muted">
          No Game Hubs match your current filter.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredGames.map((game) => (
            <Link
              key={game.slug}
              href={`/games/${game.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-lg-border bg-lg-surface transition duration-200 hover:-translate-y-1 hover:border-lg-bright/80 hover:shadow-[0_12px_30px_rgba(0,136,206,0.16)]"
            >
              <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black">
                {game.coverImage ? (
                  <img
                    src={game.coverImage}
                    alt={game.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <img
                    src="/logo.svg"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-6 top-1/2 h-40 w-40 -translate-y-1/2 opacity-[0.08]"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-lg-surface via-lg-black/45 to-lg-black/20" />

                {game.logoUrl && (
                  <div className="absolute inset-0 flex items-center justify-center p-6">
                    <img
                      src={game.logoUrl}
                      alt={game.title}
                      className="max-h-20 max-w-[78%] object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.85)] transition duration-300 group-hover:scale-105"
                    />
                  </div>
                )}

                <span className="absolute right-3 top-3 rounded bg-lg-black/85 px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky backdrop-blur">
                  {game.releaseWindow}
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center gap-2.5">
                  {game.iconUrl && (
                    <img
                      src={game.iconUrl}
                      alt=""
                      className="h-7 w-7 shrink-0 rounded-md object-contain"
                    />
                  )}
                  <h2 className="font-display text-2xl font-black uppercase tracking-wide text-lg-white transition group-hover:text-lg-sky">
                    {game.title}
                  </h2>
                </div>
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
