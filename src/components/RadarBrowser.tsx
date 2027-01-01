'use client';

import Link from 'next/link';
import { useState, useMemo, useEffect } from 'react';
import {
  Flame,
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  X,
  CheckCircle2,
  Sparkles,
  Plus,
  Search,
  ArrowRight,
  Gamepad2,
  Download,
  LayoutGrid,
  List
} from 'lucide-react';
import type { RadarGame } from '@/lib/radar';

type FocusFilter = 'all' | 'major' | 'indie' | 'covering' | 'open';
type SortMode = 'date' | 'votes';
type ViewMode = 'compact' | 'cards' | 'calendar';

const PLATFORM_OPTIONS = ['ALL', 'PC', 'PS5', 'Xbox Series X|S', 'Switch 2', 'Mobile'];

const MONTH_ORDER = [
  'Jan 2027',
  'Feb 2027',
  'Mar 2027',
  'Apr 2027',
  'May 2027',
  'Jun 2027',
  'Jul 2027',
  'Aug 2027',
  'Sep 2027',
  'Oct 2027',
  'Nov 2027',
  'Dec 2027',
  'Q1 2027',
  'Q2 2027',
  'Q3 2027',
  'Q4 2027',
  'TBA 2027'
];

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December'
];

function formatReleaseDate(raw: string, short = false): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const d = new Date(`${raw}T00:00:00`);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString(
        'en-US',
        short
          ? { month: 'short', day: 'numeric' }
          : { month: 'short', day: 'numeric', year: 'numeric' }
      );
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
  if (diff === 0) return 'Today';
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

function shortPlatformLabel(platform: string): string {
  if (/xbox series x/i.test(platform)) return 'Xbox';
  return platform;
}

