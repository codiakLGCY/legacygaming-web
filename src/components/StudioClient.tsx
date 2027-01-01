'use client';

import Link from 'next/link';
import { useState, useMemo } from 'react';
import {
  Lock,
  LogOut,
  Sparkles,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Search,
  Pencil,
  Trash2,
  ExternalLink,
  Flame,
  Radar,
  FileText,
  RotateCcw,
  Save,
  X,
  Image as ImageIcon
} from 'lucide-react';
import type { RadarGame } from '@/lib/radar';

type StudioTab = 'queue' | 'live' | 'dismissed' | 'articles';

interface StudioClientProps {
  initialAuthenticated: boolean;
  initialGames: RadarGame[];
}

const PLATFORM_CHOICES = ['PC', 'PS5', 'Xbox Series X|S', 'Switch 2', 'Mobile'];

function normalizeEditorPlatforms(raw: string[]): string[] {
  const out = new Set<string>();
  for (const item of raw) {
    const p = item.toLowerCase();
    if (p.includes('pc') || p.includes('steam')) out.add('PC');
    else if (p.includes('ps5') || p.includes('playstation')) out.add('PS5');
    else if (p.includes('xbox')) out.add('Xbox Series X|S');
    else if (p.includes('switch')) out.add('Switch 2');
    else if (p.includes('mobile') || p.includes('ios') || p.includes('android')) out.add('Mobile');
  }
  return out.size > 0 ? Array.from(out) : ['PC'];
}

