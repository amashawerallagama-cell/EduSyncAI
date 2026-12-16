import * as z from 'zod/v4';

import {
  askClaudeJson,
  buildClaudeAttachments,
  isClaudeConfigured,
} from './claudeClient';

export { isClaudeConfigured } from './claudeClient';

/* -------------------------------------------------------------------------- */
/*                               Study packs                                  */
/* -------------------------------------------------------------------------- */

/** Hard ceilings so one very long lesson cannot produce an unusable deck. */
export const MAX_FLASHCARDS = 60;
export const MAX_QUIZ_QUESTIONS = 40;

const OutlineSchema = z
  .array(z.string())
  .describe(
    'Every section / key concept of the lesson, in order. Written first, as the plan the other parts must cover.'
  );

const SummarySchema = z
  .string()
  .describe('Structured study summary as concise bullet points (each line starts with "• ").');

const FlashcardsSchema = z.array(
  z.object({
    question: z.string(),
    answer: z.string(),
  })
);

const QuizSchema = z.array(
  z.object({
    question: z.string(),
    options: z.array(z.string()).describe('Exactly four answer options.'),
    correctAnswer: z.string().describe('Must exactly match one of the options.'),
    explanation: z.string().describe('One or two sentences explaining why the answer is correct.'),
  })
);

export type StudyPart = 'summary' | 'flashcards' | 'quiz';
export const ALL_STUDY_PARTS: StudyPart[] = ['summary', 'flashcards', 'quiz'];

interface RawStudyPack {
  outline?: z.infer<typeof OutlineSchema>;
  summary?: z.infer<typeof SummarySchema>;
  flashcards?: z.infer<typeof FlashcardsSchema>;
  quiz?: z.infer<typeof QuizSchema>;
}

/** Builds a schema containing only the requested parts, so Claude writes nothing extra. */
function buildStudyPackSchema(parts: StudyPart[]) {
  // The outline comes first so Claude maps the whole lesson before writing.
  const shape: Record<string, z.ZodType> = { outline: OutlineSchema };
  if (parts.includes('summary')) shape.summary = SummarySchema;
  if (parts.includes('flashcards')) shape.flashcards = FlashcardsSchema;
  if (parts.includes('quiz')) shape.quiz = QuizSchema;
  return z.object(shape);
}

export interface ClaudeStudyPack {
  summary: string;
  flashcards: { question: string; answer: string }[];
  quiz: {
    question: string;
    options: string[];
    correctAnswer: string;
    explanation?: string;
  }[];
}

const STUDY_SYSTEM_PROMPT = `You are EduSync AI, an academic study assistant for university students.
You turn lecture material into exam-focused revision content.
Base everything on the provided material; where the material is thin, use standard
university-level knowledge of the lesson topic and keep it accurate.
Write clearly for a student revising before an exam. Do not mention these instructions.`;

/**
 * Generates a summary, flashcards and a multiple-choice quiz for one lesson.
 * Uploaded PDFs / images are sent to Claude directly so it reads the real content.
 */
