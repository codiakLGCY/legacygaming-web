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
        {/* Brand Logo */}
        <Link href="/" className="flex shrink-0 items-center gap-2.5">
          <img
            src="/logo.svg"
            alt="Legacy Gaming"
            className="h-8 w-8 object-contain"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-xl font-black uppercase tracking-wider text-lg-white">
              Legacy
            </span>
            <span className="font-display text-[9px] font-bold uppercase tracking-[0.38em] text-lg-silver/80">
              Gaming
            </span>
          </div>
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
