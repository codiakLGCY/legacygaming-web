'use client';

import { useState } from 'react';
import { ListVideo, Play } from 'lucide-react';
import type { VideoChapter } from '@/lib/content';

interface VideoChaptersPlayerProps {
  youtubeId: string;
  title: string;
  chapters?: VideoChapter[];
}

export function VideoChaptersPlayer({
  youtubeId,
  title,
  chapters
}: VideoChaptersPlayerProps) {
  const [startSeconds, setStartSeconds] = useState<number | null>(null);

  const embedUrl =
    startSeconds !== null
      ? `https://www.youtube.com/embed/${youtubeId}?start=${startSeconds}&autoplay=1`
      : `https://www.youtube.com/embed/${youtubeId}`;

  return (
    <div className="mb-10 space-y-4">
      <div className="overflow-hidden rounded-2xl border border-lg-border bg-black shadow-xl">
        <div className="aspect-video w-full">
          <iframe
            key={embedUrl}
            className="h-full w-full"
            src={embedUrl}
            title={title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </div>

      {chapters && chapters.length > 0 && (
        <div className="rounded-2xl border border-lg-border bg-lg-surface p-5">
          <div className="mb-3 flex items-center gap-2 font-display text-xs font-black uppercase tracking-[0.2em] text-lg-sky">
            <ListVideo className="h-4 w-4" />
            Video Chapters — Click to Jump
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {chapters.map((ch) => {
              const active = startSeconds === ch.seconds;
              return (
                <button
                  key={`${ch.time}-${ch.label}`}
                  type="button"
                  onClick={() => setStartSeconds(ch.seconds)}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2 text-left text-sm transition ${
                    active
                      ? 'border-lg-bright bg-lg-ocean/50 text-lg-white'
                      : 'border-lg-border bg-lg-charcoal/50 text-lg-silver hover:border-lg-bright/60 hover:text-lg-white'
                  }`}
                >
                  <span className="inline-flex shrink-0 items-center gap-1 rounded bg-lg-black/80 px-2 py-0.5 font-mono text-xs font-bold text-lg-sky">
                    <Play className="h-2.5 w-2.5 fill-lg-sky" />
                    {ch.time}
                  </span>
                  <span className="truncate font-medium">{ch.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
