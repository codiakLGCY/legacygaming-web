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
    <section className="relative mb-8 overflow-hidden rounded-2xl border border-lg-blue/35 bg-gradient-to-br from-lg-navy via-lg-surface to-lg-black p-6 shadow-[0_12px_40px_rgba(0,34,53,0.45)] sm:p-8">
      {/* Subtle Tactical Grid Pattern */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            'linear-gradient(to right, #7DC3E8 1px, transparent 1px), linear-gradient(to bottom, #7DC3E8 1px, transparent 1px)',
          backgroundSize: '36px 36px'
        }}
      />

      {/* Ambient Legacy Blue Glow */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-lg-blue/20 blur-3xl" />

      {/* Confined Low-Opacity Legacy Gaming Icon Watermark */}
      <img
        src="/logo.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 top-1/2 h-60 w-60 -translate-y-1/2 select-none opacity-[0.07] sm:h-72 sm:w-72"
      />

      {/* Left Brand Accent Bar */}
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
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-lg-silver/85">
            {description}
          </p>
        </div>

        {badgeText && (
          <span className="rounded-lg border border-lg-sky/35 bg-lg-black/60 px-3.5 py-1.5 font-display text-sm font-bold uppercase tracking-wider text-lg-sky backdrop-blur">
            {badgeText}
          </span>
        )}
      </div>
    </section>
  );
}