/** Avoid overlaying a separate logo on top of Steam header capsules (which already include title text). */
function shouldShowLogoOverlay(game: RadarGame): boolean {
  if (!game.logoUrl) return false;
  if (game.heroUrl && /(header|capsule)/i.test(game.heroUrl)) return false;
  return true;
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
  const [viewMode, setViewMode] = useState<ViewMode>('compact');
  const [searchText, setSearchText] = useState('');
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [votingSlugs, setVotingSlugs] = useState<Record<string, boolean>>({});

  // Calendar View State
  const [calYear, setCalYear] = useState(2027);
  const [calMonth, setCalMonth] = useState(0);
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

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
    const set = new Set<string>();
    for (const g of games) {
      if (g.releaseMonth) set.add(g.releaseMonth);
    }
    const sorted = Array.from(set).sort((a, b) => {
      const ia = MONTH_ORDER.indexOf(a);
      const ib = MONTH_ORDER.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.localeCompare(b);
    });
    return ['ALL', ...sorted];
  }, [games]);

  const filteredGames = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    const list = games.filter((g) => {
      if (viewMode !== 'calendar' && selectedMonth !== 'ALL' && g.releaseMonth !== selectedMonth) {
        return false;
      }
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
      const ma = MONTH_ORDER.indexOf(a.releaseMonth);
      const mb = MONTH_ORDER.indexOf(b.releaseMonth);
      if (ma !== mb) return (ma === -1 ? 99 : ma) - (mb === -1 ? 99 : mb);
      return b.voteCount - a.voteCount;
    });
  }, [games, selectedMonth, focusFilter, platformFilter, sortMode, searchText, viewMode]);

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
    return Array.from(map.entries())
      .sort(([a], [b]) => {
        const ia = MONTH_ORDER.indexOf(a);
        const ib = MONTH_ORDER.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      })
      .map(([month, items]) => ({ month, items }));
  }, [filteredGames, sortMode]);

  // Calendar Data
  const gamesByDate = useMemo(() => {
    const map = new Map<string, RadarGame[]>();
    for (const g of filteredGames) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(g.releaseDate)) {
        const list = map.get(g.releaseDate) || [];
        list.push(g);
        map.set(g.releaseDate, list);
      }
    }
    return map;
  }, [filteredGames]);

  // Dynamic list of months in the active calendar year that have dated releases
  const activeYearMonthsWithReleases = useMemo(() => {
    const counts = new Map<number, number>();
    for (const [dateKey, list] of gamesByDate.entries()) {
      const [yStr, mStr] = dateKey.split('-');
      if (Number(yStr) === calYear) {
        const mIdx = Number(mStr) - 1;
        counts.set(mIdx, (counts.get(mIdx) || 0) + list.length);
      }
    }
    const indices = Array.from(counts.keys()).sort((a, b) => a - b);
    if (indices.length === 0) {
      return [0, 1, 2, 3, 4, 5].map((idx) => ({ idx, count: 0 }));
    }
    return indices.map((idx) => ({ idx, count: counts.get(idx) || 0 }));
  }, [gamesByDate, calYear]);

  const calendarDays = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const totalDays = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: { dateKey: string | null; dayNum: number | null }[] = [];

    for (let i = 0; i < firstDay; i++) {
      cells.push({ dateKey: null, dayNum: null });
    }
    for (let d = 1; d <= totalDays; d++) {
      const mm = String(calMonth + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ dateKey: `${calYear}-${mm}-${dd}`, dayNum: d });
    }
    return cells;
  }, [calYear, calMonth]);

  const currentMonthPrefix = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-`;

  const currentMonthReleaseKeys = useMemo(() => {
    return Array.from(gamesByDate.keys())
      .filter((k) => k.startsWith(currentMonthPrefix))
      .sort();
  }, [gamesByDate, currentMonthPrefix]);

  useEffect(() => {
    if (viewMode !== 'calendar') return;
    if (selectedDateKey && selectedDateKey.startsWith(currentMonthPrefix)) return;
    setSelectedDateKey(currentMonthReleaseKeys[0] || null);
  }, [viewMode, currentMonthPrefix, currentMonthReleaseKeys, selectedDateKey]);

  const selectedDayGames = useMemo(() => {
    if (!selectedDateKey) return [];
    return gamesByDate.get(selectedDateKey) || [];
  }, [gamesByDate, selectedDateKey]);

  const currentMonthAllGames = useMemo(() => {
    const list: RadarGame[] = [];
    for (const k of currentMonthReleaseKeys) {
      list.push(...(gamesByDate.get(k) || []));
    }
    return list;
  }, [currentMonthReleaseKeys, gamesByDate]);

  const unscheduledCount = useMemo(() => {
    return filteredGames.filter((g) => !/^\d{4}-\d{2}-\d{2}$/.test(g.releaseDate)).length;
  }, [filteredGames]);

  function shiftCalendarMonth(delta: number) {
    let nextM = calMonth + delta;
    let nextY = calYear;
    if (nextM < 0) {
      nextM = 11;
      nextY--;
    } else if (nextM > 11) {
      nextM = 0;
      nextY++;
    }
    setCalMonth(nextM);
    setCalYear(nextY);
    setSelectedDateKey(null);
  }

  async function handleToggleVote(e: React.MouseEvent, slug: string) {
    e.stopPropagation();
    if (votingSlugs[slug]) return;

    setVotingSlugs((prev) => ({ ...prev, [slug]: true }));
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
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        {viewMode !== 'calendar' ? (
          <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
            {availableMonths.map((month) => {
              const active = selectedMonth === month;
              return (
                <button
                  key={month}
                  type="button"
                  onClick={() => setSelectedMonth(month)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                    active
                      ? 'bg-lg-blue text-lg-white shadow-[0_0_16px_rgba(0,136,206,0.35)]'
                      : 'border border-lg-border bg-lg-surface text-lg-silver hover:border-lg-bright hover:text-lg-white'
                  }`}
                >
                  {month === 'ALL' ? 'All Windows' : month}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2 text-xs text-lg-silver">
            <CalendarDays className="h-4 w-4 text-lg-sky" />
            <span>Click any highlighted date to inspect releases on the right.</span>
          </div>
        )}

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

      {/* Filter, View Mode & Search Toolbar */}
      <div className="mb-7 space-y-3 rounded-2xl border border-lg-border bg-lg-surface/80 p-3.5">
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
                  className={`rounded-lg px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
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

          {/* Sort + 3-Way View Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            {viewMode !== 'calendar' && (
              <>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSortMode('date')}
                    className={`rounded-lg px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                      sortMode === 'date'
                        ? 'bg-lg-blue text-lg-white'
                        : 'border border-lg-border bg-lg-charcoal/50 text-lg-muted hover:text-lg-white'
                    }`}
                  >
                    Date
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortMode('votes')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                      sortMode === 'votes'
                        ? 'bg-lg-blue text-lg-white'
                        : 'border border-lg-border bg-lg-charcoal/50 text-lg-muted hover:text-lg-white'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" />
                    Most Requested
                  </button>
                </div>

                <div className="h-5 w-px bg-lg-border" />
              </>
            )}

            <div className="inline-flex rounded-lg border border-lg-border bg-lg-black/60 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('compact')}
                title="Condensed list view"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition ${
                  viewMode === 'compact'
                    ? 'bg-lg-ocean text-lg-white'
                    : 'text-lg-muted hover:text-lg-white'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                Compact
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                title="Visual cards view"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition ${
                  viewMode === 'cards'
                    ? 'bg-lg-ocean text-lg-white'
                    : 'text-lg-muted hover:text-lg-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                title="Interactive calendar view"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition ${
                  viewMode === 'calendar'
                    ? 'bg-lg-ocean text-lg-white'
                    : 'text-lg-muted hover:text-lg-white'
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Calendar
              </button>
            </div>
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
                  {plat === 'ALL' ? 'All Platforms' : shortPlatformLabel(plat)}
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

      {/* INTERACTIVE SPLIT CALENDAR VIEW */}
      {viewMode === 'calendar' ? (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* LEFT: Month Grid */}
          <div className="rounded-2xl border border-lg-border bg-lg-surface/80 p-4 sm:p-5 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => shiftCalendarMonth(-1)}
                aria-label="Previous month"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-lg-border bg-lg-charcoal text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <div className="text-center">
                <h2 className="font-display text-2xl font-black uppercase tracking-wide text-lg-white">
                  {MONTH_NAMES[calMonth]} {calYear}
                </h2>
                <p className="text-xs text-lg-sky">
                  {currentMonthAllGames.length}{' '}
                  {currentMonthAllGames.length === 1 ? 'dated release' : 'dated releases'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => shiftCalendarMonth(1)}
                aria-label="Next month"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-lg-border bg-lg-charcoal text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Dynamic Month Jumpers (every month in active year with dated releases) */}
            <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto pb-1">
              {activeYearMonthsWithReleases.map(({ idx, count }) => {
                const active = calMonth === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      setCalMonth(idx);
                      setSelectedDateKey(null);
                    }}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider transition ${
                      active
                        ? 'bg-lg-blue text-lg-white'
                        : 'border border-lg-border bg-lg-black/40 text-lg-muted hover:text-lg-white'
                    }`}
                  >
                    {MONTH_NAMES[idx].slice(0, 3)}
                    {count > 0 && (
                      <span
                        className={`rounded px-1 text-[10px] ${
                          active ? 'bg-black/25 text-lg-white' : 'bg-white/5 text-lg-sky'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Weekday Headers */}
            <div className="mb-1.5 grid grid-cols-7 gap-1 text-center font-display text-[11px] font-bold uppercase tracking-wider text-lg-muted">
              {WEEKDAYS.map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
            </div>

            {/* Calendar Day Cells */}
            <div className="grid grid-cols-7 gap-1.5">
              {calendarDays.map((cell, idx) => {
                if (!cell.dateKey || !cell.dayNum) {
                  return <div key={`empty-${idx}`} className="h-16 rounded-xl bg-lg-black/20" />;
                }

                const dayGames = gamesByDate.get(cell.dateKey) || [];
                const hasGames = dayGames.length > 0;
                const hasCovering = dayGames.some((g) => g.coverageStatus === 'covering');
                const hasIndie = dayGames.some((g) => g.tier === 'indie');
                const isSelected = selectedDateKey === cell.dateKey;

                return (
                  <button
                    key={cell.dateKey}
                    type="button"
                    onClick={() => setSelectedDateKey(cell.dateKey)}
                    className={`relative flex h-16 flex-col items-start justify-between rounded-xl border p-2 text-left transition ${
                      isSelected
                        ? 'border-lg-sky bg-lg-blue/30 ring-1 ring-lg-sky/60'
                        : hasCovering
                          ? 'border-lg-blue/50 bg-lg-ocean/35 hover:border-lg-sky hover:bg-lg-ocean/50'
                          : hasGames
                            ? 'border-white/15 bg-lg-charcoal/80 hover:border-lg-bright'
                            : 'border-white/5 bg-lg-black/35 text-lg-muted hover:border-white/15'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between">
                      <span
                        className={`font-display text-sm font-bold ${
                          isSelected || hasGames ? 'text-lg-white' : 'text-lg-muted'
                        }`}
                      >
                        {cell.dayNum}
                      </span>
                      {dayGames.length > 1 && (
                        <span className="rounded bg-lg-black/70 px-1 font-display text-[10px] font-bold text-lg-sky">
                          {dayGames.length}
                        </span>
                      )}
                    </div>

                    {hasGames && (
                      <div className="flex items-center gap-1">
                        {hasCovering && (
                          <span className="h-2 w-2 rounded-full bg-lg-sky shadow-[0_0_6px_#7DC3E8]" />
                        )}
                        {hasIndie && <span className="h-2 w-2 rounded-full bg-amber-400" />}
                        {!hasCovering && !hasIndie && (
                          <span className="h-2 w-2 rounded-full bg-lg-silver" />
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Legend & Unscheduled Note */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3 text-[11px] text-lg-muted">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-lg-sky" /> Legacy Covering
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-amber-400" /> Rising Indie
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-lg-silver" /> Major Release
                </span>
              </div>

              {unscheduledCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('compact');
                    setSelectedMonth('TBA 2027');
                  }}
                  className="font-display font-bold uppercase tracking-wider text-lg-sky hover:underline"
                >
                  +{unscheduledCount} Q1–TBA Games →
                </button>
              )}
            </div>
          </div>

          {/* RIGHT: Selected Date Details Panel */}
          <div className="flex flex-col rounded-2xl border border-lg-border bg-lg-surface/80 p-4 sm:p-5 lg:col-span-5">
            <div className="mb-4 border-b border-lg-border pb-3">
              <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-lg-sky">
                {selectedDateKey ? 'Releases On' : 'Month Overview'}
              </p>
              <h3 className="mt-0.5 font-display text-2xl font-black uppercase tracking-wide text-lg-white">
                {selectedDateKey
                  ? formatReleaseDate(selectedDateKey)
                  : `${MONTH_NAMES[calMonth]} ${calYear}`}
              </h3>
            </div>

            {selectedDateKey && selectedDayGames.length > 0 ? (
              <div className="space-y-3">
                {selectedDayGames.map((game) => {
                  const isCovering = game.coverageStatus === 'covering';
                  return (
                    <div
                      key={game.slug}
                      onClick={() => setActiveSlug(game.slug)}
                      className={`group flex cursor-pointer flex-col gap-3 rounded-xl border p-3.5 transition ${
                        isCovering
                          ? 'border-lg-blue/50 border-l-[3px] border-l-lg-sky bg-lg-ocean/30 hover:bg-lg-ocean/45'
                          : 'border-lg-border bg-lg-charcoal/50 hover:border-lg-bright hover:bg-lg-charcoal/80'
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-lg-black">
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
                              className="h-full w-full object-contain p-2 opacity-20"
                            />
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h4 className="font-display text-lg font-black uppercase leading-tight tracking-wide text-lg-white group-hover:text-lg-sky">
                              {game.title}
                            </h4>
                            {isCovering && (
                              <span className="inline-flex items-center gap-1 rounded border border-lg-sky/40 bg-lg-blue/25 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-lg-sky">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Legacy Covering
                              </span>
                            )}
                            {game.tier === 'indie' && (
                              <span className="inline-flex items-center gap-0.5 rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                <Sparkles className="h-2.5 w-2.5" />
                                Indie
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-xs text-lg-muted">{game.genre}</p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            {game.platforms.map((plat) => (
                              <span
                                key={plat}
                                className={`rounded border px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${platformPillStyle(
                                  plat
                                )}`}
                              >
                                {shortPlatformLabel(plat)}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      {game.synopsis && (
                        <p className="line-clamp-2 text-xs text-lg-silver/85">{game.synopsis}</p>
                      )}

                      <div className="flex items-center justify-between border-t border-white/5 pt-2.5">
                        <button
                          type="button"
                          onClick={(e) => handleToggleVote(e, game.slug)}
                          disabled={Boolean(votingSlugs[game.slug])}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition ${
                            game.hasVoted
                              ? 'border-lg-sky bg-lg-blue text-lg-white'
                              : 'border-lg-border bg-lg-black/50 text-lg-silver hover:border-lg-sky hover:text-lg-white'
                          }`}
                        >
                          <Flame
                            className={`h-3 w-3 ${
                              game.hasVoted ? 'fill-lg-white text-lg-white' : 'text-amber-400'
                            }`}
                          />
                          {isCovering ? 'Hype' : 'Cover'}
                          <span className="rounded bg-black/30 px-1 text-[11px]">
                            {game.voteCount}
                          </span>
                        </button>

                        <span className="inline-flex items-center gap-1 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                          Open Dossier <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-1 flex-col justify-between gap-4">
                <p className="text-sm text-lg-muted">
                  No major releases scheduled for this exact date.
                </p>

                {currentMonthReleaseKeys.length > 0 && (
                  <div>
                    <p className="mb-2 font-display text-xs font-bold uppercase tracking-wider text-lg-sky">
                      Jump to a release day in {MONTH_NAMES[calMonth]}:
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {currentMonthReleaseKeys.map((dk) => (
                        <button
                          key={dk}
                          type="button"
                          onClick={() => setSelectedDateKey(dk)}
                          className="rounded-lg border border-lg-border bg-lg-charcoal px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider text-lg-white transition hover:border-lg-sky hover:text-lg-sky"
                        >
                          {formatReleaseDate(dk, true)} ({gamesByDate.get(dk)?.length || 0})
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : filteredGames.length === 0 ? (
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
        <div className="space-y-8">
          {groupedByMonth.map(({ month, items }) => (
            <section key={month}>
              <div className="mb-3 flex items-center justify-between border-b border-lg-border pb-2">
                <h2 className="font-display text-xl font-black uppercase tracking-wide text-lg-white sm:text-2xl">
                  {month}
                </h2>
                <span className="font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                  {items.length} {items.length === 1 ? 'Game' : 'Games'}
                </span>
              </div>

              {viewMode === 'compact' ? (
                /* CONDENSED SCHEDULE VIEW (Blue Tint + Refined Legacy Covering Badge) */
                <div className="divide-y divide-white/5 overflow-hidden rounded-xl border border-lg-border bg-lg-surface/70">
                  {items.map((game) => {
                    const countdown = getCountdownLabel(game.releaseDate);
                    const isCovering = game.coverageStatus === 'covering';
                    return (
                      <div
                        key={game.slug}
                        onClick={() => setActiveSlug(game.slug)}
                        className={`group flex cursor-pointer flex-wrap items-center gap-3 px-3 py-2.5 transition sm:flex-nowrap sm:px-4 ${
                          isCovering
                            ? 'border-l-[3px] border-l-lg-sky bg-lg-ocean/25 hover:bg-lg-ocean/40'
                            : 'border-l-[3px] border-l-transparent hover:bg-white/[0.04]'
                        }`}
                      >
                        {/* Mini 16:9 Art Thumbnail */}
                        <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black">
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
                              className="h-full w-full object-contain p-2 opacity-20"
                            />
                          )}
                        </div>

                        {/* Date Column */}
                        <div className="w-24 shrink-0">
                          <p className="font-display text-sm font-black uppercase leading-tight text-lg-white">
                            {formatReleaseDate(game.releaseDate, true)}
                          </p>
                          <p className="text-[11px] text-lg-sky">
                            {countdown || game.releaseMonth}
                          </p>
                        </div>

                        {/* Title + Badges + Genre */}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="truncate font-display text-base font-black uppercase tracking-wide text-lg-white transition group-hover:text-lg-sky sm:text-lg">
                              {game.title}
                            </h3>
                            {isCovering && (
                              <span className="inline-flex shrink-0 items-center gap-1 rounded border border-lg-sky/40 bg-lg-blue/25 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-lg-sky">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Legacy Covering
                              </span>
                            )}
                            {game.tier === 'indie' && (
                              <span className="inline-flex shrink-0 items-center gap-0.5 rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                <Sparkles className="h-2.5 w-2.5" />
                                Indie
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-lg-muted">
                            {game.genre}
                            {game.multiplayer ? ` · ${game.multiplayer}` : ''}
                          </p>
                        </div>

                        {/* Platform Pills */}
                        <div className="hidden flex-wrap justify-end gap-1 lg:flex lg:w-44">
                          {game.platforms.map((plat) => (
                            <span
                              key={plat}
                              className={`rounded border px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${platformPillStyle(
                                plat
                              )}`}
                            >
                              {shortPlatformLabel(plat)}
                            </span>
                          ))}
                        </div>

                        {/* Vote Button + Dossier Arrow */}
                        <div className="ml-auto flex shrink-0 items-center gap-2.5">
                          <button
                            type="button"
                            onClick={(e) => handleToggleVote(e, game.slug)}
                            disabled={Boolean(votingSlugs[game.slug])}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition ${
                              game.hasVoted
                                ? 'border-lg-sky bg-lg-blue text-lg-white'
                                : 'border-lg-border bg-lg-charcoal/80 text-lg-silver hover:border-lg-sky hover:text-lg-white'
                            }`}
                          >
                            <Flame
                              className={`h-3 w-3 ${
                                game.hasVoted ? 'fill-lg-white text-lg-white' : 'text-amber-400'
                              }`}
                            />
                            <span className="hidden sm:inline">
                              {isCovering ? 'Hype' : 'Cover'}
                            </span>
                            <span className="rounded bg-black/30 px-1 text-[11px]">
                              {game.voteCount}
                            </span>
                          </button>

                          <ArrowRight className="h-4 w-4 text-lg-muted transition group-hover:translate-x-0.5 group-hover:text-lg-sky" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* 4-COLUMN CARDS VIEW (Blue Tint + Refined Badge + No Double-Text Overlay) */
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {items.map((game) => {
                    const countdown = getCountdownLabel(game.releaseDate);
                    const isCovering = game.coverageStatus === 'covering';
                    const showLogo = shouldShowLogoOverlay(game);
                    return (
                      <article
                        key={game.slug}
                        onClick={() => setActiveSlug(game.slug)}
                        className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border transition duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(0,136,206,0.18)] ${
                          isCovering
                            ? 'border-lg-blue/60 bg-gradient-to-b from-lg-ocean/35 via-lg-surface to-lg-surface hover:border-lg-sky'
                            : 'border-lg-border bg-lg-surface hover:border-lg-bright/80'
                        }`}
                      >
                        <div className="relative h-36 w-full overflow-hidden bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black">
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
                              className="pointer-events-none absolute -right-4 top-1/2 h-32 w-32 -translate-y-1/2 opacity-[0.08]"
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-lg-surface via-lg-black/30 to-lg-black/15" />

                          {showLogo && (
                            <div className="absolute inset-0 flex items-center justify-center p-5">
                              <img
                                src={game.logoUrl}
                                alt={game.title}
                                className="max-h-16 max-w-[76%] object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.9)] transition duration-300 group-hover:scale-105"
                              />
                            </div>
                          )}

                          <span className="absolute left-2.5 top-2.5 rounded border border-white/15 bg-lg-black/85 px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-white backdrop-blur">
                            {formatReleaseDate(game.releaseDate, true)}
                            {countdown ? ` · ${countdown}` : ''}
                          </span>

                          {game.tier === 'indie' && (
                            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-0.5 rounded border border-amber-400/40 bg-amber-500/20 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-amber-300 backdrop-blur">
                              <Sparkles className="h-2.5 w-2.5" />
                              Indie
                            </span>
                          )}
                        </div>

                        <div className="flex flex-1 flex-col p-4">
                          {isCovering && (
                            <div className="mb-1.5">
                              <span className="inline-flex items-center gap-1 rounded border border-lg-sky/40 bg-lg-blue/25 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-lg-sky">
                                <CheckCircle2 className="h-2.5 w-2.5" />
                                Legacy Covering
                              </span>
                            </div>
                          )}

                          <h3 className="line-clamp-1 font-display text-lg font-black uppercase leading-tight tracking-wide text-lg-white transition group-hover:text-lg-sky">
                            {game.title}
                          </h3>
                          <p className="mt-0.5 truncate text-[11px] text-lg-sky/90">{game.genre}</p>
                          <p className="mt-1.5 line-clamp-2 text-xs text-lg-muted">{game.synopsis}</p>

                          <div className="mt-2.5 flex flex-wrap gap-1">
                            {game.platforms.map((plat) => (
                              <span
                                key={plat}
                                className={`rounded border px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider ${platformPillStyle(
                                  plat
                                )}`}
                              >
                                {shortPlatformLabel(plat)}
                              </span>
                            ))}
                          </div>

                          <div className="mt-auto flex items-center justify-between gap-2 border-t border-white/5 pt-3">
                            <button
                              type="button"
                              onClick={(e) => handleToggleVote(e, game.slug)}
                              disabled={Boolean(votingSlugs[game.slug])}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider transition ${
                                game.hasVoted
                                  ? 'border-lg-sky bg-lg-blue text-lg-white'
                                  : 'border-lg-border bg-lg-charcoal/80 text-lg-silver hover:border-lg-sky hover:text-lg-white'
                              }`}
                            >
                              <Flame
                                className={`h-3 w-3 ${
                                  game.hasVoted ? 'fill-lg-white text-lg-white' : 'text-amber-400'
                                }`}
                              />
                              {isCovering ? 'Hype' : 'Cover'}
                              <span className="rounded bg-black/30 px-1 text-[10px]">
                                {game.voteCount}
                              </span>
                            </button>

                            <span className="inline-flex items-center gap-1 font-display text-[11px] font-bold uppercase tracking-wider text-lg-sky">
                              Dossier <ArrowRight className="h-3 w-3" />
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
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
            <div className="relative h-56 shrink-0 overflow-hidden bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black">
              {activeGame.heroUrl ? (
                <img
                  src={activeGame.heroUrl}
                  alt={activeGame.title}
                  className="h-full w-full object-cover opacity-75"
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

                {shouldShowLogoOverlay(activeGame) ? (
                  <img
                    src={activeGame.logoUrl}
                    alt={activeGame.title}
                    className="max-h-16 max-w-xs object-contain drop-shadow-[0_4px_16px_rgba(0,0,0,0.9)]"
                  />
                ) : (
                  <h2 className="font-display text-3xl font-black uppercase tracking-wide text-lg-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                    {activeGame.title}
                  </h2>
                )}
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-6 p-6">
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

              <div>
                <h3 className="font-display text-xs font-bold uppercase tracking-[0.2em] text-lg-sky">
                  What It Is
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-lg-silver/90">
                  {activeGame.synopsis || `Upcoming release tracked on the Legacy Gaming Release Radar.`}
                </p>
              </div>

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
                        {shortPlatformLabel(plat)}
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
