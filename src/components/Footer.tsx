import Link from 'next/link';
import { siteConfig } from '@/lib/siteConfig';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-lg-border bg-lg-surface">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-3">
              <img src="/logo.svg" alt="Legacy Gaming" className="h-8 w-8" />
              <span className="text-base font-extrabold tracking-wider text-white">
                LEGACY GAMING
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-lg-muted">
              {siteConfig.tagline}
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href={siteConfig.socials.youtube}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-lg-border bg-lg-card px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-lg-blue hover:text-lg-sky"
              >
                YouTube
              </a>
              <a
                href={siteConfig.socials.tiktok}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-lg-border bg-lg-card px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-lg-blue hover:text-lg-sky"
              >
                TikTok
              </a>
              <a
                href={siteConfig.socials.discord}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg border border-lg-border bg-lg-card px-3.5 py-1.5 text-xs font-semibold text-white transition hover:border-lg-blue hover:text-lg-sky"
              >
                Discord
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-lg-sky">Explore</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {siteConfig.navLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-slate-300 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-lg-sky">Legacy</h3>
            <ul className="mt-3 space-y-2 text-sm">
              {siteConfig.footerLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-slate-300 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-lg-border pt-6 text-xs text-lg-muted">
          © {new Date().getFullYear()} Legacy Gaming. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
