import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import type {
  BetaContentBlockParam,
  BetaImageBlockParam,
  BetaRequestDocumentBlock,
} from '@anthropic-ai/sdk/resources/beta/messages/messages';
import { File } from 'expo-file-system';
import * as z from 'zod/v4';

/**
 * Single entry point for every Claude call in EduSync AI.
 *
 * SECURITY NOTE: EXPO_PUBLIC_* variables are inlined into the app bundle, so
 * anyone who downloads the app can extract this key. That is acceptable for
 * local development only. Before publishing, move these calls behind a server
 * (e.g. an Expo Router API route on EAS Hosting, a Firebase Cloud Function or
 * a Supabase Edge Function) and point this module at it instead.
 */
export const CLAUDE_MODEL = 'claude-opus-5-5';

const CLAUDE_API_KEY = process.env.EXPO_PUBLIC_CLAUDE_API_KEY?.trim() || '';

/** Anthropic request limit is 32 MB; keep attachments comfortably under it. */
const MAX_ATTACHMENT_BASE64_CHARS = 24_000_000;

export function isClaudeConfigured(): boolean {
  return CLAUDE_API_KEY.length > 0;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isClaudeMessageResponse(
  value: unknown
): value is { stop_reason?: string | null; content: { type: string; text?: string }[] } {
  return (
    isRecord(value) &&
    Array.isArray(value.content) &&
    value.content.every(
      (block) =>
        isRecord(block) &&
        typeof block.type === 'string' &&
        (block.text === undefined || typeof block.text === 'string')
    ) &&
    (value.stop_reason === undefined ||
      value.stop_reason === null ||
      typeof value.stop_reason === 'string')
  );
}

function getApiKey(): string {
  if (!CLAUDE_API_KEY) {
    throw new Error('Claude API key (EXPO_PUBLIC_CLAUDE_API_KEY) is not configured.');
  }
  return CLAUDE_API_KEY;
}

export type ClaudeContent = string | BetaContentBlockParam[];

/**
 * Ask Claude for a response that is validated against a Zod schema.
 * Throws on refusals, empty output, or API errors so callers can fall back.
 */
export async function askClaudeJson<S extends z.ZodType>(options: {
  schema: S;
  system: string;
  content: ClaudeContent;
  effort?: 'low' | 'medium' | 'high';
  maxTokens?: number;
  /** Abort after this long. Default 2 minutes; long generations need more. */
  timeoutMs?: number;
}): Promise<z.infer<S>> {
  const outputFormat = betaZodOutputFormat(options.schema);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), options.timeoutMs ?? 120_000);
  let response: Response;
  try {
    response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': getApiKey(),
        'anthropic-version': '2023-06-01',
        'anthropic-beta': 'server-side-fallback-2026-07-01,structured-outputs-2025-12-15',
      },
      body: JSON.stringify({
        model: CLAUDE_MODEL,
        max_tokens: options.maxTokens ?? 16000,
        system: options.system,
        fallbacks: 'default',
        output_config: {
          effort: options.effort ?? 'medium',
          format: { type: outputFormat.type, schema: outputFormat.schema },
        },
        messages: [{ role: 'user', content: options.content }],
      }),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const responseBody: unknown = await response.json();
  if (!response.ok) {
    const error = isRecord(responseBody) && isRecord(responseBody.error)
      ? responseBody.error
      : undefined;
    const apiMessage =
      typeof error?.message === 'string'
        ? error.message
        : `Claude API request failed (${response.status}).`;
    throw new Error(apiMessage);
  }
  if (!isClaudeMessageResponse(responseBody)) {
    throw new Error('Claude returned an invalid response.');
  }

  if (responseBody.stop_reason === 'refusal') {
    throw new Error('Claude declined this request.');
  }
  if (responseBody.stop_reason === 'max_tokens') {
    throw new Error('Claude response was cut off (max_tokens).');
  }
  const text = responseBody.content.find((block) => block.type === 'text')?.text;
  if (!text) {
    throw new Error('Claude returned no structured output.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Claude returned invalid JSON.');
  }

  const result = options.schema.safeParse(parsed);
  if (!result.success) {
    throw new Error(`Claude returned invalid structured output: ${result.error.message}`);
  }
  return result.data;
}

type ClaudeImageMediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';

function imageMediaType(name: string, mimeType?: string): ClaudeImageMediaType | null {
  const mime = mimeType?.toLowerCase();
  if (mime === 'image/jpeg' || mime === 'image/jpg' || /\.jpe?g$/i.test(name)) return 'image/jpeg';
  if (mime === 'image/png' || /\.png$/i.test(name)) return 'image/png';
  if (mime === 'image/gif' || /\.gif$/i.test(name)) return 'image/gif';
  if (mime === 'image/webp' || /\.webp$/i.test(name)) return 'image/webp';
  return null;
}

export interface AttachmentResult {
  blocks: (BetaRequestDocumentBlock | BetaImageBlockParam)[];
  /** Files that could not be attached (unsupported, unreadable, or over the size budget). */
  skipped: string[];
}

/**
 * Turns uploaded lesson files (PDFs and images) into Claude content blocks.
 * Files that don't fit the request size budget are reported, never silently dropped.
 */
export async function buildClaudeAttachments(
  files: { uri: string; name: string; mimeType?: string }[]
): Promise<AttachmentResult> {
  const blocks: AttachmentResult['blocks'] = [];
  const skipped: string[] = [];
  let budget = MAX_ATTACHMENT_BASE64_CHARS;

  for (const file of files) {
    if (!file.uri) continue;
    const isPdf = file.mimeType === 'application/pdf' || /\.pdf$/i.test(file.name);
    const imageType = isPdf ? null : imageMediaType(file.name, file.mimeType);

    if (!isPdf && !imageType) {
      skipped.push(`${file.name} (unsupported type)`);
      continue;
    }

    try {
      const data = await new File(file.uri).base64();
      if (!data) {
        skipped.push(`${file.name} (empty file)`);
        continue;
      }
      if (data.length > budget) {
        skipped.push(`${file.name} (too large to send)`);
        continue;
      }
      budget -= data.length;

      if (isPdf) {
        blocks.push({
          type: 'document',
          title: file.name,
          source: { type: 'base64', media_type: 'application/pdf', data },
        });
      } else if (imageType) {
        blocks.push({
          type: 'image',
          source: { type: 'base64', media_type: imageType, data },
        });
      }
    } catch {
      skipped.push(`${file.name} (could not be read)`);
    }
  }

  return { blocks, skipped };
}
