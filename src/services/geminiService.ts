import { generateStudyPackWithClaude, isClaudeConfigured } from './aiStudyGenerator';
import type { GeneratedStudyPack } from './studyContentStore';

export type StudyPack = GeneratedStudyPack;

interface GenerateLessonStudyPackParams {
  moduleCode: string;
  moduleName: string;
  lessonTitle: string;
  materialText: string;
}

function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function buildDemoStudyPack(params: GenerateLessonStudyPackParams): StudyPack {
  const lessonTitle = params.lessonTitle || 'Study Lesson';
  const moduleName = params.moduleName || 'Study Module';
  const source = normalizeText(params.materialText) || 'the uploaded material';

  return {
    summary: `• ${lessonTitle} covers the main concepts in ${moduleName}.
• Focus on the key definitions, processes, examples, and relationships explained in ${source}.
• Review comparisons and practical applications before attempting the quiz.`,
    flashcards: [
      {
        question: `What is the main focus of ${lessonTitle}?`,
        answer: `The key concepts, definitions, and applications in ${moduleName}.`,
      },
      {
        question: `What should you review alongside ${lessonTitle}?`,
        answer: `Definitions, processes, examples, comparisons, and relevant context from ${source}.`,
      },
    ],
    quiz: [
      {
        question: `Which approach best helps you learn ${lessonTitle}?`,
        options: [
          'Active recall and review',
          'Memorizing unrelated topics',
          'Skipping all examples',
          'Avoiding practice questions',
        ],
        correctAnswer: 'Active recall and review',
        explanation: 'Active recall improves understanding and retention.',
      },
    ],
  };
}

export async function generateLessonStudyPack(
  params: GenerateLessonStudyPackParams
): Promise<StudyPack> {
  if (!isClaudeConfigured()) {
    return buildDemoStudyPack(params);
  }

  try {
    const pack = await generateStudyPackWithClaude({
      moduleCode: params.moduleCode,
      moduleName: params.moduleName,
      lessonTitle: params.lessonTitle,
      notes: params.materialText,
    });

    const demo = buildDemoStudyPack(params);
    return {
      summary: pack.summary || demo.summary,
      flashcards: pack.flashcards?.length ? pack.flashcards : demo.flashcards,
      quiz: pack.quiz?.length ? pack.quiz : demo.quiz,
    };
  } catch (err) {
    console.warn('Claude study pack generation failed:', err);
    return buildDemoStudyPack(params);
  }
}

export async function generateStudyPackFromText(
  input:
    | string
    | {
        text?: string;
        title?: string;
        contentOrNotes?: string;
        moduleCode?: string;
        moduleName?: string;
        lessonTitle?: string;
      },
  meta?: {
    moduleCode?: string;
    moduleName?: string;
    lessonTitle?: string;
  }
): Promise<StudyPack> {
  const payload =
    typeof input === 'string'
      ? {
          text: input,
          moduleCode: meta?.moduleCode ?? 'MOD',
          moduleName: meta?.moduleName ?? 'Study Module',
          lessonTitle: meta?.lessonTitle ?? 'Lecture Material',
        }
      : {
          text: input.text || input.contentOrNotes || input.title || '',
          moduleCode: input.moduleCode ?? meta?.moduleCode ?? 'MOD',
          moduleName: input.moduleName ?? meta?.moduleName ?? input.title ?? 'Study Module',
          lessonTitle:
            input.lessonTitle ?? meta?.lessonTitle ?? input.title ?? 'Lecture Material',
        };

  return generateLessonStudyPack({
    moduleCode: payload.moduleCode,
    moduleName: payload.moduleName,
    lessonTitle: payload.lessonTitle,
    materialText: payload.text,
  });
}