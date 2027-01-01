'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Search, Menu, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '/games', label: 'Games' },
  { href: '/radar', label: 'Release Radar' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/guides', label: 'Guides' },
  { href: '/news', label: 'News & Events' }
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setMobileOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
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

        {/* Desktop Search */}
        <form
          onSubmit={handleSearch}
          className="relative hidden w-56 lg:block"
        >
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-lg-muted" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search games, guides..."
            className="w-full rounded-lg border border-lg-border bg-lg-surface py-1.5 pl-8 pr-3 text-xs text-lg-white placeholder-lg-muted outline-none transition focus:border-lg-bright"
          />
        </form>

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
