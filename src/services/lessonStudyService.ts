import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebaseConfig';
import {
  buildPartsFromMaterialUris,
  GeminiPart,
  generateWithFallback,
} from './aiStudyGenerator';

export interface UploadedLessonMaterial {
  id: string;
  name: string;
  uri: string;
  mimeType?: string;
  size?: number;
  uploadedAt: string;
  notesText?: string;
}

export interface QuizQuestionItem {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface FlashcardItem {
  question: string;
  answer: string;
}

export interface LessonGeneratedContent {
  summary: string;
  quiz: QuizQuestionItem[];
  flashcards: FlashcardItem[];
  updatedAt: string;
}

export interface ModuleLesson {
  id: string;
  title: string;
  order: number;
  materials: UploadedLessonMaterial[];
  generated?: LessonGeneratedContent;
}

export interface StudentModuleWithLessons {
  id: string;
  code: string;
  name: string;
  credits?: number;
  examDate?: string | null;
  topics: { id?: string; title: string; completed?: boolean; studied?: boolean }[];
  lessons: ModuleLesson[];
}

const GEMINI_API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY?.trim() || '';
const GROQ_API_KEY = process.env.EXPO_PUBLIC_GROQ_API_KEY?.trim() || '';
const DEMO_MODE = process.env.EXPO_PUBLIC_DEMO_MODE?.trim() === 'true';

function buildDemoStudyContent(params: {
  moduleCode: string;
  moduleName: string;
  lesson: ModuleLesson;
  materialNames: string;
  extraNotes?: string;
}): LessonGeneratedContent {
  const { moduleCode, moduleName, lesson, materialNames, extraNotes } = params;
  const sourceLabel =
    materialNames || extraNotes?.trim() || `${lesson.title} lecture notes`;

  const summary = [
    `• Overview (${moduleCode} - ${moduleName}): This lesson on "${lesson.title}" highlights the core concepts, key definitions, and exam-relevant principles from ${sourceLabel}.`,
    `• Core Concepts & Structure: Group key definitions, workflows, and examples into clear points so they are quick to review before exams.`,
    `• Exam Focus Areas: Pay close attention to comparisons, trade-offs, edge cases, and how concepts connect across ${moduleCode}.`,
    `• Study Flow: Read the summary first, practice active recall with the flashcards, and verify understanding using the quiz.`,
  ].join('\n');

  const flashcards: FlashcardItem[] = [
    {
      question: `What is the main focus of "${lesson.title}" in ${moduleCode}?`,
      answer: `Core concepts, key terminology, and practical applications covered in ${sourceLabel} for ${moduleName}.`,
    },
    {
      question: `How can you organize notes effectively for ${lesson.title}?`,
      answer: `Structure definitions, processes, and examples into short bullet points with clear headings for fast revision.`,
    },
    {
      question: `Why compare related concepts in ${moduleCode}?`,
      answer: `Comparing similar terms clarifies differences, trade-offs, and proper use cases tested in exams.`,
    },
    {
      question: `How do you test active recall for ${lesson.title}?`,
      answer: `Explain the key takeaways in your own words without checking ${sourceLabel}, then take the practice quiz.`,
    },
    {
      question: `What should you check when reviewing examples in ${sourceLabel}?`,
      answer: `Trace inputs, steps, and outcomes to see how theory applies to real scenarios.`,
    },
    {
      question: `How does "${lesson.title}" support ${moduleName} preparation?`,
      answer: `It builds foundational concepts for ${moduleCode} and prepares you for later lessons and assessments.`,
    },
  ];

  const quiz: QuizQuestionItem[] = [
    {
      question: `Which study strategy best reinforces "${lesson.title}" from ${sourceLabel}?`,
      options: [
        'Reviewing key takeaways and testing recall with flashcards and quizzes',
        'Reading only once without revisiting key terms',
        'Memorizing unrelated topics outside the module',
        'Skipping practice questions until exam day',
      ],
      correctAnswer:
        'Reviewing key takeaways and testing recall with flashcards and quizzes',
      explanation:
        'Active recall and spaced practice strengthen long-term retention.',
    },
    {
      question: `What is most important when preparing for ${moduleCode} (${moduleName}) exams?`,
      options: [
        'Understanding definitions, comparisons, and applied scenarios',
        'Ignoring lesson headings and examples',
        'Relying only on guesswork',
        'Avoiding review of uploaded study materials',
      ],
      correctAnswer:
        'Understanding definitions, comparisons, and applied scenarios',
      explanation:
        'Assessments typically test both core definitions and practical application.',
    },
    {
      question: `How do flashcards help during revision for ${lesson.title}?`,
      options: [
        'They prompt active recall of key concepts and answers',
        'They replace lectures and coursework',
        'They convert PDFs into spreadsheets',
        'They clear saved progress',
      ],
      correctAnswer:
        'They prompt active recall of key concepts and answers',
      explanation:
        'Flashcards support quick, repeated self-testing on specific points.',
    },
    {
      question: `What should you do after answering a quiz question incorrectly on ${lesson.title}?`,
      options: [
        'Read the explanation and revisit the matching summary point',
        'Ignore the mistake and move on',
        'Close the module without reviewing',
        'Skip the remaining questions',
      ],
      correctAnswer:
        'Read the explanation and revisit the matching summary point',
      explanation:
        'Reviewing explanations pinpoints weak areas for targeted revision.',
    },
  ];

  return {
    summary,
    flashcards,
    quiz,
    updatedAt: new Date().toISOString(),
  };
}

export async function getUserModulesWithLessons(
  uid: string
): Promise<StudentModuleWithLessons[]> {
  const modSnap = await getDocs(collection(db, 'users', uid, 'modules'));
  const result: StudentModuleWithLessons[] = [];

  for (const modDoc of modSnap.docs) {
    const raw = modDoc.data() as any;
    const topics = Array.isArray(raw.topics) ? raw.topics : [];

    const lessonSnap = await getDocs(
      collection(db, 'users', uid, 'modules', modDoc.id, 'lessons')
    );

    let lessons: ModuleLesson[] = lessonSnap.docs.map((lDoc, idx) => {
      const lData = lDoc.data() as any;
      return {
        id: lDoc.id,
        title: String(lData.title || `Lesson ${idx + 1}`),
        order: typeof lData.order === 'number' ? lData.order : idx + 1,
        materials: Array.isArray(lData.materials) ? lData.materials : [],
        generated: lData.generated || undefined,
      };
    });

    if (lessons.length === 0) {
      const baseTitles =
        topics.length > 0
          ? topics.map((t: any, i: number) => `Lesson ${i + 1}: ${t.title}`)
          : [
              'Lesson 1: Core Concepts',
              'Lesson 2: Key Principles',
              'Lesson 3: Exam Revision',
            ];

      lessons = [];
      for (let i = 0; i < baseTitles.length; i++) {
        const lessonId = `lesson-${i + 1}`;
        const newLesson: ModuleLesson = {
          id: lessonId,
          title: baseTitles[i],
          order: i + 1,
          materials: [],
        };
        await setDoc(
          doc(db, 'users', uid, 'modules', modDoc.id, 'lessons', lessonId),
          {
            ...newLesson,
            createdAt: serverTimestamp(),
          }
        );
        lessons.push(newLesson);
      }
    } else {
      lessons.sort((a, b) => a.order - b.order);
    }

    result.push({
      id: modDoc.id,
      code: String(raw.code || modDoc.id),
      name: String(raw.name || raw.title || 'Module'),
      credits: typeof raw.credits === 'number' ? raw.credits : 3,
      examDate: raw.examDate ?? null,
      topics,
      lessons,
    });
  }

  return result;
}

export async function addLessonToModule(
  uid: string,
  moduleId: string,
  title: string,
  nextOrder: number
): Promise<ModuleLesson> {
  const lessonId = `lesson-${Date.now()}`;
  const lesson: ModuleLesson = {
    id: lessonId,
    title: title.trim() || `Lesson ${nextOrder}`,
    order: nextOrder,
    materials: [],
  };

  await setDoc(
    doc(db, 'users', uid, 'modules', moduleId, 'lessons', lessonId),
    {
      ...lesson,
      createdAt: serverTimestamp(),
    }
  );

  return lesson;
}

export async function appendMaterialToLesson(
  uid: string,
  moduleId: string,
  lessonId: string,
  material: Omit<UploadedLessonMaterial, 'id'>
): Promise<UploadedLessonMaterial[]> {
  const lessonRef = doc(
    db,
    'users',
    uid,
    'modules',
    moduleId,
    'lessons',
    lessonId
  );
  const snap = await getDoc(lessonRef);
  const existing: UploadedLessonMaterial[] = snap.exists()
    ? Array.isArray((snap.data() as any).materials)
      ? (snap.data() as any).materials
      : []
    : [];

  const materialWithId: UploadedLessonMaterial = {
    ...material,
    id: doc(
      collection(
        db,
        'users',
        uid,
        'modules',
        moduleId,
        'lessons',
        lessonId,
        'materials'
      )
    ).id,
  };
  const updated = [...existing, materialWithId];
  await setDoc(
    lessonRef,
    {
      materials: updated,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  return updated;
}

export async function generateLessonStudyItems(params: {
  uid: string;
  moduleId: string;
  moduleCode: string;
  moduleName: string;
  lesson: ModuleLesson;
  extraNotes?: string;
}): Promise<LessonGeneratedContent> {
  const { uid, moduleId, moduleCode, moduleName, lesson, extraNotes } = params;

  const materialNames = lesson.materials.map((m) => m.name).join(', ');
  const demoFallback = buildDemoStudyContent({
    moduleCode,
    moduleName,
    lesson,
    materialNames,
    extraNotes,
  });

  let generated: LessonGeneratedContent;

  if (DEMO_MODE || (!GEMINI_API_KEY && !GROQ_API_KEY)) {
    generated = demoFallback;
  } else {
    try {
      const combinedNotes = [
        extraNotes?.trim(),
        ...lesson.materials.map((m) => m.notesText).filter(Boolean),
        materialNames ? `Uploaded files: ${materialNames}` : '',
        `Module: ${moduleCode} - ${moduleName}`,
        `Lesson: ${lesson.title}`,
      ]
        .filter(Boolean)
        .join('\n');

      const promptText = `
You are an academic study assistant for EduSync AI.
Generate exam-focused study material for:
- Module: ${moduleCode} (${moduleName})
- Lesson: ${lesson.title}
- Context / Notes: ${combinedNotes}

Return ONLY valid JSON matching this exact structure:
{
  "summary": "Clear, structured study summary using concise bullet points and key takeaways.",
  "flashcards": [
    { "question": "Clear recall question", "answer": "Accurate, concise answer" }
  ],
  "quiz": [
    {
      "question": "Multiple choice question",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctAnswer": "Exact matching option string",
      "explanation": "Short explanation"
    }
  ]
}
Provide 6 flashcards and 4 multiple-choice quiz questions.
`;

      const fileParts = GEMINI_API_KEY
        ? await buildPartsFromMaterialUris(lesson.materials)
        : [];
      const parts: GeminiPart[] = [{ text: promptText }, ...fileParts];

      const data = await generateWithFallback(GEMINI_API_KEY, {
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.35,
          maxOutputTokens: 3000,
          responseMimeType: 'application/json',
        },
      });

      const rawText: string =
        data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const cleanedJson = rawText.replace(/```json|```/g, '').trim();

      let parsed: any = {};
      try {
        parsed = JSON.parse(cleanedJson);
      } catch {
        parsed = {};
      }

      const summary =
        typeof parsed?.summary === 'string' && parsed.summary.trim()
          ? parsed.summary.trim()
          : '';

      const flashcards: FlashcardItem[] = Array.isArray(parsed?.flashcards)
        ? parsed.flashcards
            .filter((f: any) => f?.question && f?.answer)
            .map((f: any) => ({
              question: String(f.question).trim(),
              answer: String(f.answer).trim(),
            }))
        : [];

      const quiz: QuizQuestionItem[] = Array.isArray(parsed?.quiz)
        ? parsed.quiz
            .filter((q: any) => q?.question && Array.isArray(q?.options))
            .map((q: any) => ({
              question: String(q.question).trim(),
              options: q.options.map((opt: any) => String(opt)),
              correctAnswer: String(q.correctAnswer || q.options[0] || ''),
              explanation: q.explanation
                ? String(q.explanation).trim()
                : undefined,
            }))
        : [];

      generated = {
        summary: summary || demoFallback.summary,
        flashcards: flashcards.length > 0 ? flashcards : demoFallback.flashcards,
        quiz: quiz.length > 0 ? quiz : demoFallback.quiz,
        updatedAt: new Date().toISOString(),
      };
    } catch {
      generated = demoFallback;
    }
  }

  const lessonRef = doc(
    db,
    'users',
    uid,
    'modules',
    moduleId,
    'lessons',
    lesson.id
  );
  await updateDoc(lessonRef, {
    generated,
    updatedAt: serverTimestamp(),
  });

  return generated;
}