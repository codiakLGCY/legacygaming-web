'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useMemo } from 'react';
import { Search, Menu, X, Gamepad2, FileText } from 'lucide-react';
import { siteConfig } from '@/lib/siteConfig';
import { GAME_HUBS, ARTICLES } from '@/lib/content';

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { games: [], articles: [] };
    return {
      games: GAME_HUBS.filter(
        (g) => g.title.toLowerCase().includes(q) || g.genre.toLowerCase().includes(q)
      ).slice(0, 4),
      articles: ARTICLES.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          (a.gameTitle && a.gameTitle.toLowerCase().includes(q)) ||
          (a.eventTag && a.eventTag.toLowerCase().includes(q))
      ).slice(0, 5)
    };
  }, [query]);

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-lg-black/90 backdrop-blur-md">
      <div className="h-[3px] w-full bg-gradient-to-r from-lg-navy via-lg-blue to-lg-sky" />
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Official Logo Mark + Stacked Wordmark Lockup */}
        <Link href="/" className="group flex items-center gap-3">
          <img
            src="/logo.svg"
            alt="Legacy Gaming"
            className="h-10 w-10 drop-shadow-[0_0_12px_rgba(0,136,206,0.45)] transition-transform group-hover:scale-105"
          />
          <div className="flex flex-col leading-none">
            <span className="font-display text-2xl font-black uppercase tracking-[0.06em] text-lg-white">
              LEGACY
            </span>
            <span className="mt-0.5 font-display text-[11px] font-bold uppercase tracking-[0.38em] text-lg-sky">
              GAMING
            </span>
          </div>
        </Link>

        {/* Primary 4-Pillar Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {siteConfig.navLinks.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-4 py-1.5 font-display text-base font-bold uppercase tracking-wider transition-all ${
                  active
                    ? 'bg-lg-ocean/80 text-lg-white ring-1 ring-lg-sky/40'
                    : 'text-lg-silver/80 hover:bg-lg-charcoal/80 hover:text-lg-white'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 rounded-lg border border-lg-slate bg-lg-surface px-3.5 py-1.5 text-sm text-lg-muted transition hover:border-lg-bright hover:text-lg-white"
            aria-label="Search games and articles"
          >
            <Search className="h-4 w-4 text-lg-sky" />
            <span className="hidden sm:inline">Search games, guides...</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-lg-silver hover:bg-lg-charcoal md:hidden"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-lg-surface px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {siteConfig.navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 font-display text-lg font-bold uppercase tracking-wider text-lg-silver hover:bg-lg-charcoal hover:text-white"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      )}

      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/80 p-4 pt-20 backdrop-blur-sm"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-xl border border-lg-sky/30 bg-lg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-lg-border px-4 py-3">
              <Search className="h-5 w-5 text-lg-sky" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search a game (Fable, Aniimo) or topic..."
                className="w-full bg-transparent text-sm text-white placeholder-lg-muted outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded p-1 text-lg-muted hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-3">
              {!query.trim() ? (
                <p className="px-2 py-4 text-center text-xs text-lg-muted">
                  Type a game title, review, guide, or event (e.g., Fable, Steam Sale).
                </p>
              ) : results.games.length === 0 && results.articles.length === 0 ? (
                <p className="px-2 py-4 text-center text-xs text-lg-muted">
                  No matches found for &ldquo;{query}&rdquo;.
                </p>
              ) : (
                <div className="space-y-4">
                  {results.games.length > 0 && (
                    <div>
                      <p className="mb-1.5 px-2 font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                        Game Hubs
                      </p>
                      {results.games.map((game) => (
                        <Link
                          key={game.slug}
                          href={`/games/${game.slug}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery('');
                          }}
                          className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-white hover:bg-lg-charcoal"
                        >
                          <Gamepad2 className="h-4 w-4 text-lg-blue" />
                          <span className="font-display text-base font-bold uppercase tracking-wide">
                            {game.title}
                          </span>
                          <span className="ml-auto text-xs text-lg-muted">{game.genre}</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {results.articles.length > 0 && (
                    <div>
                      <p className="mb-1.5 px-2 font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                        Articles &amp; Videos
                      </p>
                      {results.articles.map((article) => (
                        <Link
                          key={article.slug}
                          href={`/articles/${article.slug}`}
                          onClick={() => {
                            setSearchOpen(false);
                            setQuery('');
                          }}
                          className="flex items-center gap-3 rounded-lg px-2.5 py-2 text-sm text-lg-silver hover:bg-lg-charcoal"
                        >
                          <FileText className="h-4 w-4 shrink-0 text-lg-muted" />
                          <span className="truncate">{article.title}</span>
                          <span className="ml-auto rounded bg-lg-ocean px-1.5 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-sky">
                            {article.category}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
