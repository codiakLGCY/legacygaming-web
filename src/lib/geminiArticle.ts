import type {
  ArticleCategory,
  ArticleSourceType,
  ReviewVerdictBox,
  SuggestedVisualMoment
} from './articles';

export interface GeminiDraftOutput {
  title: string;
  gameTitle: string;
  category: ArticleCategory;
  summary: string;
  seoDescription: string;
  contentMarkdown: string;
  verdictBox: ReviewVerdictBox | null;
  visualMoments: SuggestedVisualMoment[];
  tags: string[];
}

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function parseGeminiJson(raw: string): Record<string, unknown> {
  const stripped = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as Record<string, unknown>;
  } catch {
    // Escape raw newlines, tabs, or control characters that appear inside JSON string literals
    let fixed = '';
    let inString = false;
    let escaped = false;

    for (let i = 0; i < stripped.length; i++) {
      const ch = stripped[i];
      const code = stripped.charCodeAt(i);

      if (inString) {
        if (escaped) {
          fixed += ch;
          escaped = false;
        } else if (ch === '\\') {
          fixed += ch;
          escaped = true;
        } else if (ch === '"') {
          fixed += ch;
          inString = false;
        } else if (ch === '\n') {
          fixed += '\\n';
        } else if (ch === '\r') {
          fixed += '\\r';
        } else if (ch === '\t') {
          fixed += '\\t';
        } else if (code < 0x20) {
          fixed += ' ';
        } else {
          fixed += ch;
        }
      } else {
        if (ch === '"') inString = true;
        fixed += ch;
      }
    }

    return JSON.parse(fixed) as Record<string, unknown>;
  }
}

export async function draftArticleWithGemini(input: {
  cardTitle: string;
  labels: string[];
  scriptText: string;
  sourceType: ArticleSourceType;
  youtubeUrl?: string;
}): Promise<GeminiDraftOutput> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Railway Variables.');
  }

  const trimmedScript = input.scriptText.trim().slice(0, 60000);
  if (!trimmedScript) {
    throw new Error('Script text is empty.');
  }

  const systemPrompt = `You are the senior web copy editor for Legacy Gaming, an independent gaming media channel known for brutally honest, no-fluff reviews, deep-dive guides, and gaming news.

Your job is LIGHT-TOUCH web adaptation of a fully written video script:
1. PRESERVE THE AUTHOR'S VOICE, OPINIONS, HUMOR, AND SPECIFIC EXAMPLES. Do not sanitize their takes or replace them with generic AI filler.
2. Remove spoken-only YouTube phrasing ("let me know in the comments", "smash that subscribe button", "welcome back to the channel", "as you can see on screen", sponsor readouts, or video editor notes in brackets).
3. Structure the body in clean Markdown using ## and ### headings, tight paragraphs, and occasional bullet lists or bold callouts so it scans well on the web.
4. Do NOT include the main H1 title at the top of contentMarkdown (the page template renders it separately).
5. Classify category strictly as "review", "guide", or "news".
6. ONLY if category is "review", populate verdictBox with:
   - verdict: 2 punchy, spoiler-free sentences summarizing whether the game is worth the reader's time and money (NO numerical score).
   - playIf: 3 concrete bullet strings.
   - skipIf: 3 concrete bullet strings.
   - pros: 3 to 4 crisp bullet strings.
   - cons: 3 to 4 crisp bullet strings.
   If category is "guide" or "news", set verdictBox to null.
7. Populate visualMoments with 3 to 5 specific moments from the script where a still screenshot from the finished video would visually reinforce the key point (include the matching section heading, a short caption, and what to capture on screen).
8. If sourceType is "produced_short", keep the article tight, punchy, and focused (roughly 250-500 words) without artificially padding it.

Return STRICT JSON matching this exact shape:
{
  "title": "Sharp, search-friendly headline",
  "gameTitle": "Primary game name (or empty string if multi-game news)",
  "category": "review" | "guide" | "news",
  "summary": "2-sentence deck/excerpt for article cards",
  "seoDescription": "Under 155 characters meta description",
  "contentMarkdown": "Full adapted article body in Markdown",
  "verdictBox": {
    "verdict": "...",
    "playIf": ["..."],
    "skipIf": ["..."],
    "pros": ["..."],
    "cons": ["..."]
  } | null,
  "visualMoments": [
    {
      "section": "Matching ## heading",
      "caption": "Short image caption",
      "visualCue": "Exact gameplay/UI moment to grab from the video",
      "timestampHint": "Early / Mid / Late (or timestamp if noted in script)"
    }
  ],
  "tags": ["Tag 1", "Tag 2", "Tag 3"]
}`;

  const userPrompt = [
    `Trello Card Title: ${input.cardTitle}`,
    `Trello Labels: ${input.labels.join(', ') || 'None'}`,
    `Source Format: ${input.sourceType}`,
    input.youtubeUrl ? `Finished YouTube URL: ${input.youtubeUrl}` : '',
    '',
    '--- FULL VIDEO SCRIPT ---',
    trimmedScript
  ]
    .filter(Boolean)
    .join('\n');

  const endpoint =
    '[https://generativelanguage.googleapis.com/v1beta/models/](https://generativelanguage.googleapis.com/v1beta/models/)' +
    GEMINI_MODEL +
    ':generateContent?key=' +
    encodeURIComponent(apiKey);

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }]
      },
      contents: [
        {
          role: 'user',
          parts: [{ text: userPrompt }]
        }
      ],
      generationConfig: {
        temperature: 0.35,
        responseMimeType: 'application/json'
      }
    }),
    cache: 'no-store'
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API HTTP ${res.status}: ${errText.slice(0, 300)}`);
  }

  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text || '';
  if (!rawText) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = parseGeminiJson(rawText) as Partial<GeminiDraftOutput>;
  const category: ArticleCategory =
    parsed.category === 'review' || parsed.category === 'guide' ? parsed.category : 'news';

  return {
    title: String(parsed.title || input.cardTitle).trim(),
    gameTitle: String(parsed.gameTitle || '').trim(),
    category,
    summary: String(parsed.summary || '').trim(),
    seoDescription: String(parsed.seoDescription || parsed.summary || '')
      .trim()
      .slice(0, 160),
    contentMarkdown: String(parsed.contentMarkdown || '').trim(),
    verdictBox: category === 'review' && parsed.verdictBox ? parsed.verdictBox : null,
    visualMoments: Array.isArray(parsed.visualMoments) ? parsed.visualMoments : [],
    tags: Array.isArray(parsed.tags)
      ? parsed.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
      : []
  };
}
