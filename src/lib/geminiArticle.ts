import type {
  ArticleCategory,
  ArticleFaqItem,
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
  quickAnswer: string;
  contentMarkdown: string;
  verdictBox: ReviewVerdictBox | null;
  faqs: ArticleFaqItem[];
  visualMoments: SuggestedVisualMoment[];
  tags: string[];
}

export interface GeminiAeoPackOutput {
  seoDescription: string;
  quickAnswer: string;
  faqs: ArticleFaqItem[];
  tags: string[];
}

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function buildGeminiEndpoint(apiKey: string): string {
  return (
    'https://' +
    'generativelanguage.googleapis.com' +
    '/v1beta/models/' +
    GEMINI_MODEL +
    ':generateContent?key=' +
    encodeURIComponent(apiKey)
  );
}

function parseGeminiJson(raw: string): Record<string, unknown> {
  const stripped = raw
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(stripped) as Record<string, unknown>;
  } catch {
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

function sanitizeFaqs(raw: unknown): ArticleFaqItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => {
      const obj = item as { question?: unknown; answer?: unknown };
      return {
        question: String(obj.question || '').trim(),
        answer: String(obj.answer || '').trim()
      };
    })
    .filter((f) => f.question.length > 5 && f.answer.length > 10)
    .slice(0, 6);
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

  const systemPrompt = `You are the senior web copy editor and SEO/AEO strategist for Legacy Gaming, an independent gaming media publication known for brutally honest, no-fluff reviews, deep-dive guides, and gaming news.

Your job is LIGHT-TOUCH web adaptation of a fully written video script, optimized for both Google Search (SEO) and AI Answer Engines (AEO):
1. PRESERVE THE AUTHOR'S VOICE, OPINIONS, HUMOR, AND SPECIFIC EXAMPLES. Do not sanitize their takes or replace them with generic AI filler.
2. Remove spoken-only YouTube phrasing ("let me know in the comments", "smash that subscribe button", "welcome back to the channel", "as you can see on screen", sponsor readouts, or video editor notes in brackets).
3. Structure the body in clean Markdown using clear, search-friendly ## and ### headings, concise paragraphs (under 90 words), numbered steps for procedures, and bullet lists or Markdown tables for comparisons.
4. Do NOT include the main H1 title at the top of contentMarkdown (the page template renders it separately).
5. Classify category strictly as "review", "guide", or "news".
6. Write a standalone "quickAnswer" (45-65 words): directly answer the core question or takeaway of the article in the first sentence. Name the game/entity explicitly, include specific facts/items from the script, and make it 100% self-contained so an AI answer engine could quote it verbatim.
7. Generate 3 to 4 high-intent "faqs" (question + answer pairs) matching real questions gamers search for about this topic. Each answer must be direct, factual, and self-contained (35-70 words) using specifics from the script.
8. ONLY if category is "review", populate verdictBox with:
   - verdict: 2 punchy, spoiler-free sentences summarizing whether the game is worth the reader's time and money (NO numerical score).
   - playIf: 3 concrete bullet strings.
   - skipIf: 3 concrete bullet strings.
   - pros: 3 to 4 crisp bullet strings.
   - cons: 3 to 4 crisp bullet strings.
   If category is "guide" or "news", set verdictBox to null.
9. Populate visualMoments with 3 to 5 specific moments from the script where a still screenshot from the finished video would visually reinforce the key point (include the exact matching ## heading, a short caption, and what to capture on screen).
10. If sourceType is "produced_short", keep contentMarkdown tight and punchy (250-500 words) without artificial padding.

Return STRICT JSON matching this exact shape:
{
  "title": "Sharp, search-friendly headline (45-65 chars ideal)",
  "gameTitle": "Primary game name (or empty string if multi-game news)",
  "category": "review" | "guide" | "news",
  "summary": "2-sentence deck/excerpt for article cards",
  "seoDescription": "125-155 character meta description with primary keyword",
  "quickAnswer": "45-65 word standalone direct answer for AEO / AI Overviews",
  "contentMarkdown": "Full adapted article body in Markdown",
  "verdictBox": {
    "verdict": "...",
    "playIf": ["..."],
    "skipIf": ["..."],
    "pros": ["..."],
    "cons": ["..."]
  } | null,
  "faqs": [
    {
      "question": "Natural search question gamers ask?",
      "answer": "Direct, self-contained answer with concrete details from the script."
    }
  ],
  "visualMoments": [
    {
      "section": "Exact matching ## heading",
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

  const res = await fetch(buildGeminiEndpoint(apiKey), {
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
        maxOutputTokens: 8192,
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
    quickAnswer: String(parsed.quickAnswer || '').trim(),
    contentMarkdown: String(parsed.contentMarkdown || '').trim(),
    verdictBox: category === 'review' && parsed.verdictBox ? parsed.verdictBox : null,
    faqs: sanitizeFaqs(parsed.faqs),
    visualMoments: Array.isArray(parsed.visualMoments) ? parsed.visualMoments : [],
    tags: Array.isArray(parsed.tags)
      ? parsed.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
      : []
  };
}

export async function generateAeoPackWithGemini(input: {
  title: string;
  gameTitle: string;
  category: ArticleCategory;
  contentMarkdown: string;
}): Promise<GeminiAeoPackOutput> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Railway Variables.');
  }

  const systemPrompt = `You are an SEO & Answer Engine Optimization (AEO) editor for Legacy Gaming.
Given an existing gaming article, generate ONLY the high-leverage SEO/AEO metadata pack:
1. "quickAnswer": A 45-65 word standalone, fact-dense direct answer that names the game explicitly and answers the article's core question in sentence 1 so Google AI Overviews, ChatGPT, and Perplexity can quote it verbatim.
2. "seoDescription": A punchy 125-155 character meta description containing the primary search keyword.
3. "faqs": 3 to 4 concrete Question + Answer pairs matching real queries gamers search for about this article. Each answer must be 35-70 words, factual, and self-contained.
4. "tags": 4 to 6 clean topical tags (game name, genre, guide/review type).

Return STRICT JSON:
{
  "seoDescription": "...",
  "quickAnswer": "...",
  "faqs": [{ "question": "...", "answer": "..." }],
  "tags": ["..."]
}`;

  const userPrompt = [
    `Title: ${input.title}`,
    `Game: ${input.gameTitle || 'Multi-Game / Industry'}`,
    `Category: ${input.category}`,
    '',
    '--- ARTICLE BODY ---',
    input.contentMarkdown.slice(0, 35000)
  ].join('\n');

  const res = await fetch(buildGeminiEndpoint(apiKey), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 2048,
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
  if (!rawText) throw new Error('Gemini returned an empty response.');

  const parsed = parseGeminiJson(rawText) as Partial<GeminiAeoPackOutput>;

  return {
    seoDescription: String(parsed.seoDescription || '').trim().slice(0, 160),
    quickAnswer: String(parsed.quickAnswer || '').trim(),
    faqs: sanitizeFaqs(parsed.faqs),
    tags: Array.isArray(parsed.tags)
      ? parsed.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 8)
      : []
  };
}