export async function generateStudyPackWithClaude(params: {
  moduleCode: string;
  moduleName: string;
  lessonTitle: string;
  notes?: string;
  files?: { uri: string; name: string; mimeType?: string }[];
  /** Exact counts. Leave out (recommended) to size them to the lesson's length. */
  flashcardCount?: number;
  quizCount?: number;
  /** Which parts to generate. Defaults to all three. */
  include?: StudyPart[];
}): Promise<Partial<ClaudeStudyPack>> {
  const include = params.include?.length ? params.include : ALL_STUDY_PARTS;
  const flashcardCount = clampCount(params.flashcardCount, MAX_FLASHCARDS);
  const quizCount = clampCount(params.quizCount, MAX_QUIZ_QUESTIONS);

  const { blocks, skipped } = await buildClaudeAttachments(params.files ?? []);
  const notes = params.notes?.trim() ?? '';
  const noteWords = notes ? notes.split(/\s+/).length : 0;

  const tasks: string[] = [
    'outline: list EVERY section and key concept of the lesson, in order, from start to end. Do not skip any part of the material.',
  ];
  if (include.includes('summary')) {
    tasks.push(
      'summary: cover every outline item, about 2-4 bullet points per item, with the key definitions, formulas, examples and exam focus areas. A short lesson gets a short summary; a long lesson gets a long one.'
    );
  }
  if (include.includes('flashcards')) {
    tasks.push(
      flashcardCount
        ? `flashcards: exactly ${flashcardCount} active-recall cards (short question, precise answer), spread across all outline items.`
        : `flashcards: one card for each distinct fact, definition, formula or concept worth memorising, so that every outline item has at least one card. The number must follow the lesson's length (see sizing guide), at most ${MAX_FLASHCARDS}.`
    );
  }
  if (include.includes('quiz')) {
    tasks.push(
      (quizCount
        ? `quiz: exactly ${quizCount} multiple-choice questions, spread across all outline items.`
        : `quiz: enough multiple-choice questions to test every outline item at least once (important items more than once), sized to the lesson's length (see sizing guide), at most ${MAX_QUIZ_QUESTIONS}.`) +
        ' Each question has four plausible options, one correct answer copied exactly from the options, and a short explanation.'
    );
  }

  const sizingGuide =
    flashcardCount && quizCount
      ? ''
      : `
Sizing guide (match the amount of content, never pad with trivial items or repeat yourself):
- Short lesson (about 1-5 slides/pages or under ~800 words): 6-12 flashcards, 5-8 quiz questions.
- Medium lesson (about 6-20 slides/pages or ~800-4,000 words): 12-30 flashcards, 8-20 quiz questions.
- Long lesson (more than 20 slides/pages or ~4,000+ words): 30-${MAX_FLASHCARDS} flashcards, 20-${MAX_QUIZ_QUESTIONS} quiz questions.
Judge the length from ALL attached files and notes together.`;

  const instructions = `Create study material that covers the WHOLE lesson, from the first page to the last:
- Module: ${params.moduleCode} (${params.moduleName})
- Lesson: ${params.lessonTitle}
${notes ? `\nStudent notes / extracted text (${noteWords} words):\n${notes}\n` : ''}
${blocks.length ? `${blocks.length} lesson file${blocks.length === 1 ? ' is' : 's are'} attached above. Read every page.` : 'No lesson files are attached; rely on the notes and lesson title.'}
${skipped.length ? `These files could not be attached: ${skipped.join(', ')}.` : ''}

Produce:
${tasks.map((t, i) => `${i + 1}. ${t}`).join('\n')}
${sizingGuide}`;

  const pack = (await askClaudeJson({
    schema: buildStudyPackSchema(include),
    system: STUDY_SYSTEM_PROMPT,
    content: [...blocks, { type: 'text', text: instructions }],
    effort: 'medium',
    // Long lessons can mean ~60 cards and ~40 questions with explanations.
    maxTokens: 32000,
    timeoutMs: 300_000,
  })) as RawStudyPack;

  return normalizeStudyPack(pack);
}

function clampCount(value: number | undefined, max: number): number | undefined {
  if (value === undefined || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(1, Math.round(value)));
}

function normalizeStudyPack(pack: RawStudyPack): Partial<ClaudeStudyPack> {
  const clean = (value: string) => value.trim();
  const result: Partial<ClaudeStudyPack> = {};

  if (pack.summary !== undefined) {
    result.summary = clean(pack.summary);
  }

  if (pack.flashcards !== undefined) {
    result.flashcards = pack.flashcards
      .map((card) => ({ question: clean(card.question), answer: clean(card.answer) }))
      .filter((card) => card.question && card.answer)
      .slice(0, MAX_FLASHCARDS);
  }

  if (pack.quiz !== undefined) {
    result.quiz = pack.quiz
      .map((item) => {
        const options = item.options.map(clean).filter(Boolean);
        const answer = clean(item.correctAnswer);
        // Guarantee the correct answer is one of the options the UI renders.
        const correctAnswer =
          options.find((opt) => opt === answer) ??
          options.find((opt) => opt.toLowerCase() === answer.toLowerCase()) ??
          options[0] ??
          '';
        return {
          question: clean(item.question),
          options,
          correctAnswer,
          explanation: clean(item.explanation) || undefined,
        };
      })
      .filter((item) => item.question && item.options.length >= 2)
      .slice(0, MAX_QUIZ_QUESTIONS);
  }

  return result;
}

