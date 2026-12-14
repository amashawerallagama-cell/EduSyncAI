import { File } from 'expo-file-system';

export type GeminiPart =
  | { text: string }
  | { inline_data: { mime_type: string; data: string } };

interface GeminiGenerateContentResponse {
  candidates?: {
    content?: {
      parts?: {
        text?: string;
      }[];
    };
  }[];
  error?: {
    message?: string;
    code?: number;
  };
}

interface GeminiPayload {
  contents: { parts: GeminiPart[] }[];
  generationConfig?: {
    temperature?: number;
    maxOutputTokens?: number;
    responseMimeType?: string;
  };
}

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() || '';
const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY?.trim() || '';

export const GEMINI_MODEL_CANDIDATES = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-3.8-flash',
];

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL_CANDIDATES = [
  'llama-3.3-70b-versatile',
  'llama-3.1-8b-instant',
];

function extractTextFromParts(parts: GeminiPart[]): string {
  return parts
    .filter((p): p is { text: string } => 'text' in p)
    .map((p) => p.text)
    .join('\n\n');
}

export async function callGroqFallback(params: {
  promptText: string;
  jsonMode?: boolean;
  maxTokens?: number;
  temperature?: number;
}): Promise<string> {
  if (!GROQ_API_KEY) {
    throw new Error(
      'Groq fallback key (EXPO_PUBLIC_GROQ_API_KEY) is not configured.'
    );
  }

  let lastError = 'Groq request failed';

  for (const model of GROQ_MODEL_CANDIDATES) {
    try {
      const response = await fetch(GROQ_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${GROQ_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          temperature: params.temperature ?? 0.35,
          max_tokens: params.maxTokens ?? 2500,
          ...(params.jsonMode
            ? { response_format: { type: 'json_object' } }
            : {}),
          messages: [
            {
              role: 'user',
              content: params.promptText,
            },
          ],
        }),
      });

      const data = await response.json();
      if (response.ok) {
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim()) {
          return content;
        }
        lastError = 'Empty response from Groq';
        continue;
      }

      lastError = data?.error?.message || `Groq HTTP ${response.status}`;
      if (response.status !== 503 && response.status !== 429) {
        throw new Error(lastError);
      }
    } catch (err: any) {
      lastError = err?.message || 'Groq network error';
    }
  }

  throw new Error(lastError);
}

export async function generateWithFallback(
  apiKey: string,
  payload: GeminiPayload
): Promise<GeminiGenerateContentResponse> {
  const effectiveGeminiKey = apiKey?.trim() || GEMINI_API_KEY;
  let lastGeminiError = '';

  if (effectiveGeminiKey) {
    for (const model of GEMINI_MODEL_CANDIDATES) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
            effectiveGeminiKey
          )}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }
        );

        const data = (await response.json()) as GeminiGenerateContentResponse;
        if (response.ok && data.candidates?.length) {
          return data;
        }

        lastGeminiError =
          data?.error?.message || `Gemini HTTP ${response.status}`;

        // 503 (high demand) හෝ 429 (rate limit) නම් ඊළඟ model එක try කරයි
        if (response.status !== 503 && response.status !== 429) {
          break;
        }
      } catch (err: any) {
        lastGeminiError = err?.message || 'Gemini network error';
      }
    }
  } else {
    lastGeminiError = 'Gemini API key missing';
  }

  if (!GROQ_API_KEY) {
    throw new Error(
      lastGeminiError || 'Gemini failed and Groq key is not configured.'
    );
  }

  const allParts = payload.contents?.[0]?.parts || [];
  const promptText = extractTextFromParts(allParts);
  const jsonMode =
    payload.generationConfig?.responseMimeType === 'application/json';

  const groqText = await callGroqFallback({
    promptText,
    jsonMode,
    maxTokens: payload.generationConfig?.maxOutputTokens ?? 2500,
    temperature: payload.generationConfig?.temperature ?? 0.35,
  });

  return {
    candidates: [
      {
        content: {
          parts: [{ text: groqText }],
        },
      },
    ],
  };
}

export async function detectLessonTitleFromPdf(params: {
  fileUri: string;
  fileName: string;
  moduleCode?: string;
  moduleName?: string;
}): Promise<string> {
  const { fileUri, fileName, moduleCode, moduleName } = params;

  const fallbackTitle =
    fileName
      .replace(/\.pdf$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Untitled Lesson';

  if (!GEMINI_API_KEY && !GROQ_API_KEY) return fallbackTitle;

  try {
    const parts: GeminiPart[] = [
      {
        text: `Look at this uploaded PDF (${fileName}) for module ${moduleCode || ''} ${moduleName || ''}.
Extract or infer a concise, clear Lesson Title (3 to 7 words max) representing the main topic of this document.
Return ONLY the lesson title text, with no quotes, markdown, or extra explanation.`,
      },
    ];

    if (GEMINI_API_KEY) {
      const base64Pdf = await new File(fileUri).base64();
      if (base64Pdf && base64Pdf.length < 15_000_000) {
        parts.push({
          inline_data: {
            mime_type: 'application/pdf',
            data: base64Pdf,
          },
        });
      }
    }

    const data = await generateWithFallback(GEMINI_API_KEY, {
      contents: [{ parts }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 60,
      },
    });

    const rawTitle = data.candidates?.[0]?.content?.parts?.[0]?.text;
    const cleanedTitle = rawTitle
      ?.replace(/^["'*#\-\s]+|["'*#\s]+$/g, '')
      .split('\n')[0]
      .trim();

    return cleanedTitle || fallbackTitle;
  } catch {
    return fallbackTitle;
  }
}

export async function buildPartsFromMaterialUris(
  files: { uri: string; name: string; mimeType?: string }[]
): Promise<GeminiPart[]> {
  const parts: GeminiPart[] = [];

  for (const file of files) {
    if (!file.uri) continue;
    const isPdf =
      file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.name);
    const isImage =
      file.mimeType?.startsWith('image/') ||
      /\.(png|jpe?g|gif|webp|bmp)$/i.test(file.name);

    if (!isPdf && !isImage) continue;

    try {
      const base64Data = await new File(file.uri).base64();
      if (base64Data && base64Data.length < 15_000_000) {
        parts.push({
          inline_data: {
            mime_type: isPdf
              ? 'application/pdf'
              : file.mimeType || 'image/jpeg',
            data: base64Data,
          },
        });
      }
    } catch {
      // Skip unreadable local file safely
    }
  }

  return parts;
}