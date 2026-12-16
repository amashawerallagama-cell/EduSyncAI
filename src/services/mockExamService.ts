import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import * as z from 'zod/v4';
import { db } from '../firebaseConfig';
import { askClaudeJson, isClaudeConfigured } from './claudeClient';
import type { StudentModuleWithLessons } from './lessonStudyService';

/**
 * Exam Mode mock exams: a full-paper practice test that covers every topic of
 * a module, scored per topic, saved to users/{uid}/mockExams.
 */

export interface MockExamQuestion {
  topic: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface MockExam {
  moduleId: string;
  moduleCode: string;
  moduleName: string;
  /** Every topic the exam was asked to cover. */
  topics: string[];
  questions: MockExamQuestion[];
  durationMinutes: number;
  source: 'ai' | 'lessons';
}

export interface MockExamTopicResult {
  topic: string;
  correct: number;
  total: number;
}

export interface MockExamResult {
  id?: string;
  moduleId: string;
  moduleCode: string;
  moduleName: string;
  scorePercent: number;
  correct: number;
  total: number;
  topicResults: MockExamTopicResult[];
  /** Topics of the module that this attempt tested. */
  topicsCovered: string[];
  totalModuleTopics: number;
  timeTakenSec: number;
  completedAt: string; // ISO
}

/** Topics a mock exam must cover: syllabus topics, plus uploaded lesson titles. */
export function getModuleExamTopics(mod: StudentModuleWithLessons): string[] {
  const seen = new Set<string>();
  const topics: string[] = [];
  const add = (title: unknown) => {
    const t = typeof title === 'string' ? title.trim() : '';
    if (!t || seen.has(t.toLowerCase())) return;
    seen.add(t.toLowerCase());
    topics.push(t);
  };
  mod.topics.forEach((t) => add(t.title));
  mod.lessons.forEach((l) => add(l.title));
  return topics;
}

/* -------------------------------------------------------------------------- */
/*                                Generation                                  */
/* -------------------------------------------------------------------------- */

const MockExamSchema = z.object({
  questions: z.array(
    z.object({
      topic: z.string().describe('Exactly one of the topic names given in the request.'),
      question: z.string(),
      options: z.array(z.string()).describe('Exactly four answer options.'),
      correctAnswer: z.string().describe('Must exactly match one of the options.'),
      explanation: z.string().describe('One or two sentences explaining the correct answer.'),
    })
  ),
});

const MOCK_EXAM_SYSTEM = `You are EduSync AI, writing university end-of-semester mock exam papers.
Write exam-style multiple-choice questions at the level of a real final exam:
mix recall, understanding, application and short scenario questions.
Every question has four plausible options and exactly one correct answer.
Base questions on the provided lesson material where available, otherwise on
standard university-level knowledge of each topic. Keep facts accurate.`;

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function matchTopic(topic: string, topics: string[]): string {
  const t = topic.trim().toLowerCase();
  return (
    topics.find((x) => x.toLowerCase() === t) ??
    topics.find((x) => x.toLowerCase().includes(t) || t.includes(x.toLowerCase())) ??
    topic.trim()
  );
}

function cleanQuestion(q: MockExamQuestion, topics: string[]): MockExamQuestion | null {
  const options = q.options.map((o) => o.trim()).filter(Boolean);
  const answer = q.correctAnswer.trim();
  const correctAnswer =
    options.find((o) => o === answer) ??
    options.find((o) => o.toLowerCase() === answer.toLowerCase());
  if (!q.question.trim() || options.length < 2 || !correctAnswer) return null;
  return {
    topic: matchTopic(q.topic, topics),
    question: q.question.trim(),
    options,
    correctAnswer,
    explanation: q.explanation?.trim() || undefined,
  };
}

async function generateWithClaude(
  mod: StudentModuleWithLessons,
  topics: string[],
  questionCount: number
): Promise<MockExamQuestion[]> {
  const perTopic = Math.max(1, Math.floor(questionCount / Math.max(1, topics.length)));
  const lessonNotes = mod.lessons
    .filter((l) => l.generated?.summary)
    .map((l) => `### ${l.title}\n${String(l.generated?.summary).slice(0, 1500)}`)
    .join('\n\n');

  const request = `Write a full mock exam for:
Module: ${mod.code} – ${mod.name}

Topics (the exam MUST cover every one of these; use these exact names in "topic"):
${topics.map((t, i) => `${i + 1}. ${t}`).join('\n')}

Write exactly ${questionCount} questions. Spread them evenly across all topics
(about ${perTopic} per topic; every topic at least once). Order them as a real paper would.
${lessonNotes ? `\nLesson summaries from the student's uploaded material:\n${lessonNotes}` : ''}`;

  const result = await askClaudeJson({
    schema: MockExamSchema,
    system: MOCK_EXAM_SYSTEM,
    content: request,
    effort: 'medium',
    maxTokens: 24000,
  });

  return result.questions
    .map((q) => cleanQuestion(q, topics))
    .filter((q): q is MockExamQuestion => q !== null);
}

/** Offline fallback: build the paper from quizzes already generated for each lesson. */
function buildFromLessonQuizzes(
  mod: StudentModuleWithLessons,
  questionCount: number
): MockExamQuestion[] {
  const pools = mod.lessons
    .map((l) =>
      shuffle(
        (l.generated?.quiz ?? []).map((q) => ({
          topic: l.title,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          explanation: q.explanation,
        }))
      )
    )
    .filter((pool) => pool.length > 0);

  // Round-robin across lessons so every lesson is covered before any repeats.
  const picked: MockExamQuestion[] = [];
  let round = 0;
  while (picked.length < questionCount && pools.some((p) => p.length > round)) {
    for (const pool of pools) {
      if (picked.length >= questionCount) break;
      if (pool[round]) picked.push(pool[round]);
    }
    round++;
  }
  return picked;
}

export function canBuildMockExam(mod: StudentModuleWithLessons): boolean {
  if (isClaudeConfigured()) return getModuleExamTopics(mod).length > 0;
  return mod.lessons.some((l) => (l.generated?.quiz?.length ?? 0) > 0);
}

export async function createMockExam(
  mod: StudentModuleWithLessons,
  questionCount: number
): Promise<MockExam> {
  const topics = getModuleExamTopics(mod);
  let questions: MockExamQuestion[] = [];
  let source: MockExam['source'] = 'ai';

  if (isClaudeConfigured() && topics.length > 0) {
    try {
      questions = await generateWithClaude(mod, topics, questionCount);
    } catch (err) {
      console.warn('AI mock exam failed, using lesson quizzes instead:', err);
    }
  }
  if (questions.length === 0) {
    source = 'lessons';
    questions = buildFromLessonQuizzes(mod, questionCount);
  }
  if (questions.length === 0) {
    throw new Error(
      'Not enough material to build a mock exam for this module yet. Add your syllabus topics or upload lesson material first.'
    );
  }

  return {
    moduleId: mod.id,
    moduleCode: mod.code,
    moduleName: mod.name,
    topics: topics.length > 0 ? topics : [...new Set(questions.map((q) => q.topic))],
    questions: questions.map((q) => ({ ...q, options: shuffle(q.options) })),
    // About 90 seconds per question, like a real MCQ paper.
    durationMinutes: Math.max(5, Math.round(questions.length * 1.5)),
    source,
  };
}

/* -------------------------------------------------------------------------- */
/*                              Scoring & saving                              */
/* -------------------------------------------------------------------------- */

export function gradeMockExam(
  exam: MockExam,
  answers: Record<number, string>,
  timeTakenSec: number
): MockExamResult {
  const byTopic = new Map<string, MockExamTopicResult>();
  let correct = 0;
  exam.questions.forEach((q, i) => {
    const entry = byTopic.get(q.topic) ?? { topic: q.topic, correct: 0, total: 0 };
    entry.total += 1;
    if (answers[i] === q.correctAnswer) {
      entry.correct += 1;
      correct += 1;
    }
    byTopic.set(q.topic, entry);
  });

  const total = exam.questions.length;
  const covered = exam.topics.filter((t) => byTopic.has(t));
  return {
    moduleId: exam.moduleId,
    moduleCode: exam.moduleCode,
    moduleName: exam.moduleName,
    scorePercent: total > 0 ? Math.round((correct / total) * 100) : 0,
    correct,
    total,
    topicResults: [...byTopic.values()],
    topicsCovered: covered.length > 0 ? covered : [...byTopic.keys()],
    totalModuleTopics: Math.max(exam.topics.length, byTopic.size),
    timeTakenSec,
    completedAt: new Date().toISOString(),
  };
}

export async function saveMockExamResult(uid: string, result: MockExamResult): Promise<string> {
  const { id: _ignored, ...data } = result;
  const ref = await addDoc(collection(db, 'users', uid, 'mockExams'), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getMockExamResults(uid: string): Promise<MockExamResult[]> {
  const snap = await getDocs(
    query(collection(db, 'users', uid, 'mockExams'), orderBy('completedAt', 'desc'))
  );
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<MockExamResult, 'id'>) }));
}

