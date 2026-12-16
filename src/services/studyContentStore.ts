export interface StudyQuizItem {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface StudyFlashcardItem {
  question: string;
  answer: string;
}

export interface GeneratedStudyPack {
  summary: string;
  flashcards: StudyFlashcardItem[];
  quiz: StudyQuizItem[];
}

export type FlashcardRating = 'hard' | 'good' | 'easy';

export interface LessonFlashcardProgress {
  moduleId: string;
  lessonId: string;
  lessonTitle: string;
  /** Rating given to each card, by card index. The source of truth. */
  ratings: Record<number, FlashcardRating>;
  /** Card to show when the student comes back. */
  position: number;
  totalCards: number;
  /** Identifies the generated deck; progress resets if the deck is regenerated. */
  contentVersion?: string;
  /** Derived from `ratings`. */
  reviewedIndices: number[];
  /** Derived from `ratings` (one per card, so re-rating never double counts). */
  ratingsCount: Record<FlashcardRating, number>;
  lastUpdated: number;
}

export interface LessonQuizProgress {
  moduleId: string;
  lessonId: string;
  lessonTitle: string;
  /** Chosen option for each answered question, by question index. */
  answers: Record<number, string>;
  /** Correct / wrong for each answered question. */
  results: Record<number, boolean>;
  contentVersion?: string;
  /** Derived. */
  answeredIndices: number[];
  correctCount: number;
  totalQuestions: number;
  lastUpdated: number;
}

export interface StudyProgressSnapshot {
  totalReviewed: number;
  byRating: Record<FlashcardRating, number>;
  byLessonKey: Record<string, LessonFlashcardProgress>;
  totalQuizAnswered: number;
  totalQuizCorrect: number;
  quizByLessonKey: Record<string, LessonQuizProgress>;
  completedSummariesCount: number;
  completedSummaryKeys: string[];
}

/** Everything saved for one lesson (one document / cache entry per lesson). */
export interface LessonProgressRecord {
  moduleId: string;
  lessonId: string;
  lessonTitle: string;
  flashcards: LessonFlashcardProgress | null;
  quiz: LessonQuizProgress | null;
  summaryRead: boolean;
  summaryReadAt: number;
}

/** Saves progress somewhere durable (set by studyProgressSync). */
export interface StudyProgressPersistence {
  save(record: LessonProgressRecord): void;
}

function withFlashcardDerived(
  p: Omit<LessonFlashcardProgress, 'reviewedIndices' | 'ratingsCount'>
): LessonFlashcardProgress {
  const ratingsCount: Record<FlashcardRating, number> = { hard: 0, good: 0, easy: 0 };
  const reviewedIndices: number[] = [];
  for (const [idx, rating] of Object.entries(p.ratings)) {
    const i = Number(idx);
    if (!Number.isInteger(i) || i < 0 || i >= p.totalCards) continue;
    if (rating !== 'hard' && rating !== 'good' && rating !== 'easy') continue;
    reviewedIndices.push(i);
    ratingsCount[rating] += 1;
  }
  reviewedIndices.sort((a, b) => a - b);
  return { ...p, reviewedIndices, ratingsCount };
}

function withQuizDerived(
  p: Omit<LessonQuizProgress, 'answeredIndices' | 'correctCount'>
): LessonQuizProgress {
  const answeredIndices: number[] = [];
  let correctCount = 0;
  for (const idx of Object.keys(p.answers)) {
    const i = Number(idx);
    if (!Number.isInteger(i) || i < 0 || i >= p.totalQuestions) continue;
    answeredIndices.push(i);
    if (p.results[i]) correctCount += 1;
  }
  answeredIndices.sort((a, b) => a - b);
  return { ...p, answeredIndices, correctCount };
}

/** Rebuilds derived fields for progress loaded from storage (and drops bad data). */
export function normalizeFlashcardProgress(raw: any): LessonFlashcardProgress | null {
  if (!raw || typeof raw !== 'object' || !raw.moduleId || !raw.lessonId) return null;
  const ratings: Record<number, FlashcardRating> = {};
  for (const [k, v] of Object.entries(raw.ratings ?? {})) {
    if (v === 'hard' || v === 'good' || v === 'easy') ratings[Number(k)] = v;
  }
  return withFlashcardDerived({
    moduleId: String(raw.moduleId),
    lessonId: String(raw.lessonId),
    lessonTitle: String(raw.lessonTitle ?? ''),
    ratings,
    position: Number(raw.position) || 0,
    totalCards: Number(raw.totalCards) || 0,
    contentVersion: raw.contentVersion ? String(raw.contentVersion) : undefined,
    lastUpdated: Number(raw.lastUpdated) || 0,
  });
}

export function normalizeQuizProgress(raw: any): LessonQuizProgress | null {
  if (!raw || typeof raw !== 'object' || !raw.moduleId || !raw.lessonId) return null;
  const answers: Record<number, string> = {};
  const results: Record<number, boolean> = {};
  for (const [k, v] of Object.entries(raw.answers ?? {})) {
    if (typeof v === 'string') answers[Number(k)] = v;
  }
  for (const [k, v] of Object.entries(raw.results ?? {})) {
    results[Number(k)] = v === true;
  }
  return withQuizDerived({
    moduleId: String(raw.moduleId),
    lessonId: String(raw.lessonId),
    lessonTitle: String(raw.lessonTitle ?? ''),
    answers,
    results,
    totalQuestions: Number(raw.totalQuestions) || 0,
    contentVersion: raw.contentVersion ? String(raw.contentVersion) : undefined,
    lastUpdated: Number(raw.lastUpdated) || 0,
  });
}

type StudyStoreListener = () => void;

class StudyContentStore {
  private byModuleId: Record<string, GeneratedStudyPack> = {};
  private byLessonKey: Record<string, GeneratedStudyPack> = {};
  private progressByLessonKey: Record<string, LessonFlashcardProgress> = {};
  private quizProgressByLessonKey: Record<string, LessonQuizProgress> = {};
  private readSummariesSet = new Set<string>();
  private summaryReadAt: Record<string, number> = {};
  private lessonTitles: Record<string, string> = {};
  private persistence: StudyProgressPersistence | null = null;
  private latestPack: GeneratedStudyPack | null = null;
  private latestModuleId: string | null = null;
  private listeners = new Set<StudyStoreListener>();

  private makeLessonKey(moduleId: string, lessonId: string): string {
    return `${moduleId}::${lessonId}`;
  }

  setLessonContent(
    moduleId: string,
    lessonId: string,
    pack: GeneratedStudyPack
  ) {
    this.byLessonKey[this.makeLessonKey(moduleId, lessonId)] = pack;
    this.byModuleId[moduleId] = pack;
    this.latestPack = pack;
    this.latestModuleId = moduleId;
    this.emit();
  }

  setModuleContent(moduleId: string, pack: GeneratedStudyPack) {
    this.byModuleId[moduleId] = pack;
    this.latestPack = pack;
    this.latestModuleId = moduleId;
    this.emit();
  }

  getLessonContent(
    moduleId?: string,
    lessonId?: string
  ): GeneratedStudyPack | null {
    if (moduleId && lessonId) {
      const lessonPack =
        this.byLessonKey[this.makeLessonKey(moduleId, lessonId)];
      if (lessonPack) return lessonPack;
    }
    return this.getModuleContent(moduleId);
  }

  getModuleContent(moduleId?: string): GeneratedStudyPack | null {
    if (moduleId && this.byModuleId[moduleId]) {
      return this.byModuleId[moduleId];
    }
    return this.latestPack;
  }

  getLatestModuleId(): string | null {
    return this.latestModuleId;
  }

  getAllModuleContents(): Record<string, GeneratedStudyPack> {
    return this.byModuleId;
  }

  markSummaryRead(moduleId?: string, lessonId?: string) {
    if (!moduleId || !lessonId) return;
    const key = this.makeLessonKey(moduleId, lessonId);
    if (!this.readSummariesSet.has(key)) {
      this.readSummariesSet.add(key);
      this.summaryReadAt[key] = Date.now();
      this.persist(moduleId, lessonId);
      this.emit();
    }
  }

  isSummaryRead(moduleId?: string, lessonId?: string): boolean {
    if (!moduleId || !lessonId) return false;
    return this.readSummariesSet.has(this.makeLessonKey(moduleId, lessonId));
  }

  /**
   * Saves a card rating. Re-rating a card replaces its old rating.
   * The next position is the next card not yet reviewed (wrapping around).
   */
  recordFlashcardReview(params: {
    moduleId: string;
    lessonId: string;
    lessonTitle: string;
    cardIndex: number;
    rating: FlashcardRating;
    totalCards: number;
    contentVersion?: string;
  }): LessonFlashcardProgress {
    const { moduleId, lessonId, lessonTitle, cardIndex, rating, totalCards } = params;
    const key = this.makeLessonKey(moduleId, lessonId);
    const existing = this.currentFlashcards(key, params.contentVersion);

    const ratings = { ...(existing?.ratings ?? {}), [cardIndex]: rating };
    let position = (cardIndex + 1) % Math.max(1, totalCards);
    for (let step = 0; step < totalCards; step++) {
      const candidate = (cardIndex + 1 + step) % totalCards;
      if (ratings[candidate] === undefined) {
        position = candidate;
        break;
      }
    }

    const next = withFlashcardDerived({
      moduleId,
      lessonId,
      lessonTitle,
      ratings,
      position,
      totalCards,
      contentVersion: params.contentVersion,
      lastUpdated: Date.now(),
    });
    this.progressByLessonKey[key] = next;
    this.lessonTitles[key] = lessonTitle;
    this.persist(moduleId, lessonId);
    this.emit();
    return next;
  }

  /** Remembers which card is open (e.g. after Previous / Next). */
  setFlashcardPosition(moduleId: string, lessonId: string, position: number) {
    const key = this.makeLessonKey(moduleId, lessonId);
    const existing = this.progressByLessonKey[key];
    if (!existing || existing.position === position) return;
    this.progressByLessonKey[key] = { ...existing, position, lastUpdated: Date.now() };
    this.persist(moduleId, lessonId);
    this.emit();
  }

  resetLessonFlashcardProgress(moduleId?: string, lessonId?: string) {
    if (!moduleId || !lessonId) return;
    const key = this.makeLessonKey(moduleId, lessonId);
    const existing = this.progressByLessonKey[key];
    if (!existing) return;
    // Keep an empty, newer record (not a delete) so older saved data can't come back.
    this.progressByLessonKey[key] = withFlashcardDerived({
      ...existing,
      ratings: {},
      position: 0,
      lastUpdated: Date.now(),
    });
    this.persist(moduleId, lessonId);
    this.emit();
  }

  /**
   * Progress for the deck currently shown. Returns null if the saved progress
   * belongs to an older (regenerated) deck.
   */
  getLessonProgress(
    moduleId?: string,
    lessonId?: string,
    contentVersion?: string
  ): LessonFlashcardProgress | null {
    if (!moduleId || !lessonId) return null;
    return this.currentFlashcards(this.makeLessonKey(moduleId, lessonId), contentVersion);
  }

  private currentFlashcards(key: string, contentVersion?: string) {
    const p = this.progressByLessonKey[key];
    if (!p) return null;
    if (contentVersion && p.contentVersion && p.contentVersion !== contentVersion) return null;
    return p;
  }

  private currentQuiz(key: string, contentVersion?: string) {
    const p = this.quizProgressByLessonKey[key];
    if (!p) return null;
    if (contentVersion && p.contentVersion && p.contentVersion !== contentVersion) return null;
    return p;
  }

  /** Saves a quiz answer. A question can only be answered once until reset. */
  recordQuizAnswer(params: {
    moduleId: string;
    lessonId: string;
    lessonTitle: string;
    questionIndex: number;
    selectedOption: string;
    isCorrect: boolean;
    totalQuestions: number;
    contentVersion?: string;
  }) {
    const { moduleId, lessonId, lessonTitle, questionIndex, totalQuestions } = params;
    const key = this.makeLessonKey(moduleId, lessonId);
    const existing = this.currentQuiz(key, params.contentVersion);
    if (existing?.answers[questionIndex] !== undefined) return;

    this.quizProgressByLessonKey[key] = withQuizDerived({
      moduleId,
      lessonId,
      lessonTitle,
      answers: { ...(existing?.answers ?? {}), [questionIndex]: params.selectedOption },
      results: { ...(existing?.results ?? {}), [questionIndex]: params.isCorrect },
      totalQuestions,
      contentVersion: params.contentVersion,
      lastUpdated: Date.now(),
    });
    this.lessonTitles[key] = lessonTitle;
    this.persist(moduleId, lessonId);
    this.emit();
  }

  resetLessonQuizProgress(moduleId?: string, lessonId?: string) {
    if (!moduleId || !lessonId) return;
    const key = this.makeLessonKey(moduleId, lessonId);
    const existing = this.quizProgressByLessonKey[key];
    if (!existing) return;
    this.quizProgressByLessonKey[key] = withQuizDerived({
      ...existing,
      answers: {},
      results: {},
      lastUpdated: Date.now(),
    });
    this.persist(moduleId, lessonId);
    this.emit();
  }

  getLessonQuizProgress(
    moduleId?: string,
    lessonId?: string,
    contentVersion?: string
  ): LessonQuizProgress | null {
    if (!moduleId || !lessonId) return null;
    return this.currentQuiz(this.makeLessonKey(moduleId, lessonId), contentVersion);
  }

  /* ----------------------------- Persistence ----------------------------- */

  setPersistence(persistence: StudyProgressPersistence | null) {
    this.persistence = persistence;
  }

  /** Clears all progress (e.g. on sign-out or before loading another account). */
  clearProgress() {
    this.progressByLessonKey = {};
    this.quizProgressByLessonKey = {};
    this.readSummariesSet = new Set();
    this.summaryReadAt = {};
    this.lessonTitles = {};
    this.emit();
  }

  /** Loads saved records; for each part, the newer of saved vs. in-memory wins. */
  loadProgressRecords(records: LessonProgressRecord[]) {
    let changed = false;
    for (const r of records) {
      const key = this.makeLessonKey(r.moduleId, r.lessonId);
      const flash = normalizeFlashcardProgress(r.flashcards);
      if (flash && flash.lastUpdated > (this.progressByLessonKey[key]?.lastUpdated ?? -1)) {
        this.progressByLessonKey[key] = flash;
        changed = true;
      }
      const quiz = normalizeQuizProgress(r.quiz);
      if (quiz && quiz.lastUpdated > (this.quizProgressByLessonKey[key]?.lastUpdated ?? -1)) {
        this.quizProgressByLessonKey[key] = quiz;
        changed = true;
      }
      if (r.summaryRead && !this.readSummariesSet.has(key)) {
        this.readSummariesSet.add(key);
        this.summaryReadAt[key] = r.summaryReadAt || 0;
        changed = true;
      }
      if (r.lessonTitle) this.lessonTitles[key] = r.lessonTitle;
    }
    if (changed) this.emit();
  }

  getProgressRecord(moduleId: string, lessonId: string): LessonProgressRecord {
    const key = this.makeLessonKey(moduleId, lessonId);
    const flashcards = this.progressByLessonKey[key] ?? null;
    const quiz = this.quizProgressByLessonKey[key] ?? null;
    return {
      moduleId,
      lessonId,
      lessonTitle:
        flashcards?.lessonTitle || quiz?.lessonTitle || this.lessonTitles[key] || '',
      flashcards,
      quiz,
      summaryRead: this.readSummariesSet.has(key),
      summaryReadAt: this.summaryReadAt[key] ?? 0,
    };
  }

  getAllProgressRecords(): LessonProgressRecord[] {
    const keys = new Set([
      ...Object.keys(this.progressByLessonKey),
      ...Object.keys(this.quizProgressByLessonKey),
      ...this.readSummariesSet,
    ]);
    return [...keys].map((key) => {
      const [moduleId, lessonId] = key.split('::');
      return this.getProgressRecord(moduleId, lessonId);
    });
  }

  private persist(moduleId: string, lessonId: string) {
    this.persistence?.save(this.getProgressRecord(moduleId, lessonId));
  }

  getProgressSummary(moduleId?: string): StudyProgressSnapshot {
    const flashcardEntries = Object.values(this.progressByLessonKey).filter(
      (item) => (moduleId ? item.moduleId === moduleId : true)
    );
    const quizEntries = Object.values(this.quizProgressByLessonKey).filter(
      (item) => (moduleId ? item.moduleId === moduleId : true)
    );

    const byRating: Record<FlashcardRating, number> = {
      hard: 0,
      good: 0,
      easy: 0,
    };
    const byLessonKey: Record<string, LessonFlashcardProgress> = {};
    let totalReviewed = 0;

    for (const entry of flashcardEntries) {
      byLessonKey[this.makeLessonKey(entry.moduleId, entry.lessonId)] = entry;
      byRating.hard += entry.ratingsCount.hard;
      byRating.good += entry.ratingsCount.good;
      byRating.easy += entry.ratingsCount.easy;
      totalReviewed += entry.reviewedIndices.length;
    }

    const quizByLessonKey: Record<string, LessonQuizProgress> = {};
    let totalQuizAnswered = 0;
    let totalQuizCorrect = 0;

    for (const qEntry of quizEntries) {
      quizByLessonKey[this.makeLessonKey(qEntry.moduleId, qEntry.lessonId)] =
        qEntry;
      totalQuizAnswered += qEntry.answeredIndices.length;
      totalQuizCorrect += qEntry.correctCount;
    }

    const completedSummaryKeys = Array.from(this.readSummariesSet).filter(
      (key) => {
        if (!moduleId) return true;
        return key.startsWith(`${moduleId}::`);
      }
    );

    return {
      totalReviewed,
      byRating,
      byLessonKey,
      totalQuizAnswered,
      totalQuizCorrect,
      quizByLessonKey,
      completedSummariesCount: completedSummaryKeys.length,
      completedSummaryKeys,
    };
  }

  subscribe(listener: StudyStoreListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }
}

export const studyContentStore = new StudyContentStore();