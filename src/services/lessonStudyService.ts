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
import { Directory, File, Paths } from 'expo-file-system';
import {
  ALL_STUDY_PARTS,
  generateStudyPackWithClaude,
  isClaudeConfigured,
  StudyPart,
} from './aiStudyGenerator';

export type { StudyPart } from './aiStudyGenerator';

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

    // Lessons come only from uploaded material. Older versions auto-created empty
    // placeholder lessons from the syllabus; hide those until they get content.
    lessons = lessons
      .filter((lesson) => lesson.materials.length > 0 || Boolean(lesson.generated))
      .sort((a, b) => a.order - b.order);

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

/**
 * Copies a picked file into the app's documents folder. The document picker's
 * cache copy can be deleted by the OS, which would break later AI generation.
 */
export async function persistPickedFile(
  moduleId: string,
  asset: { uri: string; name: string }
): Promise<string> {
  try {
    const dir = new Directory(Paths.document, 'lesson-materials', moduleId);
    dir.create({ intermediates: true, idempotent: true });
    const safeName = asset.name.replace(/[^a-z0-9._-]+/gi, '_');
    const destination = new File(dir, `${Date.now()}-${safeName}`);
    await new File(asset.uri).copy(destination);
    return destination.uri;
  } catch (err) {
    console.warn('Could not persist picked file, using picker URI:', err);
    return asset.uri;
  }
}

/** Creates the next numbered lesson in a module from an uploaded PDF. */
export async function createLessonFromMaterial(params: {
  uid: string;
  moduleId: string;
  title: string;
  order: number;
  material: Omit<UploadedLessonMaterial, 'id'>;
}): Promise<ModuleLesson> {
  const lesson = await addLessonToModule(
    params.uid,
    params.moduleId,
    params.title,
    params.order
  );
  const materials = await appendMaterialToLesson(
    params.uid,
    params.moduleId,
    lesson.id,
    params.material
  );
  return { ...lesson, materials };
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

/**
 * Generates study content for one lesson. Pass `parts` to generate only the
 * summary, flashcards and/or quiz; other parts already saved are kept.
 * Throws if Claude fails, so the UI can show an error instead of fake content.
 */
export async function generateLessonStudyItems(params: {
  uid: string;
  moduleId: string;
  moduleCode: string;
  moduleName: string;
  lesson: ModuleLesson;
  extraNotes?: string;
  parts?: StudyPart[];
}): Promise<LessonGeneratedContent> {
  const { uid, moduleId, moduleCode, moduleName, lesson, extraNotes } = params;
  const parts = params.parts?.length ? params.parts : ALL_STUDY_PARTS;

  const existing: LessonGeneratedContent = lesson.generated ?? {
    summary: '',
    flashcards: [],
    quiz: [],
    updatedAt: '',
  };

  let fresh: Partial<Pick<LessonGeneratedContent, 'summary' | 'flashcards' | 'quiz'>>;

  if (DEMO_MODE || !isClaudeConfigured()) {
    const demo = buildDemoStudyContent({
      moduleCode,
      moduleName,
      lesson,
      materialNames: lesson.materials.map((m) => m.name).join(', '),
      extraNotes,
    });
    fresh = {
      ...(parts.includes('summary') ? { summary: demo.summary } : {}),
      ...(parts.includes('flashcards') ? { flashcards: demo.flashcards } : {}),
      ...(parts.includes('quiz') ? { quiz: demo.quiz } : {}),
    };
  } else {
    const notes = [
      extraNotes?.trim(),
      ...lesson.materials.map((m) => m.notesText).filter(Boolean),
    ]
      .filter(Boolean)
      .join('\n\n');

    fresh = await generateStudyPackWithClaude({
      moduleCode,
      moduleName,
      lessonTitle: lesson.title,
      notes,
      files: lesson.materials,
      // No fixed counts: Claude sizes the summary, flashcards and quiz to the lesson.
      include: parts,
    });

    const missing = parts.filter((part) =>
      part === 'summary' ? !fresh.summary : !(fresh[part]?.length)
    );
    if (missing.length === parts.length) {
      throw new Error('Claude returned empty study content. Please try again.');
    }
  }

  const generated: LessonGeneratedContent = {
    summary: fresh.summary ?? existing.summary ?? '',
    flashcards: fresh.flashcards ?? existing.flashcards ?? [],
    quiz: fresh.quiz ?? existing.quiz ?? [],
    updatedAt: new Date().toISOString(),
  };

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
