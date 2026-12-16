import { EduSyncHeader } from '@/components/EduSyncHeader';
import { CalendarModal } from '@/components/ui/DateField';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { ComponentProps, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../firebaseConfig';
import { getUserMaterials, StudyMaterial } from '../../services/materialService';
import { updateModuleExamDate } from '../../services/semesterService';
import {
  LessonFlashcardProgress,
  LessonQuizProgress,
  studyContentStore,
} from '../../services/studyContentStore';
import {
  getMockExamResults,
  MockExamResult,
  summarizeMockExams,
} from '../../services/mockExamService';

interface TopicItem {
  id?: string;
  title: string;
  studied?: boolean;
  completed?: boolean;
  mastered?: boolean;
  quizAccuracy?: number;
}

interface ModuleRecord {
  id: string;
  code: string;
  name: string;
  credits?: number;
  examDate?: string | null;
  topics: TopicItem[];
}

function calcDaysLeft(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T23:59:59`);
  if (Number.isNaN(target.getTime())) return null;
  const diff = target.getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
}

interface LessonStudyRow {
  key: string;
  lessonTitle: string;
  flashDone: number;
  flashTotal: number;
  quizDone: number;
  quizTotal: number;
  quizCorrect: number;
  lastUpdated: number;
}

function buildLessonStudyList(
  flash: Record<string, LessonFlashcardProgress>,
  quiz: Record<string, LessonQuizProgress>
): LessonStudyRow[] {
  const keys = new Set([...Object.keys(flash), ...Object.keys(quiz)]);
  return [...keys]
    .map((key) => {
      const f = flash[key];
      const q = quiz[key];
      return {
        key,
        lessonTitle: f?.lessonTitle || q?.lessonTitle || 'Lesson',
        flashDone: f?.reviewedIndices.length ?? 0,
        flashTotal: f?.totalCards ?? 0,
        quizDone: q?.answeredIndices.length ?? 0,
        quizTotal: q?.totalQuestions ?? 0,
        quizCorrect: q?.correctCount ?? 0,
        lastUpdated: Math.max(f?.lastUpdated ?? 0, q?.lastUpdated ?? 0),
      };
    })
    .filter((r) => r.flashTotal > 0 || r.quizTotal > 0)
    .sort((a, b) => b.lastUpdated - a.lastUpdated);
}

function LessonBar({
  icon,
  label,
  done,
  total,
  color,
}: {
  icon: ComponentProps<typeof Ionicons>['name'];
  label: string;
  done: number;
  total: number;
  color: string;
}) {
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  return (
    <View style={styles.lessonBarRow}>
      <View style={styles.rowBetween}>
        <View style={styles.lessonBarLabelRow}>
          <Ionicons name={icon} size={13} color={color} />
          <Text style={styles.lessonProgMeta}>{label}</Text>
        </View>
        <Text style={styles.lessonProgMeta}>
          {done}/{total} · {pct}%
        </Text>
      </View>
      <View style={styles.lessonBarTrack}>
        <View style={[styles.lessonBarFill, { width: `${pct}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

export default function ProgressTab() {
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [loading, setLoading] = useState(true);
  const [modules, setModules] = useState<ModuleRecord[]>([]);
  const [materials, setMaterials] = useState<StudyMaterial[]>([]);
  const [semesterEndDate, setSemesterEndDate] = useState<string | null>(null);
  const [editingExamModule, setEditingExamModule] = useState<ModuleRecord | null>(null);
  const [savingExamId, setSavingExamId] = useState<string | null>(null);
  const [mockResults, setMockResults] = useState<MockExamResult[]>([]);
  const router = useRouter();
  const [storeSummary, setStoreSummary] = useState(() =>
    studyContentStore.getProgressSummary()
  );

  useEffect(() => {
    setStoreSummary(studyContentStore.getProgressSummary());
    const unsubscribe = studyContentStore.subscribe(() => {
      setStoreSummary(studyContentStore.getProgressSummary());
    });
    return unsubscribe;
  }, []);

  const resetProgressState = useCallback(() => {
    setModules([]);
    setMaterials([]);
    setSemesterEndDate(null);
    setMockResults([]);
  }, []);

  const loadProgressData = useCallback(async (userId: string) => {
    try {
      setLoading(true);
      const [userSnap, modSnap, mats, mocks] = await Promise.all([
        getDoc(doc(db, 'users', userId)).catch(() => null),
        getDocs(collection(db, 'users', userId, 'modules')).catch(() => null),
        getUserMaterials(userId).catch(() => []),
        getMockExamResults(userId).catch(() => []),
      ]);
      setMockResults(mocks);

      if (userSnap?.exists()) {
        const u = userSnap.data() as any;
        setSemesterEndDate(u.semesterEndDate || null);
      }

      const loadedMods: ModuleRecord[] = modSnap
        ? modSnap.docs.map((d) => {
            const raw = d.data() as any;
            return {
              id: d.id,
              code: String(raw.code || d.id),
              name: String(raw.name || raw.title || 'Module'),
              credits: Number(raw.credits ?? 3),
              examDate: raw.examDate || null,
              topics: Array.isArray(raw.topics) ? raw.topics : [],
            };
          })
        : [];

      setModules(loadedMods);
      setMaterials(mats);
    } catch (err) {
      console.error('Failed to load progress data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const nextUid = user?.uid ?? null;
      resetProgressState();
      setUid(nextUid);
      if (nextUid) {
        loadProgressData(nextUid);
      } else {
        setLoading(false);
      }
    });
    return unsub;
  }, [loadProgressData, resetProgressState]);

  // Refresh mock exam results whenever the tab is opened (e.g. after a paper).
  useFocusEffect(
    useCallback(() => {
      if (!uid) return;
      getMockExamResults(uid)
        .then(setMockResults)
        .catch(() => undefined);
    }, [uid])
  );

  const mockSummary = useMemo(() => summarizeMockExams(mockResults), [mockResults]);

  const stats = useMemo(() => {
    const allTopics = modules.flatMap((m) => m.topics || []);
    const totalTopics = allTopics.length;

    const {
      totalReviewed,
      byRating,
      byLessonKey,
      totalQuizAnswered,
      totalQuizCorrect,
      completedSummariesCount,
    } = storeSummary;

    const totalRatingActions = byRating.hard + byRating.good + byRating.easy;
    const confidentRatings = byRating.good + byRating.easy;

    const studiedCount =
      allTopics.filter((t) => Boolean(t.studied || t.completed || t.mastered))
        .length +
      totalReviewed +
      completedSummariesCount;

    const completedCount =
      allTopics.filter((t) => Boolean(t.completed || t.mastered)).length +
      completedSummariesCount;

    const masteredTopics = allTopics.filter(
      (t) =>
        Boolean(t.mastered) ||
        (Boolean(t.completed) && (t.quizAccuracy ?? 0) >= 80)
    );
    const masteredFromCards =
      totalRatingActions > 0 ? Math.floor(confidentRatings / 2) : 0;
    const masteredCount = masteredTopics.length + masteredFromCards;

    const studyPackCount = materials.filter((m) => Boolean(m.studyPack)).length;
    const quizQuestionCount =
      materials.reduce((sum, m) => sum + (m.studyPack?.quiz?.length || 0), 0) +
      totalQuizAnswered;

    const completionDenominator = Math.max(1, totalTopics + completedSummariesCount);
    const completionPct =
      totalTopics > 0 || completedSummariesCount > 0
        ? Math.min(100, Math.round((completedCount / completionDenominator) * 100))
        : 0;

    const hasMockExams = mockSummary.averageLatestScore !== null;
    const hasEnoughData =
      hasMockExams ||
      (totalTopics > 0 &&
        (studiedCount > 0 || quizQuestionCount > 0 || totalRatingActions > 0));

    const topicMasteryScore =
      totalRatingActions > 0
        ? Math.min(
            100,
            ((byRating.easy * 1 + byRating.good * 0.75 + byRating.hard * 0.25) /
              totalRatingActions) *
              100
          )
        : totalTopics > 0
        ? (masteredTopics.length / totalTopics) * 100
        : 0;

    const revisionRetentionScore = Math.min(
      100,
      ((totalReviewed * 8 +
        completedSummariesCount * 10 +
        studyPackCount * 12) /
        Math.max(1, totalTopics || 1)) *
        50
    );

    // Full-module mock exams (Exam Mode) are the best signal of exam readiness:
    // their score is weighted by how much of each module the papers covered.
    const mockExamScore = hasMockExams
      ? Math.round(
          (mockSummary.averageLatestScore ?? 0) *
            (0.5 + 0.5 * ((mockSummary.averageCoverage ?? 0) / 100))
        )
      : totalQuizAnswered > 0
        ? Math.round((totalQuizCorrect / totalQuizAnswered) * 100)
        : quizQuestionCount > 0
        ? Math.min(
            100,
            Math.round(
              (masteredTopics.length / Math.max(1, totalTopics)) * 100 + 35
            )
          )
        : 0;

    const readinessScore = !hasEnoughData
      ? null
      : hasMockExams
        ? Math.round(
            topicMasteryScore * 0.4 + revisionRetentionScore * 0.2 + mockExamScore * 0.4
          )
        : Math.round(
            topicMasteryScore * 0.6 + revisionRetentionScore * 0.2 + mockExamScore * 0.2
          );

    const hardLessons = Object.values(byLessonKey)
      .filter((item) => item.ratingsCount.hard > 0)
      .map((item) => item.lessonTitle);

    const weakTopics = [
      ...hardLessons.map((title) => `Re-practice Hard flashcards in "${title}"`),
      ...allTopics
        .filter((t) => !masteredTopics.includes(t))
        .map((t) => `Revise "${t.title}" and complete a topic quiz before moving on.`),
    ];

    return {
      totalModules: modules.length,
      totalMaterials: materials.length,
      totalTopics,
      studiedCount,
      completedCount,
      masteredCount,
      completionPct,
      hasEnoughData,
      readinessScore,
      hasMockExams,
      mockExamScore,
      weakTopics,
      byRating,
      totalReviewed,
      totalQuizAnswered,
      totalQuizCorrect,
      completedSummariesCount,
      lessonStudyList: buildLessonStudyList(byLessonKey, storeSummary.quizByLessonKey),
    };
  }, [modules, materials, storeSummary, mockSummary]);

  const handleExamDateChange = async (mod: ModuleRecord, nextDate: string | null) => {
    setEditingExamModule(null);
    if (!uid || (mod.examDate || null) === nextDate) return;
    const previous = mod.examDate ?? null;
    setModules((prev) =>
      prev.map((m) => (m.id === mod.id ? { ...m, examDate: nextDate } : m))
    );
    setSavingExamId(mod.id);
    try {
      await updateModuleExamDate(uid, mod.id, nextDate);
    } catch (error: any) {
      setModules((prev) =>
        prev.map((m) => (m.id === mod.id ? { ...m, examDate: previous } : m))
      );
      Alert.alert('Update Failed', error?.message || 'Could not save exam date.');
    } finally {
      setSavingExamId(null);
    }
  };

  const semesterDaysLeft = useMemo(
    () => calcDaysLeft(semesterEndDate),
    [semesterEndDate]
  );

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  if (!uid) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyTitle}>Sign In Required</Text>
        <Text style={styles.emptySub}>
          Sign in to view your learning & exam progress.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <EduSyncHeader
        title="Progress & Readiness"
        subtitle="Flashcard ratings, quizzes, summaries & exam readiness"
        colors={['#7C3AED', '#C026D3', '#F97316']}
      />

      {/* Overall Study Progress */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Overall Study Progress</Text>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{stats.totalModules}</Text>
            <Text style={styles.kpiLabel}>Modules</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{stats.totalReviewed}</Text>
            <Text style={styles.kpiLabel}>Cards Reviewed</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{stats.studiedCount}</Text>
            <Text style={styles.kpiLabel}>Studied</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiNum}>{stats.masteredCount}</Text>
            <Text style={styles.kpiLabel}>Mastered</Text>
          </View>
        </View>

        <Text style={styles.progressSummary}>
          Syllabus Completion:{' '}
          <Text style={styles.bold}>{stats.completionPct}%</Text> (
          {stats.completedCount}/{Math.max(1, stats.totalTopics)} topics &
          summaries)
        </Text>
        <Text style={styles.semCountdown}>
          Quiz Accuracy:{' '}
          <Text style={styles.bold}>
            {stats.totalQuizAnswered > 0
              ? `${stats.totalQuizCorrect}/${stats.totalQuizAnswered} (${Math.round(
                  (stats.totalQuizCorrect / stats.totalQuizAnswered) * 100
                )}%)`
              : 'No quizzes attempted yet'}
          </Text>
        </Text>
        <Text style={styles.semCountdown}>
          Semester End:{' '}
          <Text style={styles.bold}>
            {semesterEndDate
              ? `${semesterEndDate} (${semesterDaysLeft ?? 0} days left)`
              : 'Not set'}
          </Text>
        </Text>
      </View>

      {/* Flashcard Recall Ratings Breakdown */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Flashcard Recall Ratings</Text>
        <View style={styles.ratingRow}>
          <View style={[styles.ratingPill, styles.hardPill]}>
            <Text style={styles.hardNum}>{stats.byRating.hard}</Text>
            <Text style={styles.hardLabel}>Hard</Text>
          </View>
          <View style={[styles.ratingPill, styles.goodPill]}>
            <Text style={styles.goodNum}>{stats.byRating.good}</Text>
            <Text style={styles.goodLabel}>Good</Text>
          </View>
          <View style={[styles.ratingPill, styles.easyPill]}>
            <Text style={styles.easyNum}>{stats.byRating.easy}</Text>
            <Text style={styles.easyLabel}>Easy</Text>
          </View>
        </View>
      </View>

      {/* Per-lesson flashcard & quiz progress (auto-saved in each study set) */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Lesson Progress</Text>
        {stats.lessonStudyList.length === 0 ? (
          <Text style={styles.emptySub}>
            Start a flashcard set or quiz. Your progress in each lesson is saved here
            automatically.
          </Text>
        ) : (
          stats.lessonStudyList.map((lp) => (
            <View key={lp.key} style={styles.lessonProgBlock}>
              <Text style={styles.lessonProgTitle} numberOfLines={1}>
                {lp.lessonTitle}
              </Text>
              {lp.flashTotal > 0 ? (
                <LessonBar
                  icon="layers-outline"
                  label="Flashcards"
                  done={lp.flashDone}
                  total={lp.flashTotal}
                  color="#7C3AED"
                />
              ) : null}
              {lp.quizTotal > 0 ? (
                <LessonBar
                  icon="help-circle-outline"
                  label={`Quiz · ${lp.quizCorrect} correct`}
                  done={lp.quizDone}
                  total={lp.quizTotal}
                  color="#F59E0B"
                />
              ) : null}
            </View>
          ))
        )}
      </View>

      {/* Exam Readiness Score */}
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>Exam Readiness Score</Text>
          <Ionicons name="analytics-outline" size={20} color="#7C3AED" />
        </View>
        {stats.readinessScore === null ? (
          <Text style={styles.notEnoughText}>Not enough data yet</Text>
        ) : (
          <>
            <Text style={styles.readinessValue}>{stats.readinessScore}%</Text>
            <Text style={styles.formulaNote}>
              {stats.hasMockExams
                ? 'Weighted: Mastery (40%) + Revision/Retention (20%) + Mock Exams (40%)'
                : 'Weighted: Mastery (60%) + Revision/Retention (20%) + Mock Performance (20%)'}
            </Text>
          </>
        )}

        <View style={styles.mockBlock}>
          <View style={styles.rowBetween}>
            <Text style={styles.mockTitle}>Mock exams</Text>
            {mockSummary.totalAttempts > 0 ? (
              <Text style={styles.mockMeta}>
                {mockSummary.totalAttempts} paper{mockSummary.totalAttempts === 1 ? '' : 's'} ·
                avg {mockSummary.averageLatestScore}%
              </Text>
            ) : null}
          </View>
          {mockSummary.modules.length === 0 ? (
            <TouchableOpacity style={styles.mockEmpty} onPress={() => router.push('/(tabs)/exam')}>
              <Ionicons name="trophy-outline" size={18} color="#7C3AED" />
              <Text style={styles.mockEmptyText}>
                Take full-module mock exams in Exam Mode to boost your readiness score.
              </Text>
              <Ionicons name="chevron-forward" size={16} color="#7C3AED" />
            </TouchableOpacity>
          ) : (
            mockSummary.modules.map((m) => (
              <View key={m.moduleId} style={styles.mockRow}>
                <View style={styles.rowBetween}>
                  <Text style={styles.mockModule} numberOfLines={1}>
                    {m.moduleCode} • {m.moduleName}
                  </Text>
                  <Text style={styles.mockScore}>{m.latestScore}%</Text>
                </View>
                <View style={styles.mockTrack}>
                  <View style={[styles.mockFill, { width: `${m.coveragePercent}%` }]} />
                </View>
                <Text style={styles.mockMeta}>
                  Module covered {m.coveragePercent}% · best {m.bestScore}% · {m.attempts} paper
                  {m.attempts === 1 ? '' : 's'}
                  {m.weakTopics.length > 0 ? ` · revise: ${m.weakTopics.slice(0, 2).join(', ')}` : ''}
                </Text>
              </View>
            ))
          )}
        </View>
      </View>

      {/* Exam Countdowns per Module */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Module Exam Countdowns</Text>
        {modules.length === 0 ? (
          <Text style={styles.emptySub}>No semester modules loaded yet.</Text>
        ) : (
          modules.map((m) => {
            const days = calcDaysLeft(m.examDate);
            const modTotal = m.topics.length;
            const modCompleted = m.topics.filter(
              (t) => t.completed || t.mastered
            ).length;
            const modPct =
              modTotal > 0 ? Math.round((modCompleted / modTotal) * 100) : 0;

            return (
              <View key={m.id} style={styles.modRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modCode}>
                    {m.code} • {m.name}
                  </Text>
                  <Text style={styles.modMeta}>
                    Syllabus: {modPct}% • Exam Date: {m.examDate || 'Not set'}
                  </Text>
                </View>
                <View style={styles.daysBadge}>
                  <Text style={styles.daysBadgeText}>
                    {days !== null ? `${days}d left` : 'No date'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.editDateBtn}
                  onPress={() => setEditingExamModule(m)}
                  disabled={savingExamId === m.id}
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${m.code} exam date`}
                >
                  {savingExamId === m.id ? (
                    <ActivityIndicator size="small" color="#7C3AED" />
                  ) : (
                    <Ionicons name="calendar-outline" size={18} color="#7C3AED" />
                  )}
                </TouchableOpacity>
              </View>
            );
          })
        )}
      </View>

      {editingExamModule ? (
        <CalendarModal
          title={`${editingExamModule.code} exam date`}
          value={editingExamModule.examDate || ''}
          accentColor="#7C3AED"
          onClose={() => setEditingExamModule(null)}
          onSelect={(iso) => handleExamDateChange(editingExamModule, iso)}
          onClear={() => handleExamDateChange(editingExamModule, null)}
        />
      ) : null}

      {/* Personalized Recommendations */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Personalized Study Recommendations</Text>
        {stats.weakTopics.length > 0 ? (
          stats.weakTopics.slice(0, 4).map((rec, i) => (
            <Text key={i} style={styles.recItem}>
              - {rec}
            </Text>
          ))
        ) : (
          <Text style={styles.recItem}>
            - Review flashcards and rate them as Hard, Good, or Easy to start
            building personalized recommendations.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingTop: 54,
    paddingBottom: 32,
    backgroundColor: '#F6F4FE',
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1E1B4B' },
  emptySub: { fontSize: 13, color: '#6B6A8A', marginTop: 4 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#1E1B4B',
    marginBottom: 10,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  kpiGrid: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  kpiBox: {
    flex: 1,
    backgroundColor: '#FAF9FF',
    borderRadius: 12,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9E4F7',
  },
  kpiNum: { fontSize: 18, fontWeight: '800', color: '#7C3AED' },
  kpiLabel: {
    fontSize: 11,
    color: '#6B6A8A',
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  progressSummary: { fontSize: 13, color: '#3F3D68' },
  semCountdown: { fontSize: 13, color: '#3F3D68', marginTop: 4 },
  bold: { fontWeight: '700', color: '#1E1B4B' },
  ratingRow: { flexDirection: 'row', gap: 8 },
  ratingPill: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
  },
  hardPill: { backgroundColor: '#FEF2F2', borderColor: '#FECACA' },
  goodPill: { backgroundColor: '#F3EEFF', borderColor: '#DDD0FE' },
  easyPill: { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' },
  hardNum: { fontSize: 17, fontWeight: '800', color: '#B91C1C' },
  goodNum: { fontSize: 17, fontWeight: '800', color: '#6D28D9' },
  easyNum: { fontSize: 17, fontWeight: '800', color: '#047857' },
  hardLabel: { fontSize: 11, fontWeight: '700', color: '#991B1B', marginTop: 2 },
  goodLabel: { fontSize: 11, fontWeight: '700', color: '#1E40AF', marginTop: 2 },
  easyLabel: { fontSize: 11, fontWeight: '700', color: '#065F46', marginTop: 2 },
  lessonProgTitle: { fontSize: 13, fontWeight: '800', color: '#1E1B4B' },
  lessonProgBlock: {
    gap: 8,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1EEFA',
  },
  lessonBarRow: { gap: 5 },
  lessonBarLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  lessonBarTrack: { height: 7, borderRadius: 4, backgroundColor: '#F1EEFA', overflow: 'hidden' },
  lessonBarFill: { height: '100%', borderRadius: 4 },
  lessonProgMeta: { fontSize: 11, fontWeight: '600', color: '#4B4870' },
  notEnoughText: { fontSize: 15, fontWeight: '700', color: '#D97706' },
  readinessValue: { fontSize: 32, fontWeight: '900', color: '#059669' },
  formulaNote: { fontSize: 11, color: '#6B6A8A', marginTop: 4 },
  mockBlock: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1EEFA',
    gap: 10,
  },
  mockTitle: { fontSize: 14, fontWeight: '800', color: '#1E1B4B' },
  mockMeta: { fontSize: 11.5, color: '#6B6A8A' },
  mockEmpty: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#F3EEFF',
  },
  mockEmptyText: { flex: 1, fontSize: 12.5, color: '#4B4870', lineHeight: 18 },
  mockRow: { gap: 5 },
  mockModule: { flex: 1, fontSize: 13, fontWeight: '700', color: '#1E1B4B' },
  mockScore: { fontSize: 14, fontWeight: '900', color: '#7C3AED' },
  mockTrack: { height: 7, borderRadius: 4, backgroundColor: '#F1EEFA', overflow: 'hidden' },
  mockFill: { height: '100%', borderRadius: 4, backgroundColor: '#8B5CF6' },
  modRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: '#F3F0FB',
    gap: 10,
  },
  modCode: { fontSize: 13, fontWeight: '700', color: '#1E1B4B' },
  modMeta: { fontSize: 12, color: '#6B6A8A', marginTop: 2 },
  daysBadge: {
    backgroundColor: '#F3EEFF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  editDateBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF9FF',
    borderWidth: 1,
    borderColor: '#E9E4F7',
  },
  daysBadgeText: { fontSize: 11, fontWeight: '700', color: '#6D28D9' },
  recItem: {
    fontSize: 13,
    color: '#3F3D68',
    lineHeight: 20,
    marginBottom: 6,
  },
});