'use client';

import Link from 'next/link';
import { useState, useMemo, useEffect } from 'react';
import {
  Flame,
  Calendar,
  ExternalLink,
  X,
  CheckCircle2,
  Sparkles,
  Plus,
  Search,
  ArrowRight,
  Gamepad2,
  Download
} from 'lucide-react';
import type { RadarGame } from '@/lib/radar';

type FocusFilter = 'all' | 'major' | 'indie' | 'covering' | 'open';
type SortMode = 'date' | 'votes';

const PLATFORM_OPTIONS = ['ALL', 'PC', 'PS5', 'Xbox Series X|S', 'Switch 2', 'Mobile'];

function formatReleaseDate(raw: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    }
  }
  return raw || 'TBA 2027';
}

function getCountdownLabel(raw: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const target = new Date(`${raw}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (diff > 0) return `In ${diff}d`;
  if (diff === 0) return 'Releases Today';
  return 'Released';
}

function platformPillStyle(platform: string): string {
  const p = platform.toLowerCase();
  if (p.includes('ps5') || p.includes('playstation')) {
    return 'border-blue-500/35 bg-blue-500/15 text-blue-300';
  }
  if (p.includes('xbox')) {
    return 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300';
  }
  if (p.includes('switch')) {
    return 'border-rose-500/35 bg-rose-500/15 text-rose-300';
  }
  if (p.includes('mobile')) {
    return 'border-teal-500/35 bg-teal-500/15 text-teal-300';
  }
  return 'border-white/15 bg-white/5 text-lg-silver';
}

function buildGoogleCalendarUrl(game: RadarGame): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(game.releaseDate)) return null;
  const start = game.releaseDate.replace(/-/g, '');
  const nextDay = new Date(`${game.releaseDate}T00:00:00`);
  nextDay.setDate(nextDay.getDate() + 1);
  const end = nextDay.toISOString().slice(0, 10).replace(/-/g, '');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${game.title} — Release Day`,
    dates: `${start}/${end}`,
    details: `${game.synopsis || `Release day for ${game.title}.`}\n\nTracked on Legacy Gaming Release Radar.`
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function downloadIcsFile(game: RadarGame) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(game.releaseDate)) return;
  const start = game.releaseDate.replace(/-/g, '');
  const nextDay = new Date(`${game.releaseDate}T00:00:00`);
  nextDay.setDate(nextDay.getDate() + 1);
  const end = nextDay.toISOString().slice(0, 10).replace(/-/g, '');
  const cleanSummary = game.title.replace(/[,;]/g, ' ');
  const cleanDesc = (game.synopsis || `Release day for ${game.title}.`)
    .replace(/\r?\n/g, ' ')
    .replace(/[,;]/g, ' ');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Legacy Gaming//Release Radar//EN',
    'BEGIN:VEVENT',
    `UID:${game.slug}@legacygaming.gg`,
    `DTSTART;VALUE=DATE:${start}`,
    `DTEND;VALUE=DATE:${end}`,
    `SUMMARY:${cleanSummary} — Release Day`,
    `DESCRIPTION:${cleanDesc}`,
    'END:VEVENT',
    'END:VCALENDAR'
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${game.slug}-release.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function RadarBrowser({ initialGames }: { initialGames: RadarGame[] }) {
  const [games, setGames] = useState<RadarGame[]>(initialGames);
  const [selectedMonth, setSelectedMonth] = useState<string>('ALL');
  const [focusFilter, setFocusFilter] = useState<FocusFilter>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('date');
  const [searchText, setSearchText] = useState('');
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [votingSlugs, setVotingSlugs] = useState<Record<string, boolean>>({});

  // Reader Nomination Modal State
  const [nomOpen, setNomOpen] = useState(false);
  const [nomTitle, setNomTitle] = useState('');
  const [nomPlatforms, setNomPlatforms] = useState<string[]>(['PC']);
  const [nomStoreUrl, setNomStoreUrl] = useState('');
  const [nomNote, setNomNote] = useState('');
  const [nomSubmitting, setNomSubmitting] = useState(false);
  const [nomMessage, setNomMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const activeGame = useMemo(
    () => games.find((g) => g.slug === activeSlug) || null,
    [games, activeSlug]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActiveSlug(null);
        setNomOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const availableMonths = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const g of games) {
      if (g.releaseMonth && !seen.has(g.releaseMonth)) {
        seen.add(g.releaseMonth);
        list.push(g.releaseMonth);
      }
    }
    return ['ALL', ...list];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = games.filter((g) => {
      if (selectedMonth !== 'ALL' && g.releaseMonth !== selectedMonth) return false;
      if (focusFilter === 'major' && g.tier !== 'major') return false;
      if (focusFilter === 'indie' && g.tier !== 'indie') return false;
      if (focusFilter === 'covering' && g.coverageStatus !== 'covering') return false;
      if (focusFilter === 'open' && g.coverageStatus !== 'open') return false;
      if (
        platformFilter !== 'ALL' &&
        !g.platforms.some((p) => p.toLowerCase().includes(platformFilter.toLowerCase()))
      ) {
        return false;
      }
      if (q) {
        const hay = `${g.title} ${g.genre} ${g.synopsis} ${g.platforms.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'votes') {
        return b.voteCount - a.voteCount || a.title.localeCompare(b.title);
      }
      const aFirm = /^\d{4}-\d{2}-\d{2}$/.test(a.releaseDate);
      const bFirm = /^\d{4}-\d{2}-\d{2}$/.test(b.releaseDate);
      if (aFirm && !bFirm) return -1;
      if (!aFirm && bFirm) return 1;
      if (aFirm && bFirm) return a.releaseDate.localeCompare(b.releaseDate);
      return b.voteCount - a.voteCount;
    });
  }, [games, selectedMonth, focusFilter, platformFilter, sortMode, searchText]);

  const groupedByMonth = useMemo(() => {
    if (sortMode === 'votes') {
      return [{ month: 'Most Requested by Players', items: filteredGames }];
    }
    const map = new Map<string, RadarGame[]>();
    for (const g of filteredGames) {
      const key = g.releaseMonth || 'TBA 2027';
      const bucket = map.get(key) || [];
      bucket.push(g);
      map.set(key, bucket);
    }
    return Array.from(map.entries()).map(([month, items]) => ({ month, items }));
  }, [filteredGames, sortMode]);

  async function handleToggleVote(e: React.MouseEvent, slug: string) {
    e.stopPropagation();
    if (votingSlugs[slug]) return;

    setVotingSlugs((prev) => ({ ...prev, [slug]: true }));
    // Optimistic update
    setGames((prev) =>
      prev.map((g) => {
        if (g.slug !== slug) return g;
        const nextVoted = !g.hasVoted;
        return {
          ...g,
          hasVoted: nextVoted,
          voteCount: Math.max(0, g.voteCount + (nextVoted ? 1 : -1))
        };
      })
    );

    try {
      const res = await fetch('/api/radar/vote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug })
      });
      const data = (await res.json()) as {
        ok?: boolean;
        voteCount?: number;
        hasVoted?: boolean;
      };
      if (data.ok && typeof data.voteCount === 'number') {
        setGames((prev) =>
          prev.map((g) =>
            g.slug === slug
              ? { ...g, voteCount: data.voteCount!, hasVoted: Boolean(data.hasVoted) }
              : g
          )
        );
      }
    } catch {
      // Revert on network failure
      setGames((prev) =>
        prev.map((g) => {
          if (g.slug !== slug) return g;
          const reverted = !g.hasVoted;
          return {
            ...g,
            hasVoted: reverted,
            voteCount: Math.max(0, g.voteCount + (reverted ? 1 : -1))
          };
        })
      );
    } finally {
      setVotingSlugs((prev) => ({ ...prev, [slug]: false }));
    }
  }

  function toggleNomPlatform(plat: string) {
    setNomPlatforms((prev) =>
      prev.includes(plat) ? prev.filter((p) => p !== plat) : [...prev, plat]
    );
  }

  async function handleNominationSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!nomTitle.trim() || nomSubmitting) return;

    setNomSubmitting(true);
    setNomMessage(null);

    try {
      const res = await fetch('/api/radar/nominate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: nomTitle.trim(),
          platforms: nomPlatforms.length > 0 ? nomPlatforms : ['PC'],
          storeUrl: nomStoreUrl.trim(),
          note: nomNote.trim()
        })
      });
      const data = (await res.json()) as { ok?: boolean; alreadyExists?: boolean; error?: string };
      if (!data.ok) {
        setNomMessage({ type: 'err', text: data.error || 'Could not submit nomination.' });
      } else {
        setNomMessage({
          type: 'ok',
          text: data.alreadyExists
            ? 'That game is already on our list — we added your vote to it!'
            : 'Submitted! Our team will review it for the Release Radar.'
        });
        setNomTitle('');
        setNomStoreUrl('');
        setNomNote('');
      }
    } catch {
      setNomMessage({ type: 'err', text: 'Network error — please try again.' });
    } finally {
      setNomSubmitting(false);
    }
  }

  return (
    <div>
      {/* Month-by-Month Quick Jump Strip */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
          {availableMonths.map((month) => {
            const active = selectedMonth === month;
            return (
              <button
                key={month}
                type="button"
                onClick={() => setSelectedMonth(month)}
                className={`shrink-0 rounded-lg px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'bg-lg-blue text-lg-white shadow-[0_0_16px_rgba(0,136,206,0.35)]'
                    : 'border border-lg-border bg-lg-surface text-lg-silver hover:border-lg-bright hover:text-lg-white'
                }`}
              >
                {month === 'ALL' ? 'All Months' : month}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            setNomMessage(null);
            setNomOpen(true);
          }}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-lg-sky/40 bg-lg-ocean/50 px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-sky transition hover:border-lg-sky hover:bg-lg-blue hover:text-lg-white"
        >
          <Plus className="h-3.5 w-3.5" />
          Nominate a Game
        </button>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="mb-8 space-y-3 rounded-2xl border border-lg-border bg-lg-surface/80 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Focus Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Releases' },
                { id: 'major', label: 'Big Releases' },
                { id: 'indie', label: 'Rising Indies' },
                { id: 'covering', label: 'Legacy Covering' },
                { id: 'open', label: 'Needs Votes' }
              ] as const
            ).map((tab) => {
              const active = focusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFocusFilter(tab.id)}
                  className={`rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                    active
                      ? 'bg-lg-ocean text-lg-white ring-1 ring-lg-sky/60'
                      : 'border border-lg-border bg-lg-charcoal/50 text-lg-muted hover:border-lg-bright/60 hover:text-lg-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Sort Toggle */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSortMode('date')}
              className={`rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                sortMode === 'date'
                  ? 'bg-lg-blue text-lg-white'
                  : 'border border-lg-border bg-lg-charcoal/50 text-lg-muted hover:text-lg-white'
              }`}
            >
              Release Date
            </button>
            <button
              type="button"
              onClick={() => setSortMode('votes')}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                sortMode === 'votes'
                  ? 'bg-lg-blue text-lg-white'
                  : 'border border-lg-border bg-lg-charcoal/50 text-lg-muted hover:text-lg-white'
              }`}
            >
              <Flame className="h-3.5 w-3.5" />
              Most Requested
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/5 pt-3">
          {/* Platform Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {PLATFORM_OPTIONS.map((plat) => {
              const active = platformFilter === plat;
              return (
                <button
                  key={plat}
                  type="button"
                  onClick={() => setPlatformFilter(plat)}
                  className={`rounded-md px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider transition ${
                    active
                      ? 'bg-lg-white text-lg-black'
                      : 'border border-lg-border bg-lg-black/40 text-lg-silver/80 hover:border-lg-bright hover:text-lg-white'
                  }`}
                >
                  {plat === 'ALL' ? 'All Platforms' : plat}
                </button>
              );
            })}
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-lg-sky" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Filter upcoming games..."
              className="w-full rounded-lg border border-lg-border bg-lg-black/60 py-1.5 pl-8 pr-3 text-xs text-lg-white placeholder-lg-muted outline-none transition focus:border-lg-bright"
            />
          </div>
        </div>
      </div>

      {/* Grouped Release Cards */}
      {filteredGames.length === 0 ? (
        <div className="rounded-2xl border border-lg-border bg-lg-surface p-12 text-center">
          <p className="text-sm text-lg-muted">No upcoming releases match your current filters.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedMonth('ALL');
              setFocusFilter('all');
              setPlatformFilter('ALL');
              setSearchText('');
            }}
            className="mt-4 rounded-lg bg-lg-blue px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-white hover:bg-lg-bright"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {groupedByMonth.map(({ month, items }) => (
            <section key={month}>
              <div className="mb-5 flex items-center justify-between border-b border-lg-border pb-3">
                <h2 className="font-display text-2xl font-black uppercase tracking-wide text-lg-white sm:text-3xl">
                  {month}
                </h2>
                <span className="font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                  {items.length} {items.length === 1 ? 'Game' : 'Games'}
                </span>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((game) => {
                  const countdown = getCountdownLabel(game.releaseDate);
                  return (
                    <article
                      key={game.slug}
                      onClick={() => setActiveSlug(game.slug)}
                      className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-lg-border bg-lg-surface transition duration-200 hover:-translate-y-1 hover:border-lg-bright/80 hover:shadow-[0_12px_30px_rgba(0,136,206,0.18)]"
                    >
                      {/* Official Artwork Header */}
                      <div className="relative h-44 w-full overflow-hidden bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black">
                        {game.heroUrl ? (
                          <img
                            src={game.heroUrl}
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
                              className="max-h-20 max-w-[78%] object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)] transition duration-300 group-hover:scale-105"
                            />
                          </div>
                        )}

                        {/* Release Date Badge */}
                        <span className="absolute left-3 top-3 rounded-md border border-white/15 bg-lg-black/85 px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-white backdrop-blur">
                          {formatReleaseDate(game.releaseDate)}
                          {countdown ? ` · ${countdown}` : ''}
                        </span>

                        {/* Tier Pill */}
                        {game.tier === 'indie' && (
                          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-amber-300 backdrop-blur">
                            <Sparkles className="h-3 w-3" />
                            Rising Indie
                          </span>
                        )}
                      </div>

                      {/* Card Body */}
                      <div className="flex flex-1 flex-col p-5">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          {game.coverageStatus === 'covering' ? (
                            <span className="inline-flex items-center gap-1 rounded bg-lg-blue px-2 py-0.5 font-display text-[11px] font-black uppercase tracking-wider text-lg-white">
                              <CheckCircle2 className="h-3 w-3" />
                              Legacy Covering
                            </span>
                          ) : (
                            <span className="rounded border border-lg-border bg-lg-charcoal px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-muted">
                              On Our Radar
                            </span>
                          )}

                          <span className="truncate text-[11px] text-lg-muted">{game.genre}</span>
                        </div>

                        <div className="flex items-center gap-2">
                          {game.iconUrl && (
                            <img
                              src={game.iconUrl}
                              alt=""
                              className="h-6 w-6 shrink-0 rounded object-contain"
                            />
                          )}
                          <h3 className="font-display text-2xl font-black uppercase leading-tight tracking-wide text-lg-white transition group-hover:text-lg-sky">
                            {game.title}
                          </h3>
                        </div>

                        <p className="mt-2 line-clamp-2 text-sm text-lg-muted">{game.synopsis}</p>

                        {/* Platform Pills */}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {game.platforms.map((plat) => (
                            <span
                              key={plat}
                              className={`rounded border px-2 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${platformPillStyle(
                                plat
                              )}`}
                            >
                              {plat}
                            </span>
                          ))}
                        </div>

                        {/* Interactive Footer */}
                        <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/5 pt-4">
                          <button
                            type="button"
                            onClick={(e) => handleToggleVote(e, game.slug)}
                            disabled={Boolean(votingSlugs[game.slug])}
                            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                              game.hasVoted
                                ? 'border-lg-sky bg-lg-blue text-lg-white shadow-[0_0_12px_rgba(0,136,206,0.35)]'
                                : 'border-lg-border bg-lg-charcoal/80 text-lg-silver hover:border-lg-sky hover:text-lg-white'
                            }`}
                          >
                            <Flame
                              className={`h-3.5 w-3.5 ${
                                game.hasVoted ? 'fill-lg-white text-lg-white' : 'text-amber-400'
                              }`}
                            />
                            {game.coverageStatus === 'covering' ? 'Hype' : 'Cover This'}
                            <span className="ml-0.5 rounded bg-black/30 px-1.5 py-0.5 text-[11px]">
                              {game.voteCount}
                            </span>
                          </button>

                          <span className="inline-flex items-center gap-1 font-display text-xs font-bold uppercase tracking-wider text-lg-sky transition group-hover:translate-x-0.5">
                            Dossier <ArrowRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Zero-Redirect Slide-Out Game Dossier Drawer */}
      {activeGame && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={() => setActiveSlug(null)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-lg-blue/40 bg-lg-bg shadow-2xl"
          >
            {/* Dossier Hero */}
            <div className="relative h-56 shrink-0 overflow-hidden bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black">
              {activeGame.heroUrl ? (
                <img
                  src={activeGame.heroUrl}
                  alt={activeGame.title}
                  className="h-full w-full object-cover opacity-70"
                />
              ) : (
                <img
                  src="/logo.svg"
                  alt=""
                  className="pointer-events-none absolute -right-8 top-1/2 h-52 w-52 -translate-y-1/2 opacity-[0.09]"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-lg-bg via-lg-bg/50 to-transparent" />

              <button
                type="button"
                onClick={() => setActiveSlug(null)}
                aria-label="Close game dossier"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-lg-black/80 text-lg-white backdrop-blur transition hover:border-lg-sky hover:text-lg-sky"
              >
                <X className="h-4 w-4" />
              </button>

              <div className="absolute bottom-4 left-6 right-6">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {activeGame.coverageStatus === 'covering' ? (
                    <span className="inline-flex items-center gap-1 rounded bg-lg-blue px-2.5 py-0.5 font-display text-xs font-black uppercase tracking-wider text-lg-white">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Legacy Coverage Confirmed
                    </span>
                  ) : (
                    <span className="rounded border border-white/20 bg-lg-black/75 px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                      Open for Community Votes
                    </span>
                  )}
                  {activeGame.tier === 'indie' && (
                    <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-amber-500/20 px-2 py-0.5 font-display text-xs font-bold uppercase tracking-wider text-amber-300">
                      <Sparkles className="h-3 w-3" />
                      Rising Indie
                    </span>
                  )}
                </div>

                {activeGame.logoUrl ? (
                  <img
                    src={activeGame.logoUrl}
                    alt={activeGame.title}
                    className="max-h-16 max-w-xs object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]"
                  />
                ) : (
                  <h2 className="font-display text-3xl font-black uppercase tracking-wide text-lg-white">
                    {activeGame.title}
                  </h2>
                )}
              </div>
            </div>

            {/* Dossier Content */}
            <div className="flex flex-1 flex-col gap-6 p-6">
              {/* Release & Metadata Grid */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-lg-border bg-lg-surface p-4 text-sm">
                <div>
                  <p className="font-display text-[11px] font-bold uppercase tracking-widest text-lg-muted">
                    Release Window
                  </p>
                  <p className="mt-0.5 font-display text-lg font-bold uppercase text-lg-white">
                    {formatReleaseDate(activeGame.releaseDate)}
                  </p>
                  {getCountdownLabel(activeGame.releaseDate) && (
                    <p className="text-xs text-lg-sky">
                      {getCountdownLabel(activeGame.releaseDate)}
                    </p>
                  )}
                </div>

                <div>
                  <p className="font-display text-[11px] font-bold uppercase tracking-widest text-lg-muted">
                    Mode &amp; Genre
                  </p>
                  <p className="mt-0.5 font-medium text-lg-white">{activeGame.genre || 'TBA'}</p>
                  {activeGame.multiplayer && (
                    <p className="text-xs text-lg-muted">{activeGame.multiplayer}</p>
                  )}
                </div>

                <div className="col-span-2 border-t border-white/5 pt-3">
                  <p className="mb-1.5 font-display text-[11px] font-bold uppercase tracking-widest text-lg-muted">
                    Platforms
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {activeGame.platforms.map((plat) => (
                      <span
                        key={plat}
                        className={`rounded border px-2.5 py-0.5 font-display text-xs font-bold uppercase tracking-wider ${platformPillStyle(
                          plat
                        )}`}
                      >
                        {plat}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Synopsis */}
              <div>
                <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-lg-sky">
                  What It Is
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-lg-silver/90">
                  {activeGame.synopsis || `Upcoming release tracked on the Legacy Gaming Release Radar.`}
                </p>
              </div>

              {/* Inline Trailer if available */}
              {activeGame.trailerYoutubeId && (
                <div>
                  <h3 className="mb-2 font-display text-xs font-bold uppercase tracking-[0.2em] text-lg-sky">
                    Official Trailer
                  </h3>
                  <div className="aspect-video overflow-hidden rounded-xl border border-lg-border bg-black">
                    <iframe
                      className="h-full w-full"
                      src={`https://www.youtube.com/embed/${activeGame.trailerYoutubeId}`}
                      title={`${activeGame.title} Trailer`}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {/* Primary Actions */}
              <div className="space-y-3 border-t border-lg-border pt-5">
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={(e) => handleToggleVote(e, activeGame.slug)}
                    disabled={Boolean(votingSlugs[activeGame.slug])}
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 font-display text-sm font-bold uppercase tracking-wider transition ${
                      activeGame.hasVoted
                        ? 'border-lg-sky bg-lg-blue text-lg-white shadow-[0_0_16px_rgba(0,136,206,0.35)]'
                        : 'border-lg-blue/60 bg-lg-ocean/50 text-lg-white hover:bg-lg-blue'
                    }`}
                  >
                    <Flame className="h-4 w-4 text-amber-300" />
                    {activeGame.hasVoted
                      ? `Voted (${activeGame.voteCount})`
                      : activeGame.coverageStatus === 'covering'
                        ? `I'm Hyped (${activeGame.voteCount})`
                        : `Request Coverage (${activeGame.voteCount})`}
                  </button>

                  {activeGame.linkedHubSlug && (
                    <Link
                      href={`/games/${activeGame.linkedHubSlug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-lg-sky/50 bg-lg-surface px-4 py-2.5 font-display text-sm font-bold uppercase tracking-wider text-lg-sky transition hover:bg-lg-ocean hover:text-lg-white"
                    >
                      <Gamepad2 className="h-4 w-4" />
                      Open Game Hub
                    </Link>
                  )}
                </div>

                {/* Add to Calendar + Store Link */}
                <div className="flex flex-wrap gap-2">
                  {buildGoogleCalendarUrl(activeGame) && (
                    <>
                      <a
                        href={buildGoogleCalendarUrl(activeGame)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
                      >
                        <Calendar className="h-3.5 w-3.5 text-lg-sky" />
                        Add to Google Calendar
                      </a>
                      <button
                        type="button"
                        onClick={() => downloadIcsFile(activeGame)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
                      >
                        <Download className="h-3.5 w-3.5 text-lg-sky" />
                        Download .ICS
                      </button>
                    </>
                  )}

                  {activeGame.storeUrl && (
                    <a
                      href={activeGame.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5 text-lg-sky" />
                      Store / Official Site
                    </a>
                  )}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Reader Nomination Modal */}
      {nomOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setNomOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-lg-blue/40 bg-lg-surface p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="font-display text-2xl font-black uppercase tracking-wide text-lg-white">
                  Nominate a Game
                </h2>
                <p className="text-xs text-lg-muted">
                  Hyped for an upcoming release or rising indie we missed? Let us know.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNomOpen(false)}
                className="rounded-lg p-1.5 text-lg-muted hover:bg-lg-charcoal hover:text-lg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleNominationSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Game Title *
                </label>
                <input
                  type="text"
                  required
                  value={nomTitle}
                  onChange={(e) => setNomTitle(e.target.value)}
                  placeholder="e.g. Hollow Knight: Silksong"
                  className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-sm text-lg-white placeholder-lg-muted outline-none focus:border-lg-bright"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Platforms
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {['PC', 'PS5', 'Xbox Series X|S', 'Switch 2', 'Mobile'].map((plat) => {
                    const active = nomPlatforms.includes(plat);
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => toggleNomPlatform(plat)}
                        className={`rounded-md border px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition ${
                          active
                            ? 'border-lg-sky bg-lg-blue text-lg-white'
                            : 'border-lg-border bg-lg-charcoal text-lg-muted hover:text-lg-white'
                        }`}
                      >
                        {plat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Steam or Official Link (Optional)
                </label>
                <input
                  type="url"
                  value={nomStoreUrl}
                  onChange={(e) => setNomStoreUrl(e.target.value)}
                  placeholder="https://store.steampowered.com/app/..."
                  className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-sm text-lg-white placeholder-lg-muted outline-none focus:border-lg-bright"
                />
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Why should Legacy cover it? (Optional)
                </label>
                <textarea
                  rows={2}
                  value={nomNote}
                  onChange={(e) => setNomNote(e.target.value)}
                  placeholder="Co-op survival, huge Next Fest demo, etc."
                  className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-sm text-lg-white placeholder-lg-muted outline-none focus:border-lg-bright"
                />
              </div>

              {nomMessage && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    nomMessage.type === 'ok'
                      ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                  }`}
                >
                  {nomMessage.text}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setNomOpen(false)}
                  className="rounded-lg border border-lg-border px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-silver hover:text-lg-white"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={nomSubmitting}
                  className="rounded-lg bg-lg-blue px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-white transition hover:bg-lg-bright disabled:opacity-50"
                >
                  {nomSubmitting ? 'Submitting...' : 'Submit Nomination'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
