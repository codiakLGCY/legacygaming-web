'use client';

import Link from 'next/link';
import { useState, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Save,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Eye,
  Columns,
  Pencil,
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Image as ImageIcon,
  Camera,
  Video,
  Plus,
  Trash2,
  ExternalLink,
  Search,
  Globe,
  Loader2,
  Check
} from 'lucide-react';
import type {
  ArticleCategory,
  ArticleFaqItem,
  ArticleStatus,
  ReviewVerdictBox,
  StudioArticle
} from '@/lib/articles';

type EditorViewMode = 'write' | 'split' | 'preview';

interface ArticleEditorClientProps {
  initialArticle: StudioArticle;
}

function extractYoutubeId(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) return clean;
  const match = clean.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/i);
  return match ? match[1] : clean;
}

function countWords(text: string): number {
  const clean = text.trim();
  if (!clean) return 0;
  return clean.split(/\s+/).length;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={idx} className="font-semibold text-lg-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return (
        <em key={idx} className="italic text-lg-silver">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-lg-black/80 px-1.5 py-0.5 font-mono text-xs text-lg-sky"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function MarkdownPreview({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i++;
      continue;
    }

    // Image: ![alt](url)
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (imgMatch) {
      blocks.push(
        <figure
          key={`img-${i}`}
          className="my-5 overflow-hidden rounded-xl border border-lg-border bg-lg-black/60"
        >
          <img src={imgMatch[2]} alt={imgMatch[1]} className="w-full object-cover" />
          {imgMatch[1] && (
            <figcaption className="border-t border-white/5 px-3 py-2 text-xs italic text-lg-muted">
              {imgMatch[1]}
            </figcaption>
          )}
        </figure>
      );
      i++;
      continue;
    }

    // H2
    if (line.startsWith('## ')) {
      blocks.push(
        <h2
          key={`h2-${i}`}
          className="mt-7 mb-3 border-b border-lg-border/70 pb-1.5 font-display text-2xl font-black uppercase tracking-wide text-lg-white"
        >
          {line.slice(3)}
        </h2>
      );
      i++;
      continue;
    }

    // H3
    if (line.startsWith('### ')) {
      blocks.push(
        <h3
          key={`h3-${i}`}
          className="mt-5 mb-2 font-display text-lg font-bold uppercase tracking-wide text-lg-sky"
        >
          {line.slice(4)}
        </h3>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={`bq-${i}`}
          className="my-4 border-l-4 border-lg-sky bg-lg-ocean/20 px-4 py-3 text-sm italic text-lg-silver"
        >
          {renderInlineMarkdown(quoteLines.join(' '))}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`ul-${i}`} className="my-3 list-disc space-y-1.5 pl-6 text-sm text-lg-silver">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`ol-${i}`} className="my-3 list-decimal space-y-1.5 pl-6 text-sm text-lg-silver">
          {items.map((item, idx) => (
            <li key={idx}>{renderInlineMarkdown(item)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('![') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={`p-${i}`} className="my-3 text-sm leading-relaxed text-lg-silver">
        {renderInlineMarkdown(paraLines.join(' '))}
      </p>
    );
  }

  return <div>{blocks}</div>;
}

export function ArticleEditorClient({ initialArticle }: ArticleEditorClientProps) {
  const [article, setArticle] = useState<StudioArticle>(initialArticle);
  const [viewMode, setViewMode] = useState<EditorViewMode>('split');

  // Editable Fields
  const [title, setTitle] = useState(initialArticle.title);
  const [slug, setSlug] = useState(initialArticle.slug);
  const [gameTitle, setGameTitle] = useState(initialArticle.gameTitle);
  const [category, setCategory] = useState<ArticleCategory>(initialArticle.category);
  const [status, setStatus] = useState<ArticleStatus>(initialArticle.status);
  const [authorName, setAuthorName] = useState(initialArticle.authorName || 'Legacy Gaming');
  const [summary, setSummary] = useState(initialArticle.summary);
  const [seoDescription, setSeoDescription] = useState(initialArticle.seoDescription);
  const [quickAnswer, setQuickAnswer] = useState(initialArticle.quickAnswer || '');
  const [contentMarkdown, setContentMarkdown] = useState(initialArticle.contentMarkdown);
  const [heroUrl, setHeroUrl] = useState(initialArticle.heroUrl || '');
  const [youtubeId, setYoutubeId] = useState(initialArticle.youtubeId || '');
  const [tagsText, setTagsText] = useState(initialArticle.tags.join(', '));
  const [faqs, setFaqs] = useState<ArticleFaqItem[]>(initialArticle.faqs || []);
  const [verdictBox, setVerdictBox] = useState<ReviewVerdictBox>(
    initialArticle.verdictBox || {
      verdict: '',
      playIf: [''],
      skipIf: [''],
      pros: [''],
      cons: ['']
    }
  );

  // Video Still Insertion State
  const [stillUrls, setStillUrls] = useState<Record<number, string>>({});
  const [insertedStills, setInsertedStills] = useState<Record<number, boolean>>({});

  // UI Status
  const [saving, setSaving] = useState(false);
  const [generatingAeo, setGeneratingAeo] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  function showToast(type: 'ok' | 'err', text: string) {
    setToast({ type, text });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }

  function markDirty() {
    if (!dirty) setDirty(true);
  }

  // Formatting Toolbar Helper
  function applyFormat(
    prefix: string,
    suffix = '',
    placeholder = 'text',
    blockLevel = false
  ) {
    const el = textareaRef.current;
    if (!el) return;

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = contentMarkdown.slice(start, end) || placeholder;
    const before = contentMarkdown.slice(0, start);
    const after = contentMarkdown.slice(end);

    const lead = blockLevel && before.length > 0 && !before.endsWith('\n\n') ? '\n\n' : '';
    const nextText = `${before}${lead}${prefix}${selected}${suffix}${after}`;

    setContentMarkdown(nextText);
    markDirty();

    window.requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + lead.length + prefix.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  }

  function handleInsertCustomImage() {
    const url = window.prompt('Paste the image URL to insert at your cursor:');
    if (!url || !url.trim()) return;
    const caption = window.prompt('Optional image caption (used as alt text):') || 'Gameplay screenshot';
    applyFormat(`![${caption.trim()}](${url.trim()})`, '\n', '', true);
  }

  function handleInsertSuggestedStill(index: number) {
    const vm = article.visualMoments[index];
    const url = (stillUrls[index] || '').trim();
    if (!vm || !url) {
      showToast('err', 'Paste an image URL for this still first.');
      return;
    }

    const imageBlock = `\n\n![${vm.caption}](${url})\n`;
    const targetHeading = vm.section.trim().toLowerCase();
    const lines = contentMarkdown.split('\n');

    let insertAfterLine = -1;
    for (let i = 0; i < lines.length; i++) {
      const cleanLine = lines[i].replace(/^#+\s*/, '').trim().toLowerCase();
      if (cleanLine === targetHeading || (targetHeading && cleanLine.includes(targetHeading))) {
        insertAfterLine = i;
        break;
      }
    }

    let nextMarkdown = contentMarkdown;
    if (insertAfterLine >= 0) {
      lines.splice(insertAfterLine + 1, 0, '', `![${vm.caption}](${url})`, '');
      nextMarkdown = lines.join('\n');
    } else {
      nextMarkdown = contentMarkdown + imageBlock;
    }

    setContentMarkdown(nextMarkdown);
    setInsertedStills((prev) => ({ ...prev, [index]: true }));
    markDirty();
    showToast('ok', `Inserted still into "${vm.section}".`);
  }

  async function handleGenerateAeoPack() {
    if (generatingAeo) return;
    setGeneratingAeo(true);
    try {
      const res = await fetch('/api/studio/articles/aeo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          gameTitle,
          category,
          contentMarkdown
        })
      });
      const data = (await res.json()) as {
        ok?: boolean;
        aeo?: {
          seoDescription: string;
          quickAnswer: string;
          faqs: ArticleFaqItem[];
          tags: string[];
        };
        error?: string;
      };

      if (!data.ok || !data.aeo) {
        showToast('err', data.error || 'Could not generate AEO pack.');
      } else {
        if (data.aeo.quickAnswer) setQuickAnswer(data.aeo.quickAnswer);
        if (data.aeo.seoDescription) setSeoDescription(data.aeo.seoDescription);
        if (data.aeo.faqs.length > 0) setFaqs(data.aeo.faqs);
        if (data.aeo.tags.length > 0) setTagsText(data.aeo.tags.join(', '));
        markDirty();
        showToast('ok', 'Generated Quick Answer, FAQs, Meta Description & Tags! Click Save to keep.');
      }
    } catch {
      showToast('err', 'Network error generating AEO pack.');
    } finally {
      setGeneratingAeo(false);
    }
  }

  async function handleSave(nextStatus?: ArticleStatus) {
    if (saving) return;
    setSaving(true);

    const cleanYt = extractYoutubeId(youtubeId);
    const targetStatus = nextStatus || status;
    const cleanedFaqs = faqs
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question && f.answer);

    const cleanedVerdict: ReviewVerdictBox | null =
      category === 'review' && verdictBox.verdict.trim()
        ? {
            verdict: verdictBox.verdict.trim(),
            playIf: verdictBox.playIf.map((s) => s.trim()).filter(Boolean),
            skipIf: verdictBox.skipIf.map((s) => s.trim()).filter(Boolean),
            pros: verdictBox.pros.map((s) => s.trim()).filter(Boolean),
            cons: verdictBox.cons.map((s) => s.trim()).filter(Boolean)
          }
        : null;

    try {
      const res = await fetch('/api/studio/articles', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: article.id,
          slug: slug.trim(),
          title: title.trim(),
          gameTitle: gameTitle.trim(),
          category,
          status: targetStatus,
          authorName: authorName.trim() || 'Legacy Gaming',
          summary: summary.trim(),
          seoDescription: seoDescription.trim(),
          quickAnswer: quickAnswer.trim(),
          contentMarkdown,
          verdictBox: cleanedVerdict,
          faqs: cleanedFaqs,
          heroUrl: heroUrl.trim(),
          youtubeId: cleanYt,
          tags: tagsText
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        })
      });

      const data = (await res.json()) as {
        ok?: boolean;
        article?: StudioArticle;
        error?: string;
      };

      if (!data.ok || !data.article) {
        showToast('err', data.error || 'Failed to save article.');
      } else {
        setArticle(data.article);
        setSlug(data.article.slug);
        setStatus(data.article.status);
        setYoutubeId(data.article.youtubeId || '');
        setDirty(false);
        showToast(
          'ok',
          targetStatus === 'published' && nextStatus === 'published'
            ? 'Article published!'
            : 'All changes saved.'
        );
      }
    } catch {
      showToast('err', 'Network error saving article.');
    } finally {
      setSaving(false);
    }
  }

  // Live SEO & AEO Scorecard
  const scorecard = useMemo(() => {
    const titleLen = title.trim().length;
    const metaLen = seoDescription.trim().length;
    const qaWords = countWords(quickAnswer);
    const bodyWords = countWords(contentMarkdown);
    const h2Count = (contentMarkdown.match(/^##\s+/gm) || []).length;
    const validFaqCount = faqs.filter((f) => f.question.trim() && f.answer.trim()).length;
    const hasHero = Boolean(heroUrl.trim());
    const hasVideo = Boolean(extractYoutubeId(youtubeId));

    const checks = [
      {
        label: `Headline length (${titleLen} chars · aim 40–70)`,
        pass: titleLen >= 35 && titleLen <= 75,
        weight: 12
      },
      {
        label: `SEO meta description (${metaLen} chars · aim 120–160)`,
        pass: metaLen >= 110 && metaLen <= 165,
        weight: 12
      },
      {
        label: `AEO Quick Answer (${qaWords} words · aim 40–75)`,
        pass: qaWords >= 35 && qaWords <= 85,
        weight: 22
      },
      {
        label: `Search-matched FAQs (${validFaqCount} · aim 3+)`,
        pass: validFaqCount >= 3,
        weight: 20
      },
      {
        label: `Structured H2 sections (${h2Count} found)`,
        pass: h2Count >= 2,
        weight: 10
      },
      {
        label: `Hero artwork set`,
        pass: hasHero,
        weight: 12
      },
      {
        label: `YouTube video linked (VideoObject schema)`,
        pass: hasVideo,
        weight: 12
      }
    ];

    const score = checks.reduce((sum, c) => sum + (c.pass ? c.weight : 0), 0);
    return { score, checks, bodyWords, qaWords, titleLen, metaLen };
  }, [title, seoDescription, quickAnswer, contentMarkdown, faqs, heroUrl, youtubeId]);

  const cleanYtPreview = extractYoutubeId(youtubeId);
  const ytWatchUrl = cleanYtPreview
    ? 'https://' + 'www.youtube.com' + '/watch?v=' + cleanYtPreview
    : '';

  return (
    <div className="min-h-screen bg-lg-bg pb-16">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-3 text-xs font-medium shadow-2xl backdrop-blur ${
            toast.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-950/95 text-emerald-200'
              : 'border-rose-500/40 bg-rose-950/95 text-rose-200'
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Sticky Top Editor Header */}
      <div className="sticky top-0 z-30 border-b border-lg-border bg-lg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/studio"
              className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Studio
            </Link>

            <span
              className={`rounded-md border px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider ${
                status === 'published'
                  ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              {status}
            </span>

            <span className="hidden text-xs text-lg-muted sm:inline">
              {scorecard.bodyWords} words · SEO/AEO {scorecard.score}/100
              {dirty ? ' · Unsaved changes' : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {article.googleDocUrl && (
              <a
                href={article.googleDocUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-lg-border bg-lg-surface px-3 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-silver transition hover:border-lg-bright hover:text-lg-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Source Script
              </a>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-lg-sky/40 bg-lg-ocean/50 px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-white transition hover:bg-lg-ocean disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : 'Save Draft'}
            </button>

            {status !== 'published' ? (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('published')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-lg-blue px-4 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-lg-white shadow-[0_0_14px_rgba(0,136,206,0.35)] transition hover:bg-lg-bright disabled:opacity-50"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Save &amp; Publish
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3.5 py-1.5 font-display text-xs font-bold uppercase tracking-wider text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-50"
              >
                Unpublish
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main 2-Column Workspace */}
      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 pt-6 sm:px-6 lg:grid-cols-12">
        {/* LEFT / MAIN WRITING COLUMN (8 cols) */}
        <div className="space-y-5 lg:col-span-8">
          {/* Headline & Deck */}
          <div className="rounded-2xl border border-lg-border bg-lg-surface/80 p-5">
            <label className="mb-1.5 block font-display text-[11px] font-bold uppercase tracking-widest text-lg-sky">
              Article Headline (H1)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                markDirty();
              }}
              placeholder="Write a sharp, search-friendly headline..."
              className="w-full rounded-xl border border-lg-border bg-lg-black/60 px-4 py-3 font-display text-2xl font-black uppercase tracking-wide text-lg-white outline-none focus:border-lg-bright"
            />

            <div className="mt-4">
              <label className="mb-1.5 block font-display text-[11px] font-bold uppercase tracking-widest text-lg-silver">
                Article Deck / Card Summary
              </label>
              <textarea
                rows={2}
                value={summary}
                onChange={(e) => {
                  setSummary(e.target.value);
                  markDirty();
                }}
                placeholder="2-sentence hook shown on article cards and at the top of the page..."
                className="w-full rounded-xl border border-lg-border bg-lg-black/60 px-3.5 py-2.5 text-sm text-lg-white outline-none focus:border-lg-bright"
              />
            </div>
          </div>

          {/* AEO Quick Answer Block */}
          <div className="rounded-2xl border border-lg-sky/40 bg-lg-ocean/15 p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                  <Sparkles className="h-3.5 w-3.5" />
                  AEO Quick Answer Box (Top of Article)
                </p>
                <p className="text-xs text-lg-muted">
                  45–65 words that directly answer the reader&apos;s question—built for Google AI
                  Overviews, ChatGPT, and Perplexity citations.
                </p>
              </div>
              <span
                className={`rounded-md px-2 py-0.5 font-display text-[11px] font-bold ${
                  scorecard.qaWords >= 35 && scorecard.qaWords <= 85
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {scorecard.qaWords} words
              </span>
            </div>

            <textarea
              rows={3}
              value={quickAnswer}
              onChange={(e) => {
                setQuickAnswer(e.target.value);
                markDirty();
              }}
              placeholder="Click 'Generate AEO Pack' in the right sidebar to auto-write this from your article, or type a direct 2–3 sentence answer here..."
              className="w-full rounded-xl border border-lg-sky/30 bg-lg-black/60 px-3.5 py-2.5 text-sm leading-relaxed text-lg-white outline-none focus:border-lg-sky"
            />
          </div>

          {/* Body Editor with Toolbar + Write/Split/Preview */}
          <div className="overflow-hidden rounded-2xl border border-lg-border bg-lg-surface/80">
            {/* Toolbar Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-lg-border bg-lg-black/50 px-3.5 py-2.5">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  title="Heading 2"
                  onClick={() => applyFormat('## ', '', 'Section Title', true)}
                  className="rounded-lg p-1.5 text-lg-silver hover:bg-lg-surface hover:text-lg-white"
                >
                  <Heading2 className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Heading 3"
                  onClick={() => applyFormat('### ', '', 'Subheading', true)}
                  className="rounded-lg p-1.5 text-lg-silver hover:bg-lg-surface hover:text-lg-white"
                >
                  <Heading3 className="h-4 w-4" />
                </button>
                <span className="mx-1 h-4 w-px bg-lg-border" />
                <button
                  type="button"
                  title="Bold"
                  onClick={() => applyFormat('**', '**', 'bold text')}
                  className="rounded-lg p-1.5 text-lg-silver hover:bg-lg-surface hover:text-lg-white"
                >
                  <Bold className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Italic"
                  onClick={() => applyFormat('*', '*', 'italic text')}
                  className="rounded-lg p-1.5 text-lg-silver hover:bg-lg-surface hover:text-lg-white"
                >
                  <Italic className="h-4 w-4" />
                </button>
                <span className="mx-1 h-4 w-px bg-lg-border" />
                <button
                  type="button"
                  title="Bullet List"
                  onClick={() => applyFormat('- ', '', 'List item', true)}
                  className="rounded-lg p-1.5 text-lg-silver hover:bg-lg-surface hover:text-lg-white"
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Numbered List"
                  onClick={() => applyFormat('1. ', '', 'First step', true)}
                  className="rounded-lg p-1.5 text-lg-silver hover:bg-lg-surface hover:text-lg-white"
                >
                  <ListOrdered className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Callout / Quote"
                  onClick={() => applyFormat('> ', '', 'Pro tip or key callout...', true)}
                  className="rounded-lg p-1.5 text-lg-silver hover:bg-lg-surface hover:text-lg-white"
                >
                  <Quote className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  title="Insert Image URL"
                  onClick={handleInsertCustomImage}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-lg-sky hover:bg-lg-surface"
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Image
                </button>
              </div>

              {/* View Mode Switcher */}
              <div className="flex items-center rounded-lg border border-lg-border bg-lg-bg p-0.5">
                {(
                  [
                    { id: 'write', label: 'Write', icon: Pencil },
                    { id: 'split', label: 'Split', icon: Columns },
                    { id: 'preview', label: 'Preview', icon: Eye }
                  ] as const
                ).map((mode) => {
                  const Icon = mode.icon;
                  const active = viewMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setViewMode(mode.id)}
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-wider transition ${
                        active
                          ? 'bg-lg-blue text-lg-white'
                          : 'text-lg-muted hover:text-lg-white'
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      {mode.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Editor / Preview Area */}
            <div
              className={`grid ${
                viewMode === 'split' ? 'divide-y divide-lg-border xl:grid-cols-2 xl:divide-x xl:divide-y-0' : ''
              }`}
            >
              {(viewMode === 'write' || viewMode === 'split') && (
                <div className="p-4">
                  <textarea
                    ref={textareaRef}
                    rows={24}
                    value={contentMarkdown}
                    onChange={(e) => {
                      setContentMarkdown(e.target.value);
                      markDirty();
                    }}
                    placeholder="Write or refine your article here..."
                    className="min-h-[540px] w-full resize-y bg-transparent font-mono text-xs leading-relaxed text-lg-white outline-none"
                  />
                </div>
              )}

              {(viewMode === 'preview' || viewMode === 'split') && (
                <div className="min-h-[540px] max-h-[760px] overflow-y-auto bg-lg-black/30 p-6">
                  {heroUrl && (
                    <div className="mb-5 overflow-hidden rounded-xl border border-lg-border">
                      <img src={heroUrl} alt={title} className="max-h-56 w-full object-cover" />
                    </div>
                  )}
                  <h1 className="font-display text-3xl font-black uppercase tracking-wide text-lg-white">
                    {title || 'Untitled Article'}
                  </h1>
                  {summary && <p className="mt-2 text-sm text-lg-muted">{summary}</p>}

                  {quickAnswer && (
                    <div className="my-5 rounded-xl border border-lg-sky/40 bg-lg-ocean/20 p-4">
                      <p className="font-display text-[11px] font-bold uppercase tracking-widest text-lg-sky">
                        Quick Answer
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-lg-white">{quickAnswer}</p>
                    </div>
                  )}

                  <MarkdownPreview markdown={contentMarkdown} />
                </div>
              )}
            </div>
          </div>

          {/* Review Verdict Box Editor (only when Category === Review) */}
          {category === 'review' && (
            <div className="rounded-2xl border border-lg-blue/40 bg-lg-ocean/15 p-5">
              <p className="mb-3 font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                At-a-Glance Review Verdict Box
              </p>
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-lg-silver">
                    2-Sentence Verdict (No Score)
                  </label>
                  <textarea
                    rows={2}
                    value={verdictBox.verdict}
                    onChange={(e) => {
                      setVerdictBox({ ...verdictBox, verdict: e.target.value });
                      markDirty();
                    }}
                    className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-sm text-lg-white outline-none focus:border-lg-bright"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-emerald-300">
                      Play It If (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={verdictBox.playIf.join('\n')}
                      onChange={(e) => {
                        setVerdictBox({ ...verdictBox, playIf: e.target.value.split('\n') });
                        markDirty();
                      }}
                      className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-rose-300">
                      Skip It If (one per line)
                    </label>
                    <textarea
                      rows={3}
                      value={verdictBox.skipIf.join('\n')}
                      onChange={(e) => {
                        setVerdictBox({ ...verdictBox, skipIf: e.target.value.split('\n') });
                        markDirty();
                      }}
                      className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* FAQ Schema Editor (AEO / Google Rich Results) */}
          <div className="rounded-2xl border border-lg-border bg-lg-surface/80 p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <p className="font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                  Search-Matched FAQs (FAQPage Schema)
                </p>
                <p className="text-xs text-lg-muted">
                  Renders at the bottom of the article and outputs JSON-LD structured data for
                  Google &amp; AI search.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFaqs([...faqs, { question: '', answer: '' }]);
                  markDirty();
                }}
                className="inline-flex items-center gap-1 rounded-lg border border-lg-sky/40 bg-lg-ocean/40 px-3 py-1.5 font-display text-[11px] font-bold uppercase tracking-wider text-lg-sky hover:bg-lg-blue hover:text-lg-white"
              >
                <Plus className="h-3.5 w-3.5" />
                Add FAQ
              </button>
            </div>

            {faqs.length === 0 ? (
              <p className="rounded-xl border border-dashed border-lg-border p-4 text-center text-xs text-lg-muted">
                No FAQs yet. Click <strong className="text-lg-white">Generate AEO Pack</strong> in
                the right sidebar to auto-generate 3–4 search-matched FAQs from your draft.
              </p>
            ) : (
              <div className="space-y-3">
                {faqs.map((faq, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/10 bg-lg-black/40 p-3.5 space-y-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...faqs];
                          next[idx] = { ...next[idx], question: e.target.value };
                          setFaqs(next);
                          markDirty();
                        }}
                        placeholder="Question gamers search for..."
                        className="flex-1 rounded-lg border border-lg-border bg-lg-surface px-3 py-1.5 text-sm font-medium text-lg-white outline-none focus:border-lg-bright"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setFaqs(faqs.filter((_, i) => i !== idx));
                          markDirty();
                        }}
                        className="rounded-lg p-1.5 text-lg-muted hover:text-rose-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...faqs];
                        next[idx] = { ...next[idx], answer: e.target.value };
                        setFaqs(next);
                        markDirty();
                      }}
                      placeholder="Direct, self-contained answer (35–70 words)..."
                      className="w-full rounded-lg border border-lg-border bg-lg-surface px-3 py-1.5 text-xs leading-relaxed text-lg-silver outline-none focus:border-lg-bright"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR: SEO/AEO SCORECARD, STILLS & METADATA (4 cols) */}
        <div className="space-y-5 lg:col-span-4">
          {/* Live SEO & AEO Scorecard */}
          <div className="rounded-2xl border border-lg-blue/40 bg-lg-surface p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                  SEO &amp; AEO Readiness
                </p>
                <p className="text-[11px] text-lg-muted">Live search &amp; AI citation check</p>
              </div>
              <div
                className={`rounded-xl border px-3 py-1 font-display text-xl font-black ${
                  scorecard.score >= 85
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                    : scorecard.score >= 60
                      ? 'border-amber-400/40 bg-amber-500/15 text-amber-300'
                      : 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                }`}
              >
                {scorecard.score}
                <span className="text-xs font-semibold opacity-70">/100</span>
              </div>
            </div>

            <button
              type="button"
              disabled={generatingAeo}
              onClick={handleGenerateAeoPack}
              className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-lg-blue py-2.5 font-display text-xs font-bold uppercase tracking-wider text-lg-white transition hover:bg-lg-bright disabled:opacity-50"
            >
              {generatingAeo ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Generating AEO Pack...
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  1-Click Generate AEO Pack
                </>
              )}
            </button>

            <ul className="space-y-2 text-xs">
              {scorecard.checks.map((c, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  {c.pass ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                  )}
                  <span className={c.pass ? 'text-lg-silver' : 'text-lg-white'}>{c.label}</span>
                </li>
              ))}
            </ul>

            {/* Google Search Snippet Preview */}
            <div className="mt-4 rounded-xl border border-white/10 bg-lg-black/60 p-3.5">
              <p className="mb-1.5 inline-flex items-center gap-1 font-display text-[10px] font-bold uppercase tracking-widest text-lg-muted">
                <Search className="h-3 w-3" /> Google Snippet Preview
              </p>
              <p className="truncate text-[11px] text-emerald-400">
                legacygaming.gg › articles › {slug || 'article-slug'}
              </p>
              <p className="mt-0.5 line-clamp-1 text-sm font-semibold text-lg-sky">
                {title || 'Article Headline'} | Legacy Gaming
              </p>
              <p className="mt-0.5 line-clamp-2 text-xs text-lg-muted">
                {seoDescription || summary || 'Add a 125–155 character SEO meta description...'}
              </p>
            </div>
          </div>

          {/* Suggested Video Stills (1-Click Insert) */}
          {article.visualMoments.length > 0 && (
            <div className="rounded-2xl border border-lg-border bg-lg-surface p-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
                  <Camera className="h-3.5 w-3.5" />
                  Suggested Video Stills ({article.visualMoments.length})
                </p>
                {ytWatchUrl && (
                  <a
                    href={ytWatchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-display text-[11px] font-bold uppercase text-lg-sky hover:underline"
                  >
                    <Video className="h-3 w-3" /> Video
                  </a>
                )}
              </div>

              <div className="space-y-3">
                {article.visualMoments.map((vm, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-white/10 bg-lg-black/40 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-bold uppercase text-lg-white">
                        {vm.section}
                      </span>
                      {vm.timestampHint && (
                        <span className="rounded bg-lg-ocean/50 px-1.5 py-0.5 font-display text-[10px] font-bold text-lg-sky">
                          {vm.timestampHint}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-lg-silver">{vm.visualCue}</p>
                    <p className="mt-0.5 italic text-lg-muted">Caption: {vm.caption}</p>

                    <div className="mt-2.5 flex items-center gap-1.5">
                      <input
                        type="url"
                        value={stillUrls[idx] || ''}
                        onChange={(e) =>
                          setStillUrls((prev) => ({ ...prev, [idx]: e.target.value }))
                        }
                        placeholder="Paste screenshot URL..."
                        className="min-w-0 flex-1 rounded-lg border border-lg-border bg-lg-surface px-2.5 py-1.5 text-[11px] text-lg-white outline-none focus:border-lg-bright"
                      />
                      <button
                        type="button"
                        onClick={() => handleInsertSuggestedStill(idx)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 font-display text-[10px] font-bold uppercase tracking-wider transition ${
                          insertedStills[idx]
                            ? 'bg-emerald-600 text-white'
                            : 'bg-lg-ocean text-lg-white hover:bg-lg-blue'
                        }`}
                      >
                        {insertedStills[idx] ? (
                          <>
                            <Check className="h-3 w-3" /> Added
                          </>
                        ) : (
                          'Insert'
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Publishing & SEO Metadata */}
          <div className="rounded-2xl border border-lg-border bg-lg-surface p-5 space-y-3.5">
            <p className="inline-flex items-center gap-1.5 font-display text-xs font-bold uppercase tracking-widest text-lg-sky">
              <Globe className="h-3.5 w-3.5" />
              Publishing &amp; Metadata
            </p>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-display text-[11px] font-bold uppercase text-lg-silver">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCategory(v === 'review' || v === 'guide' ? v : 'news');
                    markDirty();
                  }}
                  className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-2.5 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
                >
                  <option value="review">Review</option>
                  <option value="guide">Guide</option>
                  <option value="news">News &amp; Events</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block font-display text-[11px] font-bold uppercase text-lg-silver">
                  Author (E-E-A-T)
                </label>
                <input
                  type="text"
                  value={authorName}
                  onChange={(e) => {
                    setAuthorName(e.target.value);
                    markDirty();
                  }}
                  className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-2.5 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-display text-[11px] font-bold uppercase text-lg-silver">
                Primary Game Entity (Links to Game Hub)
              </label>
              <input
                type="text"
                value={gameTitle}
                onChange={(e) => {
                  setGameTitle(e.target.value);
                  markDirty();
                }}
                placeholder="e.g. Grand Theft Auto 6, Aniimo"
                className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
              />
            </div>

            <div>
              <label className="mb-1 block font-display text-[11px] font-bold uppercase text-lg-silver">
                URL Slug
              </label>
              <input
                type="text"
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  markDirty();
                }}
                className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 font-mono text-xs text-lg-sky outline-none focus:border-lg-bright"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center justify-between font-display text-[11px] font-bold uppercase text-lg-silver">
                <span>SEO Meta Description</span>
                <span
                  className={
                    scorecard.metaLen >= 110 && scorecard.metaLen <= 165
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }
                >
                  {scorecard.metaLen}/160
                </span>
              </label>
              <textarea
                rows={3}
                value={seoDescription}
                onChange={(e) => {
                  setSeoDescription(e.target.value);
                  markDirty();
                }}
                className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
              />
            </div>

            <div>
              <label className="mb-1 block font-display text-[11px] font-bold uppercase text-lg-silver">
                Hero Image URL
              </label>
              <input
                type="url"
                value={heroUrl}
                onChange={(e) => {
                  setHeroUrl(e.target.value);
                  markDirty();
                }}
                placeholder="Paste high-res 16:9 image URL..."
                className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
              />
              {heroUrl && (
                <div className="mt-2 overflow-hidden rounded-lg border border-white/10">
                  <img src={heroUrl} alt="Hero preview" className="h-28 w-full object-cover" />
                </div>
              )}
            </div>

            <div>
              <label className="mb-1 block font-display text-[11px] font-bold uppercase text-lg-silver">
                YouTube Video URL or ID
              </label>
              <input
                type="text"
                value={youtubeId}
                onChange={(e) => {
                  setYoutubeId(e.target.value);
                  markDirty();
                }}
                placeholder="Paste YouTube link or 11-char ID..."
                className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
              />
            </div>

            <div>
              <label className="mb-1 block font-display text-[11px] font-bold uppercase text-lg-silver">
                Tags (comma-separated)
              </label>
              <input
                type="text"
                value={tagsText}
                onChange={(e) => {
                  setTagsText(e.target.value);
                  markDirty();
                }}
                className="w-full rounded-lg border border-lg-border bg-lg-black/60 px-3 py-2 text-xs text-lg-white outline-none focus:border-lg-bright"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
