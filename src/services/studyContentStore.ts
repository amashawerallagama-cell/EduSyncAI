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
  reviewedIndices: number[];
  ratingsCount: Record<FlashcardRating, number>;
  lastUpdated: number;
}

export interface LessonQuizProgress {
  moduleId: string;
  lessonId: string;
  lessonTitle: string;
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

type StudyStoreListener = () => void;

class StudyContentStore {
  private byModuleId: Record<string, GeneratedStudyPack> = {};
  private byLessonKey: Record<string, GeneratedStudyPack> = {};
  private progressByLessonKey: Record<string, LessonFlashcardProgress> = {};
  private quizProgressByLessonKey: Record<string, LessonQuizProgress> = {};
  private readSummariesSet = new Set<string>();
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
      this.emit();
    }
  }

  isSummaryRead(moduleId?: string, lessonId?: string): boolean {
    if (!moduleId || !lessonId) return false;
    return this.readSummariesSet.has(this.makeLessonKey(moduleId, lessonId));
  }

  recordFlashcardReview(params: {
    moduleId: string;
    lessonId: string;
    lessonTitle: string;
    cardIndex: number;
    rating: FlashcardRating;
  }) {
    const { moduleId, lessonId, lessonTitle, cardIndex, rating } = params;
    const key = this.makeLessonKey(moduleId, lessonId);
    const existing = this.progressByLessonKey[key];

    const reviewedSet = new Set<number>(existing?.reviewedIndices ?? []);
    reviewedSet.add(cardIndex);

    const nextRatings: Record<FlashcardRating, number> = {
      hard: existing?.ratingsCount.hard ?? 0,
      good: existing?.ratingsCount.good ?? 0,
      easy: existing?.ratingsCount.easy ?? 0,
    };
    nextRatings[rating] += 1;

    this.progressByLessonKey[key] = {
      moduleId,
      lessonId,
      lessonTitle,
      reviewedIndices: Array.from(reviewedSet),
      ratingsCount: nextRatings,
      lastUpdated: Date.now(),
    };

    this.emit();
  }

  getLessonProgress(
    moduleId?: string,
    lessonId?: string
  ): LessonFlashcardProgress | null {
    if (!moduleId || !lessonId) return null;
    return (
      this.progressByLessonKey[this.makeLessonKey(moduleId, lessonId)] ?? null
    );
  }

  recordQuizAnswer(params: {
    moduleId: string;
    lessonId: string;
    lessonTitle: string;
    questionIndex: number;
    isCorrect: boolean;
    totalQuestions: number;
  }) {
    const {
      moduleId,
      lessonId,
      lessonTitle,
      questionIndex,
      isCorrect,
      totalQuestions,
    } = params;
    const key = this.makeLessonKey(moduleId, lessonId);
    const existing = this.quizProgressByLessonKey[key];

    const answeredSet = new Set<number>(existing?.answeredIndices ?? []);
    const wasAlreadyAnswered = answeredSet.has(questionIndex);
    answeredSet.add(questionIndex);

    const nextCorrect = wasAlreadyAnswered
      ? existing?.correctCount ?? 0
      : (existing?.correctCount ?? 0) + (isCorrect ? 1 : 0);

    this.quizProgressByLessonKey[key] = {
      moduleId,
      lessonId,
      lessonTitle,
      answeredIndices: Array.from(answeredSet),
      correctCount: nextCorrect,
      totalQuestions: Math.max(totalQuestions, existing?.totalQuestions ?? 0),
      lastUpdated: Date.now(),
    };

    this.emit();
  }

  resetLessonQuizProgress(moduleId?: string, lessonId?: string) {
    if (!moduleId || !lessonId) return;
    delete this.quizProgressByLessonKey[this.makeLessonKey(moduleId, lessonId)];
    this.emit();
  }

  getLessonQuizProgress(
    moduleId?: string,
    lessonId?: string
  ): LessonQuizProgress | null {
    if (!moduleId || !lessonId) return null;
    return (
      this.quizProgressByLessonKey[this.makeLessonKey(moduleId, lessonId)] ??
      null
    );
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