/* -------------------------------------------------------------------------- */
/*                       Readiness summary (Progress tab)                     */
/* -------------------------------------------------------------------------- */

export interface ModuleMockSummary {
  moduleId: string;
  moduleCode: string;
  moduleName: string;
  attempts: number;
  latestScore: number;
  bestScore: number;
  /** Share of the module's topics tested across all attempts (0-100). */
  coveragePercent: number;
  weakTopics: string[];
}

export interface MockExamSummary {
  modules: ModuleMockSummary[];
  /** Average of the latest score of each module attempted, or null if none. */
  averageLatestScore: number | null;
  averageCoverage: number | null;
  totalAttempts: number;
}

export function summarizeMockExams(results: MockExamResult[]): MockExamSummary {
  const sorted = [...results].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  const byModule = new Map<string, MockExamResult[]>();
  for (const r of sorted) {
    byModule.set(r.moduleId, [...(byModule.get(r.moduleId) ?? []), r]);
  }

  const modules: ModuleMockSummary[] = [...byModule.values()].map((attempts) => {
    const latest = attempts[0];
    const covered = new Set(attempts.flatMap((a) => a.topicsCovered.map((t) => t.toLowerCase())));
    const totalTopics = Math.max(...attempts.map((a) => a.totalModuleTopics), covered.size, 1);
    const weakTopics = latest.topicResults
      .filter((t) => t.total > 0 && t.correct / t.total < 0.6)
      .map((t) => t.topic);
    return {
      moduleId: latest.moduleId,
      moduleCode: latest.moduleCode,
      moduleName: latest.moduleName,
      attempts: attempts.length,
      latestScore: latest.scorePercent,
      bestScore: Math.max(...attempts.map((a) => a.scorePercent)),
      coveragePercent: Math.min(100, Math.round((covered.size / totalTopics) * 100)),
      weakTopics,
    };
  });

  const avg = (values: number[]) =>
    values.length > 0 ? Math.round(values.reduce((s, v) => s + v, 0) / values.length) : null;

  return {
    modules,
    averageLatestScore: avg(modules.map((m) => m.latestScore)),
    averageCoverage: avg(modules.map((m) => m.coveragePercent)),
    totalAttempts: results.length,
  };
}