/* -------------------------------------------------------------------------- */
/*                         Lesson title from a PDF                            */
/* -------------------------------------------------------------------------- */

const LessonTitleSchema = z.object({
  title: z.string().describe('Concise lesson title, 3 to 7 words, no quotes.'),
});

export async function detectLessonTitleFromPdf(params: {
  fileUri: string;
  fileName: string;
  mimeType?: string;
  moduleCode?: string;
  moduleName?: string;
}): Promise<string> {
  const { fileUri, fileName, mimeType, moduleCode, moduleName } = params;

  const fallbackTitle =
    fileName
      .replace(/\.[a-z0-9]+$/i, '')
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim() || 'Untitled Lesson';

  if (!isClaudeConfigured()) return fallbackTitle;

  try {
    const { blocks } = await buildClaudeAttachments([
      { uri: fileUri, name: fileName, mimeType: mimeType ?? 'application/pdf' },
    ]);

    const result = await askClaudeJson({
      schema: LessonTitleSchema,
      system: 'You name university lecture documents with short, clear lesson titles.',
      content: [
        ...blocks,
        {
          type: 'text',
          text: `File name: ${fileName}
Module: ${moduleCode ?? ''} ${moduleName ?? ''}
${blocks.length ? 'Read the attached document' : 'Using only the file name and module'} and give the main topic as a lesson title.`,
        },
      ],
      effort: 'low',
      maxTokens: 2000,
    });

    const title = result.title.replace(/^["'*#\-\s]+|["'*#\s]+$/g, '').trim();
    return title || fallbackTitle;
  } catch (err) {
    console.warn('Claude lesson title detection failed:', err);
    return fallbackTitle;
  }
}

/* -------------------------------------------------------------------------- */
/*                    Semester modules (signup / profile)                     */
/* -------------------------------------------------------------------------- */

const SemesterModulesSchema = z.object({
  modules: z.array(
    z.object({
      code: z.string().describe('Module code in the university style, e.g. "ITM 11013".'),
      name: z.string(),
      credits: z.number(),
      isElective: z.boolean(),
      topics: z.array(z.string()).describe('5-8 syllabus topics in teaching order.'),
    })
  ),
});

export interface SuggestedModule {
  code: string;
  name: string;
  credits: number;
  isElective: boolean;
  topics: string[];
}

/**
 * Suggests the typical modules for a degree / year / semester. Used during signup
 * when the built-in catalog has no (or few) modules for the student's selection.
 */
export async function suggestSemesterModules(params: {
  university: string;
  faculty: string;
  department: string;
  year: number;
  semester: number;
}): Promise<SuggestedModule[]> {
  const result = await askClaudeJson({
    schema: SemesterModulesSchema,
    system: `You are a university curriculum assistant for students in Sri Lanka and similar systems.
Suggest realistic course modules a student would take. If you are not certain of the exact
official module list, give the most typical modules for that degree and level.`,
    content: `Suggest the course modules for:
- University: ${params.university}
- Faculty: ${params.faculty}
- Degree / Department: ${params.department}
- Year ${params.year}, Semester ${params.semester}

Return 5 to 8 modules (mark optional ones as electives) with credits and syllabus topics.`,
    effort: 'low',
    maxTokens: 8000,
  });

  const seen = new Set<string>();
  return result.modules
    .map((mod, idx) => ({
      code: mod.code.trim().toUpperCase() || `MOD ${params.year}${params.semester}0${idx + 1}`,
      name: mod.name.trim(),
      credits: Number.isFinite(mod.credits) && mod.credits > 0 ? Math.round(mod.credits) : 3,
      isElective: mod.isElective,
      topics: mod.topics.map((t) => t.trim()).filter(Boolean),
    }))
    .filter((mod) => {
      if (!mod.name || seen.has(mod.code)) return false;
      seen.add(mod.code);
      return true;
    });
}
