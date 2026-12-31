import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, CheckCircle2, XCircle, Sparkles, Gamepad2 } from 'lucide-react';
import { getArticleBySlug } from '@/lib/content';

export default async function ArticlePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) notFound();

  return (
    <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={`/${article.category === 'review' ? 'reviews' : article.category === 'guide' ? 'guides' : 'news'}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-lg-muted transition hover:text-lg-sky"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to{' '}
          {article.category === 'review'
            ? 'Reviews'
            : article.category === 'guide'
              ? 'Guides'
              : 'News & Events'}
        </Link>

        {article.gameSlug && article.gameTitle && (
          <Link
            href={`/games/${article.gameSlug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3 py-1.5 text-xs font-semibold text-lg-sky transition hover:border-lg-blue"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            More {article.gameTitle} Coverage
          </Link>
        )}
      </div>

      {/* Article Header */}
      <header className="mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-lg-blue px-2.5 py-1 text-xs font-bold uppercase tracking-wider text-white">
            {article.category === 'news' ? 'News & Events' : article.category}
          </span>
          {article.eventTag && (
            <span className="rounded-md border border-lg-border bg-lg-surface px-2.5 py-1 text-xs font-semibold text-lg-sky">
              {article.eventTag}
            </span>
          )}
        </div>

        <h1 className="text-3xl font-extrabold leading-tight text-white sm:text-5xl">
          {article.title}
        </h1>
        <p className="mt-4 text-base text-slate-300 sm:text-lg">{article.excerpt}</p>

        <div className="mt-5 flex flex-wrap items-center gap-3 border-y border-lg-border py-3 text-xs text-lg-muted">
          <span>
            By <strong className="text-white">{article.author}</strong>
          </span>
          <span>·</span>
          <span>{article.publishedAt}</span>
          <span>·</span>
          <span>{article.readTime}</span>
        </div>
      </header>

      {/* Embedded Long-Form Video (omitted for Produced Shorts) */}
      {article.youtubeId && !article.isProducedShort ? (
        <div className="mb-8 overflow-hidden rounded-2xl border border-lg-border bg-black shadow-xl">
          <div className="aspect-video w-full">
            <iframe
              className="h-full w-full"
              src={`https://www.youtube.com/embed/${article.youtubeId}`}
              title={article.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      ) : (
        <div className="mb-8 overflow-hidden rounded-2xl border border-lg-border bg-lg-surface">
          <img src={article.thumbnail} alt={article.title} className="aspect-video w-full object-cover" />
        </div>
      )}

      {/* Signature Quick Review Verdict Block */}
      {article.quickReview && (
        <section className="mb-10 rounded-2xl border border-lg-blue/50 bg-gradient-to-br from-lg-surface to-lg-blue/10 p-6 shadow-lg">
          <div className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-lg-sky">
            <Sparkles className="h-4 w-4" />
            Quick Review — The Legacy Verdict
          </div>
          <p className="text-base font-medium leading-relaxed text-white">
            {article.quickReview.verdict}
          </p>

          <div className="mt-5 grid gap-4 border-t border-lg-border/80 pt-5 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-400">
                <CheckCircle2 className="h-4 w-4" /> Play It If...
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-300">
                {article.quickReview.playIf.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-400">
                <XCircle className="h-4 w-4" /> Skip It If...
              </h3>
              <ul className="space-y-1.5 text-sm text-slate-300">
                {article.quickReview.skipIf.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Written Article Body */}
      <div className="space-y-8">
        {article.sections.map((section) => (
          <section key={section.heading}>
            <h2 className="text-2xl font-extrabold text-white">{section.heading}</h2>
            <p className="mt-3 text-base leading-8 text-slate-300">{section.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
