import { generateWithFallback } from './aiStudyGenerator';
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
  const geminiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() || '';
  const groqKey = process.env.EXPO_PUBLIC_GROQ_API_KEY?.trim() || '';

  if (!geminiKey && !groqKey) {
    return buildDemoStudyPack(params);
  }

  const prompt = `You are an academic study assistant.
Generate exam-focused study material for:
- Module: ${params.moduleCode} (${params.moduleName})
- Lesson: ${params.lessonTitle}
- Source material: ${params.materialText}

Return ONLY valid JSON matching this exact structure:
{
  "summary": "Clear study summary",
  "flashcards": [
    { "question": "Recall question", "answer": "Concise answer" }
  ],
  "quiz": [
    {
      "question": "Multiple-choice question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Exact matching option",
      "explanation": "Short explanation"
    }
  ]
}`;

  try {
    const response = await generateWithFallback(geminiKey, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.35,
        maxOutputTokens: 3000,
        responseMimeType: 'application/json',
      },
    });

    const rawText =
      response.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || '';
    const cleanedText = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleanedText);

    const flashcards = Array.isArray(parsed.flashcards)
      ? parsed.flashcards
          .filter(
            (item: any) =>
              normalizeText(item?.question) && normalizeText(item?.answer)
          )
          .map((item: any) => ({
            question: normalizeText(item.question),
            answer: normalizeText(item.answer),
          }))
      : [];

    const quiz = Array.isArray(parsed.quiz)
      ? parsed.quiz
          .filter(
            (item: any) =>
              normalizeText(item?.question) && Array.isArray(item?.options)
          )
          .map((item: any) => {
            const options = item.options
              .map((option: unknown) => normalizeText(option))
              .filter(Boolean);
            return {
              question: normalizeText(item.question),
              options,
              correctAnswer:
                normalizeText(item.correctAnswer) || options[0] || '',
              explanation: normalizeText(item.explanation) || undefined,
            };
          })
      : [];

    return {
      summary: normalizeText(parsed.summary),
      flashcards,
      quiz,
    };
  } catch {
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