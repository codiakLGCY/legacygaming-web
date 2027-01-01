'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Menu, X, Gamepad2, FileText } from 'lucide-react';
import type { GameHub, Article } from '@/lib/content';

const NAV_LINKS = [
  { href: '/games', label: 'Games' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/guides', label: 'Guides' },
  { href: '/news', label: 'News & Events' },
  { href: '/radar', label: 'Release Radar' }
];

interface NavbarProps {
  games?: GameHub[];
  articles?: Article[];
}

function LegacyFullLogo({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 1856.25 373.7"
      role="img"
      aria-label="Legacy Gaming"
      className={className}
    >
      <g>
        <path
          d="M519.91,337.19h19.53v16.06s-5.36,6.62-20.38,6.62-26.98-10.71-26.98-28.56,11.45-28.55,26.36-28.55c11.33,0,18.05,5.24,22.36,10.28l6.93-6.4c-2.73-2.84-10.71-12.6-29.29-12.6-20.58,0-36.86,14.7-36.86,37.27s16.28,37.49,36.96,37.49,29.4-10.4,30.77-11.76v-28.14h-29.4V337.19Z"
          fill="#fff"
        />
        <path
          d="M720.08,294.87l-29.5,72.67h10.7l7.46-18.9h31.08l7.45,18.9h11.34l-29.61-72.67H720.08ZM711.57,340.14l12.71-32.56,12.7,32.56H711.57Z"
          fill="#fff"
        />
        <polygon
          points="995.47 295.09 974.58 351.05 974.37 351.05 953.47 295.09 940.88 295.09 934.37 367.54 944.45 367.54 949.06 310.31 949.38 310.31 971.53 368.17 977.31 368.17 999.46 310.31 999.78 310.31 1004.5 367.54 1014.58 367.54 1007.97 295.09 995.47 295.09"
          fill="#fff"
        />
        <rect x="1228.7" y="295.09" width="10.19" height="72.45" fill="#fff" />
        <path
          d="M1514.01,333.52c0,9.55.1,18.48.1,18.48l-41.05-56.91h-10.71v72.45h10.08v-38.54c0-9.45-.21-19.21-.21-19.21l41.79,57.75h9.98v-72.45h-9.98V333.52Z"
          fill="#fff"
        />
        <path
          d="M1729.96,328.9v8.29h19.53v16.06s-5.36,6.62-20.37,6.62-26.99-10.71-26.99-28.56,11.45-28.55,26.36-28.55c11.33,0,18.05,5.24,22.36,10.28l6.93-6.4c-2.73-2.84-10.71-12.6-29.29-12.6-20.58,0-36.86,14.7-36.86,37.27s16.28,37.49,36.96,37.49,29.4-10.4,30.77-11.76v-28.14H1729.96Z"
          fill="#fff"
        />
        <path
          d="M604.01,257.42h-167.86V3.87h82.1v185.57h85.76V257.42Z"
          fill="#fff"
        />
        <path
          d="M1094.82,215.17c-20.07,18.37-49.26,46.3-116.77,46.3s-133.19-40.79-133.19-130.82S910.55.2,979.88.2s98.52,36.75,105.82,44.1l-54.74,45.93c-5.47-5.51-21.89-22.05-51.08-22.05s-52.19,22.05-52.19,62.47,22.99,62.47,52.19,62.47,34.66-9.19,34.66-9.19v-18.37h-38.31v-61.37h118.59V215.17Z"
          fill="#fff"
        />
        <path
          d="M1370.31,257.42h-89.41l-9.85-35.64h-71.88l-9.49,35.64h-85.76L1191.5,3.87h91.23L1370.31,257.42ZM1253.9,158.21l-18.61-67.98-18.61,67.98H1253.9Z"
          fill="#fff"
        />
        <path
          d="M1597.16,229.86c-9.12,9.19-34.67,31.97-89.4,31.97-74.81,0-135.02-46.3-135.02-130.81S1432.95.2,1507.76.2c56.56,0,83.93,23.88,83.93,23.88l-21.9,69.82s-25.54-22.04-56.56-22.04-57.65,18.37-57.65,58.05,28.46,56.96,57.65,56.96,49.26-12.13,60.21-23.15L1597.16,229.86Z"
          fill="#fff"
        />
        <path
          d="M1856.25,3.87l-87.57,154.34v99.21h-82.47v-99.21L1599,3.87h91.22l37.22,85.62,37.59-85.62H1856.25Z"
          fill="#fff"
        />
        <polygon
          points="634.72 257.26 816.5 256.86 816.5 188.81 634.74 188.61 634.72 257.26"
          fill="#01659d"
        />
        <polygon
          points="634.61 163.6 816.5 163.7 816.5 97.28 634.72 97.26 634.61 163.6"
          fill="#1188c9"
        />
        <polygon
          points="634.61 70.16 816.61 70.16 816.61 4.22 634.63 3.73 634.61 70.16"
          fill="#38a5dc"
        />
        <path
          d="M54.73,54.73c-72.97,72.97-72.97,191.27,0,264.24,72.96,72.97,191.27,72.97,264.24,0,72.97-72.97,72.97-191.27,0-264.24C246-18.24,127.69-18.24,54.73,54.73ZM62.39,62.39c68.73-68.74,180.18-68.74,248.92,0,68.74,68.74,68.74,180.19,0,248.92-68.74,68.74-180.19,68.74-248.92,0C-6.35,242.58-6.35,131.13,62.39,62.39Z"
          fill="#fafbfb"
        />
        <path
          d="M299.99,65.99l-71.64,71.64-35.57-35.57,29.23-29.23c-10.52-3.82-21.69-5.8-33.04-5.8-13.32,0-26.5,2.81-38.62,8.1l34.69,34.69v-.02s35.58,35.57,35.58,35.57h-.02s7.68,7.7,7.68,7.7l.02-.03,35.57,35.57-.02.02,34.72,34.72c9.93-22.69,10.74-48.43,2.25-71.7l-29.22,29.23-35.57-35.57,71.64-71.64c59.64,63.61,59.64,162.75,0,226.36L73.67,66.03C137.26,6.39,236.38,6.38,299.99,65.99Z"
          fill="#1188c9"
        />
        <path
          d="M73.7,307.71l71.65-71.64,35.56,35.56-29.22,29.23c10.51,3.83,21.69,5.81,33.03,5.81,13.33,0,26.51-2.81,38.63-8.1l-34.69-34.68v.02s-35.58-35.58-35.58-35.58h.02s-7.68-7.69-7.68-7.69l-.02.02-35.57-35.57.02-.02-34.73-34.72c-9.93,22.69-10.73,48.43-2.25,71.7l29.23-29.23,35.56,35.57-71.64,71.64c-59.63-63.6-59.64-162.71-.03-226.33l234,234.01C236.39,367.31,137.3,367.31,73.7,307.71Z"
          fill="#ededed"
        />
      </g>
    </svg>
  );
}

export function Navbar({ games = [], articles = [] }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q.length < 2) return { matchedGames: [], matchedArticles: [] };

    const matchedGames = games
      .filter((g) => g.title.toLowerCase().includes(q))
      .slice(0, 4);

    const matchedArticles = articles
      .filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.gameTitle && a.gameTitle.toLowerCase().includes(q))
      )
      .slice(0, 5);

    return { matchedGames, matchedArticles };
  }, [query, games, articles]);

  const hasDropdown =
    searchFocused &&
    query.trim().length >= 2 &&
    (searchResults.matchedGames.length > 0 || searchResults.matchedArticles.length > 0);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchFocused(false);
    setMobileOpen(false);
    if (searchResults.matchedGames.length > 0) {
      router.push(`/games/${searchResults.matchedGames[0].slug}`);
    } else if (searchResults.matchedArticles.length > 0) {
      router.push(`/articles/${searchResults.matchedArticles[0].slug}`);
    } else {
      router.push('/games');
    }
  }

  return (
    <header className="sticky top-0 z-40 border-b border-lg-border bg-lg-black/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo (Full Icon + Wordmark) */}
        <Link href="/" className="flex shrink-0 items-center transition hover:opacity-90">
          <LegacyFullLogo className="h-7 w-auto sm:h-8" />
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider transition ${
                  active
                    ? 'bg-lg-ocean text-lg-white ring-1 ring-lg-sky/40'
                    : 'text-lg-silver hover:bg-lg-surface hover:text-lg-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Instant Search */}
        <div ref={searchWrapRef} className="relative hidden w-60 lg:block">
          <form onSubmit={handleSearch} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-lg-muted" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games, guides..."
              className="w-full rounded-lg border border-lg-border bg-lg-surface py-1.5 pl-8 pr-3 text-xs text-lg-white placeholder-lg-muted outline-none transition focus:border-lg-bright"
            />
          </form>

          {hasDropdown && (
            <div className="absolute right-0 top-full z-50 mt-2 w-80 overflow-hidden rounded-xl border border-lg-blue/40 bg-lg-surface shadow-2xl">
              {searchResults.matchedGames.length > 0 && (
                <div className="border-b border-white/5 p-2">
                  <p className="px-2 py-1 font-display text-[10px] font-bold uppercase tracking-widest text-lg-sky">
                    Game Hubs
                  </p>
                  {searchResults.matchedGames.map((g) => (
                    <Link
                      key={g.slug}
                      href={`/games/${g.slug}`}
                      onClick={() => {
                        setSearchFocused(false);
                        setQuery('');
                      }}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-lg-white transition hover:bg-lg-ocean/50"
                    >
                      {g.iconUrl ? (
                        <img
                          src={g.iconUrl}
                          alt=""
                          className="h-5 w-5 shrink-0 rounded object-contain"
                        />
                      ) : (
                        <Gamepad2 className="h-4 w-4 shrink-0 text-lg-sky" />
                      )}
                      <span className="truncate font-display font-bold uppercase tracking-wide">
                        {g.title}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {searchResults.matchedArticles.length > 0 && (
                <div className="p-2">
                  <p className="px-2 py-1 font-display text-[10px] font-bold uppercase tracking-widest text-lg-sky">
                    Coverage
                  </p>
                  {searchResults.matchedArticles.map((a) => (
                    <Link
                      key={a.slug}
                      href={`/articles/${a.slug}`}
                      onClick={() => {
                        setSearchFocused(false);
                        setQuery('');
                      }}
                      className="flex items-start gap-2 rounded-lg px-2 py-1.5 text-xs text-lg-silver transition hover:bg-lg-ocean/50 hover:text-lg-white"
                    >
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lg-muted" />
                      <span className="line-clamp-2">{a.title}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Mobile Menu Button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg border border-lg-border bg-lg-surface p-2 text-lg-silver transition hover:border-lg-bright hover:text-lg-white md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown */}
      {mobileOpen && (
        <div className="border-t border-lg-border bg-lg-black/95 px-4 pb-4 pt-3 md:hidden">
          <form onSubmit={handleSearch} className="relative mb-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-lg-muted" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games, guides..."
              className="w-full rounded-lg border border-lg-border bg-lg-surface py-2 pl-9 pr-3 text-sm text-lg-white placeholder-lg-muted outline-none focus:border-lg-bright"
            />
          </form>

          <nav className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active =
                pathname === link.href || pathname.startsWith(`${link.href}/`);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-lg px-3 py-2 font-display text-sm font-bold uppercase tracking-wider transition ${
                    active
                      ? 'bg-lg-ocean text-lg-white ring-1 ring-lg-sky/40'
                      : 'text-lg-silver hover:bg-lg-surface hover:text-lg-white'
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
