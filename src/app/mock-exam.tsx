import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GradientButton } from '@/components/ui/GradientButton';
import { Brand } from '@/constants/theme';
import { auth } from '../firebaseConfig';
import { getExamPremiumStatus } from '../services/examPremiumService';
import { getUserModulesWithLessons } from '../services/lessonStudyService';
import {
  createMockExam,
  gradeMockExam,
  MockExam,
  MockExamResult,
  saveMockExamResult,
} from '../services/mockExamService';

type Phase = 'loading' | 'error' | 'exam' | 'result';

function formatTime(totalSec: number) {
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function MockExamScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { moduleId, count } = useLocalSearchParams<{ moduleId: string; count?: string }>();
  const questionCount = Math.min(40, Math.max(5, Number(count) || 20));

  const [phase, setPhase] = useState<Phase>('loading');
  const [loadingText, setLoadingText] = useState('Checking Exam Mode…');
  const [error, setError] = useState('');
  const [exam, setExam] = useState<MockExam | null>(null);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [result, setResult] = useState<MockExamResult | null>(null);
  const [saving, setSaving] = useState(false);
  const startedAt = useRef(0);
  const submittedRef = useRef(false);

  /** Checks premium access and writes the paper. Reports progress via onStep. */
  const loadExam = useCallback(
    async (onStep: (text: string) => void): Promise<MockExam> => {
      const user = auth.currentUser;
      if (!user || !moduleId) throw new Error('Please sign in again to start a mock exam.');
      const premium = await getExamPremiumStatus(user.uid);
      if (premium.state !== 'unlocked') {
        throw new Error('Exam Mode is a premium feature. Unlock it from the Exam Mode tab.');
      }
      onStep('Loading your module…');
      const mods = await getUserModulesWithLessons(user.uid);
      const mod = mods.find((m) => m.id === moduleId);
      if (!mod) throw new Error('This module could not be found.');
      onStep(`Writing a ${questionCount}-question paper for ${mod.code}…`);
      return createMockExam(mod, questionCount);
    },
    [moduleId, questionCount]
  );

  const startExam = useCallback((created: MockExam) => {
    submittedRef.current = false;
    startedAt.current = Date.now();
    setExam(created);
    setAnswers({});
    setCurrent(0);
    setSecondsLeft(created.durationMinutes * 60);
    setResult(null);
    setPhase('exam');
  }, []);

  const failExam = useCallback((err: any) => {
    setError(err?.message || 'Could not create the mock exam.');
    setPhase('error');
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadExam((text) => {
      if (!cancelled) setLoadingText(text);
    }).then(
      (created) => {
        if (!cancelled) startExam(created);
      },
      (err) => {
        if (!cancelled) failExam(err);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [loadExam, startExam, failExam]);

  const retry = () => {
    setPhase('loading');
    setError('');
    setLoadingText('Checking Exam Mode…');
    loadExam(setLoadingText).then(startExam, failExam);
  };

  const submit = useCallback(async () => {
    if (!exam || submittedRef.current) return;
    submittedRef.current = true;
    const timeTaken = Math.round((Date.now() - startedAt.current) / 1000);
    const graded = gradeMockExam(exam, answers, timeTaken);
    setResult(graded);
    setPhase('result');

    const uid = auth.currentUser?.uid;
    if (!uid) return;
    setSaving(true);
    try {
      await saveMockExamResult(uid, graded);
    } catch (err) {
      console.warn('Could not save mock exam result:', err);
      Alert.alert(
        'Result not saved',
        'Your score is shown, but it could not be saved to your progress. Check your connection.'
      );
    } finally {
      setSaving(false);
    }
  }, [exam, answers]);

  // Countdown; the paper is submitted automatically when time runs out.
  useEffect(() => {
    if (phase !== 'exam') return;
    const timer = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'exam' && secondsLeft === 0 && exam) {
      submit();
      Alert.alert("Time's up", 'Your paper was submitted automatically.');
    }
  }, [phase, secondsLeft, exam, submit]);

  const confirmSubmit = () => {
    if (!exam) return;
    const unanswered = exam.questions.length - Object.keys(answers).length;
    Alert.alert(
      'Submit paper?',
      unanswered > 0
        ? `You have ${unanswered} unanswered question${unanswered === 1 ? '' : 's'}. Submit anyway?`
        : 'Submit your answers and see your score?',
      [
        { text: 'Keep going', style: 'cancel' },
        { text: 'Submit', style: 'destructive', onPress: submit },
      ]
    );
  };

  const confirmLeave = () => {
    if (phase !== 'exam') {
      router.back();
      return;
    }
    Alert.alert('Leave the exam?', 'Your answers will be lost and this paper will not be scored.', [
      { text: 'Stay', style: 'cancel' },
      { text: 'Leave', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  /* ------------------------------ Header ------------------------------ */
  const header = (
    <LinearGradient
      colors={['#1E1B4B', '#6D28D9', '#DB2777']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.header, { paddingTop: insets.top + 10 }]}
    >
      <View style={styles.headerRow}>
        <TouchableOpacity onPress={confirmLeave} style={styles.headerBtn} hitSlop={8}>
          <Ionicons name={phase === 'exam' ? 'close' : 'chevron-back'} size={22} color="#FFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerKicker}>Mock exam</Text>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {exam ? `${exam.moduleCode} · ${exam.moduleName}` : 'Exam Mode'}
          </Text>
        </View>
        {phase === 'exam' ? (
          <View style={[styles.timer, secondsLeft <= 60 && styles.timerLow]}>
            <Ionicons name="time-outline" size={15} color="#FFF" />
            <Text style={styles.timerText}>{formatTime(secondsLeft)}</Text>
          </View>
        ) : null}
      </View>
      {phase === 'exam' && exam ? (
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${(Object.keys(answers).length / exam.questions.length) * 100}%` },
            ]}
          />
        </View>
      ) : null}
    </LinearGradient>
  );

  /* ------------------------------ Loading / error ------------------------------ */
  if (phase === 'loading' || phase === 'error') {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.centerBox}>
          {phase === 'loading' ? (
            <>
              <ActivityIndicator size="large" color={Brand.primary} />
              <Text style={styles.loadingText}>{loadingText}</Text>
              <Text style={styles.loadingSub}>
                Every topic of the module will be covered. This can take up to a minute.
              </Text>
            </>
          ) : (
            <>
              <Ionicons name="alert-circle" size={44} color="#DC2626" />
              <Text style={styles.loadingText}>{error}</Text>
              <GradientButton title="Try again" icon="refresh" onPress={retry} size="md" />
              <TouchableOpacity onPress={() => router.back()}>
                <Text style={styles.linkText}>Back to Exam Mode</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
    );
  }

  /* ------------------------------ Result ------------------------------ */
  if (phase === 'result' && result && exam) {
    const color =
      result.scorePercent >= 75 ? '#059669' : result.scorePercent >= 50 ? '#D97706' : '#DC2626';
    return (
      <View style={styles.screen}>
        {header}
        <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 24 }]}>
          <View style={[styles.card, { alignItems: 'center' }]}>
            <View style={[styles.scoreRing, { borderColor: color }]}>
              <Text style={[styles.scoreValue, { color }]}>{result.scorePercent}%</Text>
              <Text style={styles.scoreSub}>
                {result.correct}/{result.total} correct
              </Text>
            </View>
            <Text style={styles.resultTitle}>
              {result.scorePercent >= 75
                ? 'Excellent — you are exam ready!'
                : result.scorePercent >= 50
                  ? 'Good effort — a little more revision.'
                  : 'Keep going — revise the weak topics below.'}
            </Text>
            <Text style={styles.muted}>
              Time taken {formatTime(result.timeTakenSec)} · {result.topicsCovered.length} of{' '}
              {result.totalModuleTopics} topics covered
              {saving ? ' · saving…' : ' · added to your Exam Readiness Score'}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Score by topic</Text>
            {result.topicResults.map((t) => {
              const pct = Math.round((t.correct / Math.max(1, t.total)) * 100);
              const barColor = pct >= 75 ? '#10B981' : pct >= 50 ? '#F59E0B' : '#EF4444';
              return (
                <View key={t.topic} style={{ marginBottom: 10 }}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.topicName} numberOfLines={2}>
                      {t.topic}
                    </Text>
                    <Text style={styles.topicScore}>
                      {t.correct}/{t.total}
                    </Text>
                  </View>
                  <View style={styles.barTrack}>
                    <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: barColor }]} />
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Review answers</Text>
            {exam.questions.map((q, i) => {
              const mine = answers[i];
              const ok = mine === q.correctAnswer;
              return (
                <View key={i} style={styles.reviewItem}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.reviewQ}>
                      {i + 1}. {q.question}
                    </Text>
                    <Ionicons
                      name={ok ? 'checkmark-circle' : 'close-circle'}
                      size={20}
                      color={ok ? '#10B981' : '#EF4444'}
                    />
                  </View>
                  {!ok ? (
                    <Text style={styles.reviewMine}>Your answer: {mine ?? 'Not answered'}</Text>
                  ) : null}
                  <Text style={styles.reviewCorrect}>Correct: {q.correctAnswer}</Text>
                  {q.explanation ? <Text style={styles.reviewExp}>{q.explanation}</Text> : null}
                </View>
              );
            })}
          </View>

          <GradientButton title="Take another paper" icon="refresh" onPress={retry} />
          <TouchableOpacity onPress={() => router.back()} style={{ alignSelf: 'center' }}>
            <Text style={styles.linkText}>Back to Exam Mode</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  /* ------------------------------ Exam ------------------------------ */
  if (!exam) return null;
  const q = exam.questions[current];
  const isLast = current === exam.questions.length - 1;

  return (
    <View style={styles.screen}>
      {header}
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.qCounter}>
              Question {current + 1} of {exam.questions.length}
            </Text>
            <Text style={styles.topicTag} numberOfLines={1}>
              {q.topic}
            </Text>
          </View>
          <Text style={styles.question}>{q.question}</Text>
          {q.options.map((opt, idx) => {
            const selected = answers[current] === opt;
            return (
              <TouchableOpacity
                key={opt}
                style={[styles.option, selected && styles.optionSelected]}
                onPress={() => setAnswers((prev) => ({ ...prev, [current]: opt }))}
                activeOpacity={0.85}
              >
                <View style={[styles.optionLetter, selected && styles.optionLetterSelected]}>
                  <Text style={[styles.optionLetterText, selected && { color: '#FFF' }]}>
                    {String.fromCharCode(65 + idx)}
                  </Text>
                </View>
                <Text style={styles.optionText}>{opt}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.navRow}>
          <TouchableOpacity
            style={[styles.navBtn, current === 0 && { opacity: 0.4 }]}
            disabled={current === 0}
            onPress={() => setCurrent((c) => c - 1)}
          >
            <Ionicons name="chevron-back" size={18} color={Brand.primary} />
            <Text style={styles.navBtnText}>Previous</Text>
          </TouchableOpacity>
          {isLast ? (
            <GradientButton title="Submit paper" icon="checkmark-done" onPress={confirmSubmit} size="md" style={{ flex: 1 }} />
          ) : (
            <TouchableOpacity style={styles.navBtnPrimary} onPress={() => setCurrent((c) => c + 1)}>
              <Text style={styles.navBtnPrimaryText}>Next</Text>
              <Ionicons name="chevron-forward" size={18} color="#FFF" />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>All questions</Text>
            <TouchableOpacity onPress={confirmSubmit}>
              <Text style={styles.linkText}>Submit now</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.grid}>
            {exam.questions.map((_, i) => (
              <TouchableOpacity
                key={i}
                style={[
                  styles.gridCell,
                  answers[i] !== undefined && styles.gridCellDone,
                  i === current && styles.gridCellCurrent,
                ]}
                onPress={() => setCurrent(i)}
              >
                <Text
                  style={[styles.gridText, answers[i] !== undefined && { color: '#FFF' }]}
                >
                  {i + 1}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.background },
  header: { paddingHorizontal: 16, paddingBottom: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerKicker: { color: 'rgba(255,255,255,0.75)', fontSize: 11, fontWeight: '800', textTransform: 'uppercase' },
  headerTitle: { color: '#FFF', fontSize: 16, fontWeight: '900' },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  timerLow: { backgroundColor: '#DC2626' },
  timerText: { color: '#FFF', fontWeight: '900', fontSize: 14, fontVariant: ['tabular-nums'] },
  progressTrack: {
    marginTop: 14,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', backgroundColor: '#FBCFE8', borderRadius: 3 },
  centerBox: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, gap: 14 },
  loadingText: { fontSize: 15, fontWeight: '800', color: Brand.ink, textAlign: 'center' },
  loadingSub: { fontSize: 13, color: Brand.muted, textAlign: 'center' },
  linkText: { color: Brand.primary, fontWeight: '800', fontSize: 13, paddingVertical: 8 },
  body: { padding: 16, gap: 14 },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    gap: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '900', color: Brand.ink },
  muted: { fontSize: 12.5, color: Brand.muted, textAlign: 'center' },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  qCounter: { fontSize: 12, fontWeight: '800', color: Brand.muted },
  topicTag: {
    flexShrink: 1,
    fontSize: 11,
    fontWeight: '800',
    color: Brand.primaryDark,
    backgroundColor: Brand.primarySoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  question: { fontSize: 17, fontWeight: '800', color: Brand.ink, lineHeight: 24 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E9E4F7',
    backgroundColor: '#FAF9FF',
  },
  optionSelected: { borderColor: Brand.primary, backgroundColor: Brand.primarySoft },
  optionLetter: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: '#D6D1EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionLetterSelected: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  optionLetterText: { fontWeight: '900', color: Brand.inkSoft, fontSize: 12 },
  optionText: { flex: 1, fontSize: 14, color: Brand.ink, lineHeight: 20 },
  navRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: '#FFF',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  navBtnText: { color: Brand.primary, fontWeight: '800' },
  navBtnPrimary: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 13,
    borderRadius: 14,
    backgroundColor: Brand.primary,
  },
  navBtnPrimaryText: { color: '#FFF', fontWeight: '800' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  gridCell: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F2FB',
  },
  gridCellDone: { backgroundColor: Brand.primary },
  gridCellCurrent: { borderWidth: 2, borderColor: '#DB2777' },
  gridText: { fontWeight: '800', color: Brand.inkSoft, fontSize: 13 },
  scoreRing: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreValue: { fontSize: 34, fontWeight: '900' },
  scoreSub: { fontSize: 12, color: Brand.muted, fontWeight: '700' },
  resultTitle: { fontSize: 16, fontWeight: '900', color: Brand.ink, textAlign: 'center' },
  topicName: { flex: 1, fontSize: 13, fontWeight: '700', color: Brand.ink },
  topicScore: { fontSize: 12, fontWeight: '800', color: Brand.muted },
  barTrack: { height: 8, borderRadius: 4, backgroundColor: '#F1EEFA', marginTop: 6, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 4 },
  reviewItem: { borderTopWidth: 1, borderTopColor: '#F1EEFA', paddingTop: 10, gap: 4 },
  reviewQ: { flex: 1, fontSize: 13.5, fontWeight: '700', color: Brand.ink },
  reviewMine: { fontSize: 12.5, color: '#DC2626' },
  reviewCorrect: { fontSize: 12.5, color: '#059669', fontWeight: '700' },
  reviewExp: { fontSize: 12.5, color: Brand.muted, lineHeight: 18 },
});
