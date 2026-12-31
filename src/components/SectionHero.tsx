import type { ReactNode } from 'react';

interface SectionHeroProps {
  eyebrow: string;
  title: string;
  description: string;
  icon?: ReactNode;
  badgeText?: string;
}

export function SectionHero({
  eyebrow,
  title,
  description,
  icon,
  badgeText
}: SectionHeroProps) {
  return (
    <section className="relative mb-8 overflow-hidden rounded-2xl border border-lg-blue/30 bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black p-6 sm:p-8">
      <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-lg-blue/15 blur-3xl" />
      <div className="absolute left-0 top-0 h-full w-1.5 bg-gradient-to-b from-lg-sky via-lg-blue to-lg-ocean" />

      <div className="relative flex flex-wrap items-end justify-between gap-4 pl-2">
        <div>
          <div className="flex items-center gap-2 font-display text-xs font-bold uppercase tracking-[0.22em] text-lg-sky">
            {icon}
            <span>{eyebrow}</span>
          </div>
          <h1 className="mt-1.5 font-display text-4xl font-black uppercase tracking-wide text-lg-white sm:text-5xl">
            {title}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-lg-silver/80">
            {description}
          </p>
        </div>

        {badgeText && (
          <span className="rounded-lg border border-lg-sky/30 bg-lg-ocean/50 px-3.5 py-1.5 font-display text-sm font-bold uppercase tracking-wider text-lg-sky">
            {badgeText}
          </span>
        )}
      </div>
    </section>
  );
}
