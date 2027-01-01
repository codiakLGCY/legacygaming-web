'use client';

import Link from 'next/link';
import { useRef, useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { GameHub } from '@/lib/content';

interface GameHubStripProps {
  games: GameHub[];
  compact?: boolean;
}

export function GameHubStrip({ games, compact = false }: GameHubStripProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    window.addEventListener('resize', updateScrollState);
    return () => window.removeEventListener('resize', updateScrollState);
  }, [updateScrollState, games]);

  const slide = (dir: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const amount = Math.max(260, Math.round(el.clientWidth * 0.72));
    el.scrollBy({
      left: dir === 'right' ? amount : -amount,
      behavior: 'smooth'
    });
  };

  return (
    <div className="relative">
      {canLeft && (
        <>
          <div className="pointer-events-none absolute bottom-0 left-0 top-0 z-10 w-12 bg-gradient-to-r from-lg-bg via-lg-bg/80 to-transparent" />
          <button
            type="button"
            onClick={() => slide('left')}
            aria-label="Scroll game hubs left"
            className="absolute left-1 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-lg-sky/40 bg-lg-black/90 text-lg-sky shadow-lg backdrop-blur transition hover:border-lg-sky hover:bg-lg-ocean hover:text-lg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </>
      )}

      <div
        ref={scrollRef}
        onScroll={updateScrollState}
        className="no-scrollbar flex gap-2.5 overflow-x-auto scroll-smooth pb-1"
      >
        {games.map((game) => (
          <Link
            key={game.slug}
            href={`/games/${game.slug}`}
            className={`group flex shrink-0 items-center gap-2.5 rounded-xl border border-lg-border bg-lg-surface transition hover:border-lg-bright hover:bg-lg-card ${
              compact ? 'px-3 py-1.5' : 'px-3 py-2'
            }`}
          >
            {game.iconUrl ? (
              <img
                src={game.iconUrl}
                alt=""
                className={`${compact ? 'h-5 w-5' : 'h-7 w-7'} shrink-0 rounded-md object-contain`}
              />
            ) : (
              <div
                className={`${
                  compact ? 'h-5 w-5 text-[10px]' : 'h-7 w-7 text-xs'
                } flex shrink-0 items-center justify-center rounded-md bg-lg-ocean/80 font-display font-black uppercase text-lg-sky`}
              >
                {game.title.slice(0, 2)}
              </div>
            )}
            <div className="pr-1">
              <p className="font-display text-sm font-bold uppercase leading-none tracking-wide text-lg-white transition group-hover:text-lg-sky">
                {game.title}
              </p>
              {!compact && (
                <p className="mt-0.5 text-[11px] text-lg-muted">{game.releaseWindow}</p>
              )}
            </div>
          </Link>
        ))}
      </div>

      {canRight && (
        <>
          <div className="pointer-events-none absolute bottom-0 right-0 top-0 z-10 w-12 bg-gradient-to-l from-lg-bg via-lg-bg/80 to-transparent" />
          <button
            type="button"
            onClick={() => slide('right')}
            aria-label="Scroll game hubs right"
            className="absolute right-1 top-1/2 z-20 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-lg-sky/40 bg-lg-black/90 text-lg-sky shadow-lg backdrop-blur transition hover:border-lg-sky hover:bg-lg-ocean hover:text-lg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </>
      )}
    </div>
  );
}
