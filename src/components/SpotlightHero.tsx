'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import { Flame, Play, Pause, Sparkles, ArrowUpRight } from 'lucide-react';
import type { Article, GameHub } from '@/lib/content';

const ROTATE_MS = 6000;

const categoryLabels: Record<Article['category'], string> = {
  review: 'Review',
  guide: 'Guide',
  news: 'News & Events'
};

interface SpotlightHeroProps {
  items: Article[];
  games: GameHub[];
}

export function SpotlightHero({ items, games }: SpotlightHeroProps) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);

  const iconBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of games) {
      if (g.slug && g.iconUrl) {
        map.set(g.slug, g.iconUrl);
      }
    }
    return map;
  }, [games]);

  const isPaused = isHovered || isManuallyPaused;

  if (!items.length) return null;

  const active = items[activeIndex] || items[0];

  return (
    <section
      className="grid gap-6 lg:grid-cols-12"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Main Active Spotlight Card */}
      <Link
        href={`/articles/${active.slug}`}
        className="group relative flex flex-col overflow-hidden rounded-2xl border border-lg-blue/50 bg-lg-surface shadow-[0_12px_36px_rgba(0,34,53,0.4)] transition hover:border-lg-bright lg:col-span-8"
      >
        {/* Crossfading 16:9 Visual Stage */}
        <div className="relative aspect-video w-full overflow-hidden bg-lg-black">
          {items.map((item, idx) => (
            <img
              key={item.slug}
              src={item.thumbnail}
              alt={item.title}
              className={`absolute inset-0 h-full w-full object-cover transition-all duration-500 ease-in-out group-hover:scale-[1.03] ${
                idx === activeIndex ? 'z-10 opacity-100' : 'pointer-events-none z-0 opacity-0'
              }`}
            />
          ))}

          {active.youtubeId && !active.isProducedShort && (
            <span className="absolute bottom-3 right-3 z-20 flex items-center gap-1.5 rounded-md border border-white/15 bg-lg-black/85 px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-lg-white backdrop-blur">
              <Play className="h-3.5 w-3.5 fill-lg-sky text-lg-sky" />
              {active.readTime}
            </span>
          )}
        </div>

        {/* Card Copy */}
        <div
          key={active.slug}
          style={{ animation: 'spotlightFade 350ms ease-out' }}
          className="relative flex flex-1 flex-col justify-between p-5 sm:p-6"
        >
          <div className="absolute left-0 top-0 h-[3px] w-full bg-gradient-to-r from-lg-blue via-lg-sky to-transparent" />

          <div>
            <div className="mb-2.5 flex flex-wrap items-center gap-2">
              <span className="rounded bg-lg-blue px-2.5 py-0.5 font-display text-xs font-black uppercase tracking-widest text-lg-white">
                {categoryLabels[active.category]}
              </span>
              {active.gameTitle && (
                <span className="rounded border border-lg-border bg-lg-charcoal px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                  {active.gameTitle}
                </span>
              )}
              <span className="ml-auto text-xs text-lg-muted">{active.publishedAt}</span>
            </div>

            <h1 className="font-display text-2xl font-black uppercase leading-[1.08] tracking-wide text-lg-white transition group-hover:text-lg-sky sm:text-4xl">
              {active.title}
            </h1>
            <p className="mt-2.5 line-clamp-2 text-sm text-lg-silver/85 sm:text-base">
              {active.excerpt}
            </p>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2">
            {active.quickReview ? (
              <div className="inline-flex items-center gap-2 rounded-lg border border-lg-sky/40 bg-lg-navy/85 px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                <Sparkles className="h-3.5 w-3.5" />
                Includes Quick Review Verdict
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                Watch &amp; Read Full Breakdown
                <ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            )}

            {/* Slide Indicator Dots */}
            <div className="flex items-center gap-1.5">
              {items.map((item, idx) => (
                <span
                  key={item.slug}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex ? 'w-6 bg-lg-sky' : 'w-1.5 bg-lg-slate'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Subtle Bottom Countdown Progress Bar */}
        {items.length > 1 && (
          <div className="h-[3px] w-full bg-lg-charcoal/80">
            <div
              key={activeIndex}
              onAnimationEnd={() => setActiveIndex((prev) => (prev + 1) % items.length)}
              style={{
                animation: `spotlightProgress ${ROTATE_MS}ms linear forwards`,
                animationPlayState: isPaused ? 'paused' : 'running'
              }}
              className="h-full bg-gradient-to-r from-lg-blue via-lg-bright to-lg-sky"
            />
          </div>
        )}
      </Link>

      {/* Synced Latest Drops Selector */}
      <div className="flex flex-col rounded-2xl border border-lg-border bg-lg-surface p-4 sm:p-5 lg:col-span-4">
        <div className="mb-3 flex items-center justify-between border-b border-lg-border pb-3">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-lg-sky" />
            <h2 className="font-display text-lg font-black uppercase tracking-wider text-lg-white">
              Latest Drops
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setIsManuallyPaused((p) => !p)}
            aria-label={isManuallyPaused ? 'Resume auto-rotation' : 'Pause auto-rotation'}
            title={isManuallyPaused ? 'Resume rotation' : 'Pause rotation'}
            className="inline-flex items-center gap-1 rounded-md border border-lg-border bg-lg-charcoal/80 px-2 py-1 font-display text-[11px] font-bold uppercase tracking-wider text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
          >
            {isManuallyPaused ? (
              <>
                <Play className="h-3 w-3 fill-lg-sky text-lg-sky" />
                Play
              </>
            ) : (
              <>
                <Pause className="h-3 w-3 text-lg-sky" />
                Auto
              </>
            )}
          </button>
        </div>

        <div className="flex flex-1 flex-col gap-2">
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            const gameIcon = item.gameSlug ? iconBySlug.get(item.gameSlug) : undefined;

            return (
              <button
                key={item.slug}
                type="button"
                onClick={() => {
                  if (isActive) {
                    router.push(`/articles/${item.slug}`);
                  } else {
                    setActiveIndex(idx);
                  }
                }}
                className={`group relative flex items-center gap-3 overflow-hidden rounded-xl border p-3 text-left transition-all ${
                  isActive
                    ? 'border-lg-bright/80 bg-lg-ocean/45 shadow-[0_0_20px_rgba(0,136,206,0.18)]'
                    : 'border-transparent bg-lg-charcoal/40 hover:border-lg-border hover:bg-lg-charcoal/80'
                }`}
              >
                {/* Active Left Accent Bar */}
                <span
                  className={`absolute bottom-0 left-0 top-0 w-1 transition-all ${
                    isActive ? 'bg-lg-sky' : 'bg-transparent group-hover:bg-lg-blue/50'
                  }`}
                />

                {/* Square Game Icon or Full-White Legacy Logo */}
                <div
                  className={`ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border p-1 transition ${
                    isActive
                      ? 'border-lg-sky/40 bg-lg-black/70'
                      : 'border-white/10 bg-lg-black/50 group-hover:border-lg-bright/40'
                  }`}
                >
                  {gameIcon ? (
                    <img
                      src={gameIcon}
                      alt={item.gameTitle || ''}
                      className="h-full w-full rounded object-contain"
                    />
                  ) : (
                    <img
                      src="/logo.svg"
                      alt="Legacy Gaming"
                      className="h-6 w-6 object-contain opacity-90 brightness-0 invert"
                    />
                  )}
                </div>

                {/* Drop Copy */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-display text-[11px] font-bold uppercase tracking-wider">
                      <span className={isActive ? 'text-lg-sky' : 'text-lg-bright'}>
                        {categoryLabels[item.category]}
                      </span>
                      <span className="text-lg-muted">·</span>
                      <span className="font-sans text-[11px] font-normal text-lg-muted">
                        {item.publishedAt}
                      </span>
                    </div>

                    {isActive && (
                      <span className="shrink-0 rounded bg-lg-blue/80 px-1.5 py-0.5 font-display text-[10px] font-black uppercase tracking-wider text-lg-white">
                        Showing
                      </span>
                    )}
                  </div>

                  <h3
                    className={`mt-1 line-clamp-2 font-display text-base font-bold uppercase leading-snug tracking-wide transition ${
                      isActive ? 'text-lg-white' : 'text-lg-silver group-hover:text-lg-white'
                    }`}
                  >
                    {item.title}
                  </h3>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}