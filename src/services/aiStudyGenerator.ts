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
  summary?: z.infer<typeof SummarySchema>;
  flashcards?: z.infer<typeof FlashcardsSchema>;
  quiz?: z.infer<typeof QuizSchema>;
}

/** Builds a schema containing only the requested parts, so Claude writes nothing extra. */
function buildStudyPackSchema(parts: StudyPart[]) {
  const shape: Record<string, z.ZodType> = {};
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
  flashcardCount?: number;
  quizCount?: number;
  /** Which parts to generate. Defaults to all three. */
  include?: StudyPart[];
}): Promise<Partial<ClaudeStudyPack>> {
  const include = params.include?.length ? params.include : ALL_STUDY_PARTS;
  const flashcardCount = params.flashcardCount ?? 8;
  const quizCount = params.quizCount ?? 5;

  const { blocks, skipped } = await buildClaudeAttachments(params.files ?? []);

  const tasks: string[] = [];
  if (include.includes('summary')) {
    tasks.push('summary: 6-10 bullet points covering the key concepts, definitions and exam focus areas.');
  }
  if (include.includes('flashcards')) {
    tasks.push(`flashcards: exactly ${flashcardCount} active-recall cards (short question, precise answer).`);
  }
  if (include.includes('quiz')) {
    tasks.push(
      `quiz: exactly ${quizCount} multiple-choice questions with four plausible options each, one correct answer copied exactly from the options, and a short explanation.`
    );
  }

  const instructions = `Create study material for:
- Module: ${params.moduleCode} (${params.moduleName})
- Lesson: ${params.lessonTitle}
${params.notes?.trim() ? `\nStudent notes / extracted text:\n${params.notes.trim()}\n` : ''}
${blocks.length ? 'The lesson files are attached above.' : 'No lesson files are attached; rely on the notes and lesson title.'}
${skipped.length ? `These files could not be attached: ${skipped.join(', ')}.` : ''}

Produce:
${tasks.map((t, i) => `${i + 1}. ${t}`).join('\n')}`;

  const pack = (await askClaudeJson({
    schema: buildStudyPackSchema(include),
    system: STUDY_SYSTEM_PROMPT,
    content: [...blocks, { type: 'text', text: instructions }],
    effort: 'medium',
  })) as RawStudyPack;

  return normalizeStudyPack(pack);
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
      .filter((card) => card.question && card.answer);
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
      .filter((item) => item.question && item.options.length >= 2);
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
