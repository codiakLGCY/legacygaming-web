'use client';

import { useState } from 'react';
import { Mail, Handshake, CheckCircle2 } from 'lucide-react';
import { siteConfig } from '@/lib/siteConfig';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-10 border-b border-lg-border pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-lg-sky">
          <Handshake className="h-4 w-4" />
          PR, Sponsorships &amp; Community
        </div>
        <h1 className="mt-2 text-3xl font-extrabold text-white sm:text-4xl">
          Partners &amp; Contact
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-lg-muted">
          Reach out for review keys, early access coverage, brand integrations, or general
          inquiries.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Channel Snapshot */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-lg-border bg-lg-surface p-6">
            <h2 className="text-sm font-bold uppercase tracking-wider text-lg-sky">
              Legacy Gaming Snapshot
            </h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between border-b border-lg-border pb-2">
                <dt className="text-lg-muted">YouTube</dt>
                <dd className="font-bold text-white">560K+ Subs · 173M+ Views</dd>
              </div>
              <div className="flex justify-between border-b border-lg-border pb-2">
                <dt className="text-lg-muted">TikTok</dt>
                <dd className="font-bold text-white">54K+ Followers · 15M+ Annual Views</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-lg-muted">Direct Email</dt>
                <dd className="font-semibold text-lg-sky">{siteConfig.contactEmail}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Inquiry Form */}
        <div className="rounded-2xl border border-lg-border bg-lg-surface p-6 lg:col-span-7">
          {submitted ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-400" />
              <h2 className="mt-3 text-xl font-bold text-white">Message Ready!</h2>
              <p className="mt-2 max-w-md text-sm text-lg-muted">
                This is a Phase 1 preview form. In Phase 2 we’ll wire it to Resend + Discord so
                inquiries route straight to {siteConfig.contactEmail}.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-5 rounded-lg border border-lg-border px-4 py-2 text-xs font-semibold text-white hover:border-lg-blue"
              >
                Send Another
              </button>
            </div>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setSubmitted(true);
              }}
              className="space-y-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Name</label>
                  <input
                    required
                    type="text"
                    placeholder="Your name"
                    className="w-full rounded-lg border border-lg-border bg-lg-bg px-3.5 py-2.5 text-sm text-white placeholder-lg-muted outline-none focus:border-lg-blue"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-300">Email</label>
                  <input
                    required
                    type="email"
                    placeholder="you@studio.com"
                    className="w-full rounded-lg border border-lg-border bg-lg-bg px-3.5 py-2.5 text-sm text-white placeholder-lg-muted outline-none focus:border-lg-blue"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Inquiry Type
                </label>
                <select className="w-full rounded-lg border border-lg-border bg-lg-bg px-3.5 py-2.5 text-sm text-white outline-none focus:border-lg-blue">
                  <option>PR / Review Key &amp; Early Access</option>
                  <option>Brand Sponsorship / Partnership</option>
                  <option>General / Community</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Message</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Tell us about your game, campaign, or question..."
                  className="w-full rounded-lg border border-lg-border bg-lg-bg px-3.5 py-2.5 text-sm text-white placeholder-lg-muted outline-none focus:border-lg-blue"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-lg-blue px-5 py-2.5 text-sm font-bold text-white transition hover:bg-lg-blue/90"
              >
                <Mail className="h-4 w-4" /> Send Inquiry
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