export function StudioClient({
  initialAuthenticated,
  initialGames
}: StudioClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [games, setGames] = useState<RadarGame[]>(initialGames);
  const [activeTab, setActiveTab] = useState<StudioTab>('queue');
  const [searchText, setSearchText] = useState('');
  const [liveFilter, setLiveFilter] = useState<'all' | 'covering' | 'indie' | 'no-art'>('all');
  const [busySlugs, setBusySlugs] = useState<Record<string, boolean>>({});
  const [sweeping, setSweeping] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Edit Drawer State
  const [editingGame, setEditingGame] = useState<RadarGame | null>(null);
  const [edTitle, setEdTitle] = useState('');
  const [edReleaseDate, setEdReleaseDate] = useState('');
  const [edGenre, setEdGenre] = useState('');
  const [edMulti, setEdMulti] = useState('');
  const [edPlatforms, setEdPlatforms] = useState<string[]>([]);
  const [edSynopsis, setEdSynopsis] = useState('');
  const [edStoreUrl, setEdStoreUrl] = useState('');
  const [edTrailerId, setEdTrailerId] = useState('');
  const [edHeroUrl, setEdHeroUrl] = useState('');
  const [edTier, setEdTier] = useState<'major' | 'indie'>('major');
  const [edCoverage, setEdCoverage] = useState<'covering' | 'open'>('open');
  const [savingEdit, setSavingEdit] = useState(false);

  function showToast(type: 'ok' | 'err', text: string) {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }

  async function loadGames() {
    const res = await fetch('/api/studio/radar', { cache: 'no-store' });
    const data = (await res.json()) as { ok?: boolean; games?: RadarGame[]; error?: string };
    if (data.ok && Array.isArray(data.games)) {
      setGames(data.games);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!password.trim() || loggingIn) return;
    setLoggingIn(true);
    setLoginError(null);

    try {
      const res = await fetch('/api/studio/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) {
        setLoginError(data.error || 'Incorrect password.');
      } else {
        setAuthenticated(true);
        setPassword('');
        await loadGames();
      }
    } catch {
      setLoginError('Network error — please try again.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch('/api/studio/auth', { method: 'DELETE' });
    setAuthenticated(false);
    setGames([]);
  }

  async function handleSteamSweep() {
    if (sweeping) return;
    setSweeping(true);
    try {
      const res = await fetch('/api/studio/radar/steam-sweep', { method: 'POST' });
      const data = (await res.json()) as {
        ok?: boolean;
        added?: number;
        skipped?: number;
        error?: string;
      };
      if (!data.ok) {
        showToast('err', data.error || 'Steam sweep failed.');
      } else {
        await loadGames();
        setActiveTab('queue');
        showToast(
          'ok',
          data.added && data.added > 0
            ? `Staged ${data.added} new Steam Popular Upcoming ${data.added === 1 ? 'game' : 'games'}.`
            : 'Steam sweep finished — no new un-tracked titles found.'
        );
      }
    } catch {
      showToast('err', 'Network error running Steam sweep.');
    } finally {
      setSweeping(false);
    }
  }

  async function quickPatchGame(
    slug: string,
    patch: Record<string, unknown>,
    successMsg?: string
  ) {
    setBusySlugs((prev) => ({ ...prev, [slug]: true }));
    try {
      const res = await fetch('/api/studio/radar', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, ...patch })
      });
      const data = (await res.json()) as { ok?: boolean; game?: RadarGame; error?: string };
      if (!data.ok || !data.game) {
        showToast('err', data.error || 'Could not update game.');
      } else {
        setGames((prev) => prev.map((g) => (g.slug === slug ? data.game! : g)));
        if (editingGame?.slug === slug) {
          setEditingGame(data.game);
          setEdHeroUrl(data.game.heroUrl || '');
        }
        if (successMsg) showToast('ok', successMsg);
      }
    } catch {
      showToast('err', 'Network error updating game.');
    } finally {
      setBusySlugs((prev) => ({ ...prev, [slug]: false }));
    }
  }

  async function handleDeleteGame(slug: string, title: string) {
    if (!window.confirm(`Permanently delete "${title}" from Release Radar?`)) return;
    setBusySlugs((prev) => ({ ...prev, [slug]: true }));
    try {
      const res = await fetch(`/api/studio/radar?slug=${encodeURIComponent(slug)}`, {
        method: 'DELETE'
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!data.ok) {
        showToast('err', data.error || 'Could not delete game.');
      } else {
        setGames((prev) => prev.filter((g) => g.slug !== slug));
        if (editingGame?.slug === slug) setEditingGame(null);
        showToast('ok', `Deleted ${title}.`);
      }
    } catch {
      showToast('err', 'Network error deleting game.');
    } finally {
      setBusySlugs((prev) => ({ ...prev, [slug]: false }));
    }
  }

  function openEditor(game: RadarGame) {
    setEditingGame(game);
    setEdTitle(game.title);
    setEdReleaseDate(game.releaseDate);
    setEdGenre(game.genre);
    setEdMulti(game.multiplayer);
    setEdPlatforms(normalizeEditorPlatforms(game.platforms));
    setEdSynopsis(game.synopsis);
    setEdStoreUrl(game.storeUrl || '');
    setEdTrailerId(game.trailerYoutubeId || '');
    setEdHeroUrl(game.heroUrl || '');
    setEdTier(game.tier);
    setEdCoverage(game.coverageStatus);
  }

  function toggleEditPlatform(plat: string) {
    setEdPlatforms((prev) =>
      prev.includes(plat) ? prev.filter((p) => p !== plat) : [...prev, plat]
    );
  }

  async function handleSaveEditor(e: React.FormEvent) {
    e.preventDefault();
    if (!editingGame || savingEdit) return;
    setSavingEdit(true);

    let cleanTrailer = edTrailerId.trim();
    const ytMatch = cleanTrailer.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
    if (ytMatch) cleanTrailer = ytMatch[1];

    try {
      const res = await fetch('/api/studio/radar', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slug: editingGame.slug,
          title: edTitle.trim(),
          releaseDate: edReleaseDate.trim(),
          genre: edGenre.trim(),
          multiplayer: edMulti.trim(),
          platforms: edPlatforms.length > 0 ? edPlatforms : ['PC'],
          synopsis: edSynopsis.trim(),
          storeUrl: edStoreUrl.trim(),
          trailerYoutubeId: cleanTrailer,
          heroUrl: edHeroUrl.trim(),
          tier: edTier,
          coverageStatus: edCoverage
        })
      });
      const data = (await res.json()) as { ok?: boolean; game?: RadarGame; error?: string };
      if (!data.ok || !data.game) {
        showToast('err', data.error || 'Failed to save changes.');
      } else {
        setGames((prev) => prev.map((g) => (g.slug === data.game!.slug ? data.game! : g)));
        setEditingGame(null);
        showToast('ok', `Saved changes to ${data.game.title}.`);
      }
    } catch {
      showToast('err', 'Network error saving changes.');
    } finally {
      setSavingEdit(false);
    }
  }

  const counts = useMemo(() => {
    let queue = 0;
    let live = 0;
    let dismissed = 0;
    let covering = 0;
    for (const g of games) {
      if (g.status === 'staged') queue++;
      else if (g.status === 'published') {
        live++;
        if (g.coverageStatus === 'covering') covering++;
      } else if (g.status === 'dismissed') dismissed++;
    }
    return { queue, live, dismissed, covering };
  }, [games]);

  const visibleGames = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return games.filter((g) => {
      if (activeTab === 'queue' && g.status !== 'staged') return false;
      if (activeTab === 'live' && g.status !== 'published') return false;
      if (activeTab === 'dismissed' && g.status !== 'dismissed') return false;

      if (activeTab === 'live') {
        if (liveFilter === 'covering' && g.coverageStatus !== 'covering') return false;
        if (liveFilter === 'indie' && g.tier !== 'indie') return false;
        if (liveFilter === 'no-art' && Boolean(g.heroUrl)) return false;
      }

      if (q) {
        const hay = `${g.title} ${g.genre} ${g.releaseDate} ${g.platforms.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [games, activeTab, searchText, liveFilter]);

  /* ---------------- LOGIN GATE ---------------- */
  if (!authenticated) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
        <div className="rounded-2xl border border-lg-blue/40 bg-lg-surface p-7 shadow-2xl">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-lg-sky/40 bg-lg-ocean/60 text-lg-sky">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-black uppercase tracking-wide text-lg-white">
                Legacy Studio
              </h1>
              <p className="text-xs text-lg-muted">Private team control room</p>
            </div>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                Password
              </label>
              <input
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-lg-border bg-lg-black/70 px-3.5 py-2.5 text-sm text-lg-white placeholder-lg-muted outline-none transition focus:border-lg-bright"
              />
            </div>

            {loginError && (
              <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-xl bg-lg-blue py-2.5 font-display text-sm font-bold uppercase tracking-wider text-lg-white transition hover:bg-lg-bright disabled:opacity-50"
            >
              {loggingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  /* ---------------- AUTHENTICATED STUDIO ---------------- */
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur ${
            toast.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-950/90 text-emerald-200'
              : 'border-rose-500/40 bg-rose-950/90 text-rose-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-lg-border pb-5">
        <div>
          <p className="font-display text-xs font-bold uppercase tracking-[0.22em] text-lg-sky">
            Private Admin Panel
          </p>
          <h1 className="font-display text-3xl font-black uppercase tracking-wide text-lg-white sm:text-4xl">
            Legacy Studio
          </h1>
          <p className="mt-1 text-xs text-lg-muted">
            {counts.live} live on Release Radar ({counts.covering} Legacy Covering) ·{' '}
            {counts.queue} awaiting review
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSteamSweep}
            disabled={sweeping}
            className="inline-flex items-center gap-1.5 rounded-xl border border-lg-sky/40 bg-lg-ocean/50 px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-white transition hover:bg-lg-blue disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${sweeping ? 'animate-spin' : ''}`} />
            {sweeping ? 'Scanning Steam...' : 'Pull Steam Upcoming'}
          </button>

          <Link
            href="/radar"
            className="inline-flex items-center gap-1.5 rounded-xl border border-lg-border bg-lg-surface px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
          >
            <Radar className="h-3.5 w-3.5 text-lg-sky" />
            View Public Radar
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-lg-border bg-lg-charcoal px-3 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-muted transition hover:border-rose-500/50 hover:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Top-Level Studio Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'queue', label: 'Staging Queue', count: counts.queue },
              { id: 'live', label: 'Live Radar', count: counts.live },
              { id: 'dismissed', label: 'Dismissed', count: counts.dismissed },
              { id: 'articles', label: 'Articles (Next)', count: null }
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 font-display text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'bg-lg-blue text-lg-white shadow-[0_0_16px_rgba(0,136,206,0.3)]'
                    : 'border border-lg-border bg-lg-surface text-lg-silver hover:border-lg-bright hover:text-lg-white'
                }`}
              >
                {tab.label}
                {tab.count !== null && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      active ? 'bg-black/30 text-lg-white' : 'bg-lg-black/60 text-lg-sky'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab !== 'articles' && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-lg-sky" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search titles, genres..."
              className="w-full rounded-xl border border-lg-border bg-lg-surface py-2 pl-8 pr-3 text-xs text-lg-white placeholder-lg-muted outline-none focus:border-lg-bright"
            />
          </div>
        )}
      </div>

      {/* Sub-filters for Live Radar Tab */}
      {activeTab === 'live' && (
        <div className="mb-5 flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All Live' },
              { id: 'covering', label: 'Legacy Covering' },
              { id: 'indie', label: 'Rising Indies' },
              { id: 'no-art', label: 'Missing Artwork' }
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setLiveFilter(f.id)}
              className={`rounded-lg px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider transition ${
                liveFilter === f.id
                  ? 'bg-lg-ocean text-lg-white ring-1 ring-lg-sky/50'
                  : 'border border-lg-border bg-lg-black/40 text-lg-muted hover:text-lg-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {/* ARTICLES PLACEHOLDER TAB */}
      {activeTab === 'articles' ? (
        <div className="rounded-2xl border border-lg-border bg-lg-surface/80 p-10 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-lg-sky/30 bg-lg-ocean/40 text-lg-sky">
            <FileText className="h-6 w-6" />
          </div>
          <h2 className="font-display text-2xl font-black uppercase tracking-wide text-lg-white">
            Automated Article Drafts — Ready for Phase 2B
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm text-lg-muted">
            Once we connect Trello, Google Drive, and Gemini, your auto-generated written reviews,
            Quick Review verdicts (Play It If / Skip It If), and guide checklists will appear right
            here for 1-click approval before going live.
          </p>
        </div>
      ) : visibleGames.length === 0 ? (
        <div className="rounded-2xl border border-lg-border bg-lg-surface/70 p-12 text-center">
          <p className="text-sm text-lg-muted">
            {activeTab === 'queue'
              ? 'Your Staging Queue is clear! Click "Pull Steam Upcoming" above to scan for new releases, or wait for reader nominations.'
              : 'No games match your current filter.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-white/5 overflow-hidden rounded-2xl border border-lg-border bg-lg-surface/80">
          {visibleGames.map((game) => {
            const busy = Boolean(busySlugs[game.slug]);
            const isCovering = game.coverageStatus === 'covering';
            return (
              <div
                key={game.slug}
                className={`flex flex-wrap items-center gap-3 px-4 py-3 transition lg:flex-nowrap ${
                  isCovering && activeTab === 'live'
                    ? 'border-l-[3px] border-l-lg-sky bg-lg-ocean/20'
                    : 'border-l-[3px] border-l-transparent'
                }`}
              >
                {/* Thumbnail */}
                <div className="h-12 w-20 shrink-0 overflow-hidden rounded-lg border border-white/10 bg-lg-black">
                  {game.heroUrl ? (
                    <img
                      src={game.heroUrl}
                      alt={game.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-lg-muted">
                      <ImageIcon className="h-4 w-4 opacity-50" />
                    </div>
                  )}
                </div>

                {/* Game Info */}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="truncate font-display text-lg font-black uppercase tracking-wide text-lg-white">
                      {game.title}
                    </h3>
                    {game.tier === 'indie' && (
                      <span className="inline-flex items-center gap-0.5 rounded border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        <Sparkles className="h-2.5 w-2.5" />
                        Indie
                      </span>
                    )}
                    {isCovering && activeTab === 'live' && (
                      <span className="inline-flex items-center gap-1 rounded border border-lg-sky/40 bg-lg-blue/25 px-1.5 py-0.5 font-display text-[10px] font-bold uppercase tracking-wider text-lg-sky">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        Covering
                      </span>
                    )}
                    <span className="inline-flex items-center gap-0.5 rounded bg-lg-black/50 px-1.5 py-0.5 font-display text-[10px] font-bold text-lg-silver">
                      <Flame className="h-2.5 w-2.5 text-amber-400" />
                      {game.voteCount}
                    </span>
                  </div>

                  <p className="truncate text-xs text-lg-muted">
                    <span className="font-semibold text-lg-sky">{game.releaseDate}</span> ·{' '}
                    {game.genre || 'Genre TBA'} · {game.platforms.join(', ')}
                  </p>
                  {activeTab === 'queue' && game.synopsis && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-lg-silver/80">{game.synopsis}</p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="ml-auto flex flex-wrap items-center gap-1.5">
                  {activeTab === 'queue' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          quickPatchGame(
                            game.slug,
                            { status: 'published', coverageStatus: 'covering' },
                            `Approved ${game.title} (Legacy Covering).`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-lg-blue px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-white transition hover:bg-lg-bright disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Approve (Covering)
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          quickPatchGame(
                            game.slug,
                            { status: 'published', coverageStatus: 'open' },
                            `Approved ${game.title} (Open for Votes).`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-lg-sky/40 bg-lg-ocean/40 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-sky transition hover:bg-lg-ocean hover:text-lg-white disabled:opacity-50"
                      >
                        Approve (Open)
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          quickPatchGame(
                            game.slug,
                            { status: 'dismissed' },
                            `Dismissed ${game.title}.`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-lg-border bg-lg-charcoal px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-muted transition hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Dismiss
                      </button>
                    </>
                  )}

                  {activeTab === 'live' && (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          quickPatchGame(
                            game.slug,
                            { coverageStatus: isCovering ? 'open' : 'covering' },
                            isCovering
                              ? `Removed Covering flag from ${game.title}.`
                              : `Marked ${game.title} as Legacy Covering.`
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${
                          isCovering
                            ? 'border-lg-sky bg-lg-blue/30 text-lg-sky hover:bg-lg-blue/50'
                            : 'border-lg-border bg-lg-charcoal text-lg-silver hover:border-lg-sky hover:text-lg-white'
                        }`}
                      >
                        {isCovering ? 'Covering ✓' : '+ Cover'}
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          quickPatchGame(
                            game.slug,
                            { tier: game.tier === 'indie' ? 'major' : 'indie' },
                            `Switched ${game.title} to ${
                              game.tier === 'indie' ? 'Major' : 'Rising Indie'
                            }.`
                          )
                        }
                        className={`rounded-lg border px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider transition disabled:opacity-50 ${
                          game.tier === 'indie'
                            ? 'border-amber-400/50 bg-amber-500/20 text-amber-300'
                            : 'border-lg-border bg-lg-charcoal text-lg-muted hover:text-lg-white'
                        }`}
                      >
                        {game.tier === 'indie' ? 'Indie ✓' : 'Indie'}
                      </button>
                    </>
                  )}

                  {activeTab === 'dismissed' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        quickPatchGame(
                          game.slug,
                          { status: 'staged' },
                          `Restored ${game.title} to Staging Queue.`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-lg-sky/40 bg-lg-ocean/40 px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-sky transition hover:bg-lg-blue hover:text-lg-white disabled:opacity-50"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Restore
                    </button>
                  )}

                  {/* Edit Button (all tabs) */}
                  <button
                    type="button"
                    onClick={() => openEditor(game)}
                    className="inline-flex items-center gap-1 rounded-lg border border-lg-border bg-lg-charcoal px-2.5 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
                  >
                    <Pencil className="h-3 w-3" />
                    Edit
                  </button>

                  {game.storeUrl && (
                    <a
                      href={game.storeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Open Store / Site"
                      className="rounded-lg border border-lg-border bg-lg-charcoal p-1.5 text-lg-muted transition hover:border-lg-bright hover:text-lg-white"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleDeleteGame(game.slug, game.title)}
                    title="Delete game"
                    className="rounded-lg border border-lg-border bg-lg-charcoal p-1.5 text-lg-muted transition hover:border-rose-500/50 hover:text-rose-300 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* INLINE GAME & ARTWORK EDITOR DRAWER */}
      {editingGame && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={() => setEditingGame(null)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-lg overflow-y-auto border-l border-lg-blue/40 bg-lg-bg p-6 shadow-2xl"
          >
            <div className="mb-5 flex shrink-0 items-center justify-between border-b border-lg-border pb-4">
              <div>
                <p className="font-display text-[11px] font-bold uppercase tracking-widest text-lg-sky">
                  Edit Radar Game
                </p>
                <h2 className="font-display text-2xl font-black uppercase tracking-wide text-lg-white">
                  {editingGame.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingGame(null)}
                className="rounded-lg p-1.5 text-lg-muted hover:bg-lg-surface hover:text-lg-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Live Artwork Preview (Locked full height with shrink-0) */}
            <div className="mb-5 shrink-0 overflow-hidden rounded-xl border border-lg-border bg-lg-black">
              <div className="relative h-36 w-full">
                {edHeroUrl ? (
                  <img
                    src={edHeroUrl}
                    alt={edTitle}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-xs text-lg-muted">
                    <ImageIcon className="h-5 w-5 opacity-50" />
                    <span>No artwork URL set</span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between border-t border-white/5 bg-lg-surface px-3 py-2">
                <span className="text-[11px] text-lg-muted">Live card &amp; dossier header</span>
                <button
                  type="button"
                  disabled={Boolean(busySlugs[editingGame.slug])}
                  onClick={() =>
                    quickPatchGame(
                      editingGame.slug,
                      { refreshArtwork: true, storeUrl: edStoreUrl.trim() },
                      `Refreshed artwork for ${editingGame.title}.`
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-lg-sky/40 bg-lg-ocean/40 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-wider text-lg-sky transition hover:bg-lg-blue hover:text-lg-white disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${busySlugs[editingGame.slug] ? 'animate-spin' : ''}`}
                  />
                  Re-Fetch Auto Art
                </button>
              </div>
            </div>

            <form onSubmit={handleSaveEditor} className="space-y-4">
              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Game Title
                </label>
                <input
                  type="text"
                  required
                  value={edTitle}
                  onChange={(e) => setEdTitle(e.target.value)}
                  className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                    Release Date / Window
                  </label>
                  <input
                    type="text"
                    value={edReleaseDate}
                    onChange={(e) => setEdReleaseDate(e.target.value)}
                    placeholder="2027-04-16 or Q3 2027"
                    className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                  />
                </div>

                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                    Genre
                  </label>
                  <input
                    type="text"
                    value={edGenre}
                    onChange={(e) => setEdGenre(e.target.value)}
                    className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                    Coverage Status
                  </label>
                  <select
                    value={edCoverage}
                    onChange={(e) =>
                      setEdCoverage(e.target.value === 'covering' ? 'covering' : 'open')
                    }
                    className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                  >
                    <option value="covering">Legacy Covering</option>
                    <option value="open">Open for Votes</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                    Release Tier
                  </label>
                  <select
                    value={edTier}
                    onChange={(e) => setEdTier(e.target.value === 'indie' ? 'indie' : 'major')}
                    className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                  >
                    <option value="major">Major Release</option>
                    <option value="indie">Rising Indie</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Platforms
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {PLATFORM_CHOICES.map((plat) => {
                    const active = edPlatforms.includes(plat);
                    return (
                      <button
                        key={plat}
                        type="button"
                        onClick={() => toggleEditPlatform(plat)}
                        className={`rounded-md border px-2.5 py-1 font-display text-xs font-bold uppercase tracking-wider transition ${
                          active
                            ? 'border-lg-sky bg-lg-blue text-lg-white'
                            : 'border-lg-border bg-lg-charcoal text-lg-muted hover:text-lg-white'
                        }`}
                      >
                        {plat === 'Xbox Series X|S' ? 'Xbox' : plat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Multiplayer / Mode
                </label>
                <input
                  type="text"
                  value={edMulti}
                  onChange={(e) => setEdMulti(e.target.value)}
                  placeholder="Single-Player, 4-Player Co-op, etc."
                  className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                />
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Custom Artwork URL (No-Code Override)
                </label>
                <input
                  type="url"
                  value={edHeroUrl}
                  onChange={(e) => setEdHeroUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                />
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Store / Official URL
                </label>
                <input
                  type="url"
                  value={edStoreUrl}
                  onChange={(e) => setEdStoreUrl(e.target.value)}
                  placeholder="https://store.steampowered.com/app/..."
                  className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                />
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  YouTube Trailer Link or ID
                </label>
                <input
                  type="text"
                  value={edTrailerId}
                  onChange={(e) => setEdTrailerId(e.target.value)}
                  placeholder="https://youtube.com/watch?v=... or 11-char ID"
                  className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                />
              </div>

              <div>
                <label className="mb-1 block font-display text-xs font-bold uppercase tracking-wider text-lg-silver">
                  Synopsis
                </label>
                <textarea
                  rows={3}
                  value={edSynopsis}
                  onChange={(e) => setEdSynopsis(e.target.value)}
                  className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-lg-border pt-4">
                <button
                  type="button"
                  onClick={() => setEditingGame(null)}
                  className="rounded-lg border border-lg-border px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-silver hover:text-lg-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-lg-blue px-4 py-2 font-display text-xs font-bold uppercase tracking-wider text-lg-white transition hover:bg-lg-bright disabled:opacity-50"
                >
                  <Save className="h-3.5 w-3.5" />
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}
    </div>
  );
}
