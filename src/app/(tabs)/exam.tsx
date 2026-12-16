import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { onAuthStateChanged, User } from 'firebase/auth';
import { LinearGradient } from 'expo-linear-gradient';
import { ComponentProps, useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { EduSyncHeader } from '@/components/EduSyncHeader';
import { GradientButton } from '@/components/ui/GradientButton';
import { Brand } from '@/constants/theme';
import { auth } from '../../firebaseConfig';
import {
  ExamPremiumStatus,
  getExamPremiumStatus,
  openSupportEmail,
  redeemUnlockCode,
} from '../../services/examPremiumService';
import {
  getUserModulesWithLessons,
  StudentModuleWithLessons,
} from '../../services/lessonStudyService';
import {
  canBuildMockExam,
  getMockExamResults,
  getModuleExamTopics,
  MockExamSummary,
  summarizeMockExams,
} from '../../services/mockExamService';

type IconName = ComponentProps<typeof Ionicons>['name'];

const PREMIUM_GRADIENT = ['#1E1B4B', '#6D28D9', '#DB2777'] as const;
const QUESTION_COUNTS = [10, 20, 30];

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  {
    icon: 'document-text',
    title: 'Full-module mock exams',
    text: 'Timed papers that cover every topic of the module, like the real exam.',
  },
  {
    icon: 'analytics',
    title: 'Topic-by-topic results',
    text: 'See exactly which topics you are strong in and which need revision.',
  },
  {
    icon: 'trending-up',
    title: 'Exam readiness tracking',
    text: 'Every paper updates your Exam Readiness Score in the Progress tab.',
  },
];

const STEPS = [
  'Tap "Need to cover up" — Gmail opens with your details already filled in. Just press Send.',
  'We reply with the payment details. After you pay, we email you a one-time unlock code.',
  'Enter the code below. Exam Mode unlocks on this phone.',
];

export default function ExamModeTab() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [status, setStatus] = useState<ExamPremiumStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [code, setCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [openingMail, setOpeningMail] = useState(false);
  const [modules, setModules] = useState<StudentModuleWithLessons[]>([]);
  const [summary, setSummary] = useState<MockExamSummary | null>(null);
  const [questionCount, setQuestionCount] = useState(20);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  const load = useCallback(async (u: User | null) => {
    if (!u || u.isAnonymous) {
      setStatus({ state: 'locked' });
      setLoading(false);
      return;
    }
    try {
      const s = await getExamPremiumStatus(u.uid);
      setStatus(s);
      if (s.state === 'unlocked') {
        const [mods, results] = await Promise.all([
          getUserModulesWithLessons(u.uid),
          getMockExamResults(u.uid).catch(() => []),
        ]);
        setModules(mods);
        setSummary(summarizeMockExams(results));
      }
    } catch (err) {
      console.warn('Exam Mode status check failed:', err);
      setStatus((prev) => prev ?? { state: 'locked' });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Reload whenever the tab is opened, so finished mock exams show up at once.
  useFocusEffect(
    useCallback(() => {
      load(user);
    }, [load, user])
  );

  const handleNeedToCoverUp = async () => {
    setOpeningMail(true);
    try {
      await openSupportEmail();
    } catch {
      Alert.alert(
        'Could not open Gmail',
        'Please make sure Gmail (or another mail app) is installed and signed in, then try again.'
      );
    } finally {
      setOpeningMail(false);
    }
  };

  const handleRedeem = async () => {
    if (!code.trim()) {
      Alert.alert('Enter your code', 'Type the unlock code from your email.');
      return;
    }
    setRedeeming(true);
    try {
      const next = await redeemUnlockCode(code);
      setCode('');
      setStatus(next);
      if (next.state === 'unlocked') {
        Alert.alert('Exam Mode unlocked 🎉', 'You can now take full mock exams for every module.');
        load(user);
      }
    } catch (err: any) {
      Alert.alert('Code not accepted', err?.message || 'Could not use this code. Please try again.');
    } finally {
      setRedeeming(false);
    }
  };

  const startExam = (mod: StudentModuleWithLessons) => {
    router.push({
      pathname: '/mock-exam',
      params: { moduleId: mod.id, count: String(questionCount) },
    });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={Brand.primary} />
      </View>
    );
  }

  /* ------------------------------ Locked view ------------------------------ */
  if (status?.state !== 'unlocked') {
    const isGuest = !user || user.isAnonymous;
    return (
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <EduSyncHeader
          title="Exam Mode"
          subtitle="Premium · full mock exams for every module"
          colors={PREMIUM_GRADIENT}
        >
          <View style={styles.premiumPill}>
            <Ionicons name="lock-closed" size={13} color="#FDE68A" />
            <Text style={styles.premiumPillText}>Locked · Premium plan</Text>
          </View>
        </EduSyncHeader>

        {status?.state === 'other_device' ? (
          <View style={styles.warnBox}>
            <Ionicons name="phone-portrait-outline" size={18} color="#92400E" />
            <Text style={styles.warnText}>
              Exam Mode is unlocked for your account on another phone. Each code works on one
              phone only. Tap &quot;Need to cover up&quot; if you changed phones and we will help you.
            </Text>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>What you get</Text>
          {FEATURES.map((f) => (
            <View key={f.title} style={styles.featureRow}>
              <LinearGradient colors={['#7C3AED', '#DB2777']} style={styles.featureIcon}>
                <Ionicons name={f.icon} size={18} color="#FFFFFF" />
              </LinearGradient>
              <View style={{ flex: 1 }}>
                <Text style={styles.featureTitle}>{f.title}</Text>
                <Text style={styles.featureText}>{f.text}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>How to unlock</Text>
          {STEPS.map((s, i) => (
            <View key={s} style={styles.stepRow}>
              <View style={styles.stepNum}>
                <Text style={styles.stepNumText}>{i + 1}</Text>
              </View>
              <Text style={styles.stepText}>{s}</Text>
            </View>
          ))}
          <GradientButton
            title="Need to cover up"
            icon="mail"
            onPress={handleNeedToCoverUp}
            loading={openingMail}
            style={{ marginTop: 6 }}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Have an unlock code?</Text>
          {isGuest ? (
            <Text style={styles.muted}>
              Please sign in with your email account to use an unlock code. Guest accounts cannot
              unlock Exam Mode.
            </Text>
          ) : (
            <>
              <Text style={styles.muted}>
                Enter the one-time code from our email. It can be used once, on this phone only.
              </Text>
              <View style={styles.codeInputRow}>
                <Ionicons name="key-outline" size={18} color={Brand.muted} />
                <TextInput
                  style={styles.codeInput}
                  value={code}
                  onChangeText={setCode}
                  placeholder="XXXX-XXXX-XXXX"
                  placeholderTextColor="#A3A1BF"
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={20}
                  onSubmitEditing={handleRedeem}
                  returnKeyType="done"
                />
              </View>
              <GradientButton
                title="Unlock Exam Mode"
                icon="lock-open"
                onPress={handleRedeem}
                loading={redeeming}
                disabled={!code.trim()}
                size="md"
              />
            </>
          )}
        </View>
      </ScrollView>
    );
  }

  /* ----------------------------- Unlocked view ----------------------------- */
  const summaryFor = (id: string) => summary?.modules.find((m) => m.moduleId === id);

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            load(user);
          }}
        />
      }
    >
      <EduSyncHeader
        title="Exam Mode"
        subtitle="Full mock exams covering every topic"
        colors={PREMIUM_GRADIENT}
      >
        <View style={styles.premiumPill}>
          <Ionicons name="checkmark-circle" size={13} color="#86EFAC" />
          <Text style={styles.premiumPillText}>Premium · unlocked on this phone</Text>
        </View>
      </EduSyncHeader>

      <View style={styles.statsRow}>
        <StatTile label="Papers done" value={String(summary?.totalAttempts ?? 0)} />
        <StatTile
          label="Avg. score"
          value={summary?.averageLatestScore != null ? `${summary.averageLatestScore}%` : '–'}
        />
        <StatTile
          label="Topic coverage"
          value={summary?.averageCoverage != null ? `${summary.averageCoverage}%` : '–'}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Paper length</Text>
        <Text style={styles.muted}>How many questions should each mock exam have?</Text>
        <View style={styles.segmentRow}>
          {QUESTION_COUNTS.map((n) => (
            <TouchableOpacity
              key={n}
              style={[styles.segment, questionCount === n && styles.segmentActive]}
              onPress={() => setQuestionCount(n)}
            >
              <Text style={[styles.segmentText, questionCount === n && styles.segmentTextActive]}>
                {n} Qs · {Math.round(n * 1.5)} min
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <Text style={styles.sectionLabel}>Choose a module</Text>
      {modules.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.muted}>
            No modules yet. Add your semester modules in Profile to start mock exams.
          </Text>
        </View>
      ) : (
        modules.map((mod) => {
          const s = summaryFor(mod.id);
          const topicCount = getModuleExamTopics(mod).length;
          const ready = canBuildMockExam(mod);
          return (
            <View key={mod.id} style={styles.moduleCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modCode}>{mod.code}</Text>
                  <Text style={styles.modName}>{mod.name}</Text>
                  <Text style={styles.modMeta}>
                    {topicCount} topic{topicCount === 1 ? '' : 's'} · {mod.lessons.length} lesson
                    {mod.lessons.length === 1 ? '' : 's'} uploaded
                  </Text>
                </View>
                {s ? (
                  <View style={styles.scoreBadge}>
                    <Text style={styles.scoreBadgeValue}>{s.latestScore}%</Text>
                    <Text style={styles.scoreBadgeLabel}>last</Text>
                  </View>
                ) : null}
              </View>

              {s ? (
                <View style={styles.modStats}>
                  <Text style={styles.modStat}>Best {s.bestScore}%</Text>
                  <Text style={styles.modStat}>
                    {s.attempts} paper{s.attempts === 1 ? '' : 's'}
                  </Text>
                  <Text style={styles.modStat}>Coverage {s.coveragePercent}%</Text>
                </View>
              ) : null}
              {s && s.weakTopics.length > 0 ? (
                <Text style={styles.weakText} numberOfLines={2}>
                  Revise: {s.weakTopics.join(', ')}
                </Text>
              ) : null}

              <TouchableOpacity
                style={[styles.startBtn, !ready && styles.startBtnDisabled]}
                onPress={() => startExam(mod)}
                disabled={!ready}
              >
                <Ionicons name="play" size={16} color="#FFFFFF" />
                <Text style={styles.startBtnText}>
                  {ready ? 'Start mock exam' : 'Add topics or lessons first'}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })
      )}
    </ScrollView>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 16, paddingBottom: 32, gap: 14 },
  premiumPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  premiumPillText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    gap: 10,
  },
  cardTitle: { fontSize: 16, fontWeight: '900', color: Brand.ink },
  muted: { fontSize: 13, color: Brand.muted, lineHeight: 19 },
  featureRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTitle: { fontSize: 14, fontWeight: '800', color: Brand.ink },
  featureText: { fontSize: 12.5, color: Brand.muted, marginTop: 2, lineHeight: 17 },
  stepRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Brand.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumText: { fontSize: 12, fontWeight: '900', color: Brand.primary },
  stepText: { flex: 1, fontSize: 13, color: Brand.ink, lineHeight: 19 },
  codeInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#D6D1EC',
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: '#FAF9FF',
  },
  codeInput: {
    flex: 1,
    paddingVertical: 13,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 2,
    color: Brand.ink,
  },
  warnBox: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 16,
    padding: 12,
  },
  warnText: { flex: 1, fontSize: 12.5, color: '#92400E', lineHeight: 18 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statTile: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Brand.border,
  },
  statValue: { fontSize: 20, fontWeight: '900', color: Brand.primary },
  statLabel: { fontSize: 11, color: Brand.muted, fontWeight: '700', marginTop: 2 },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    backgroundColor: '#FAF9FF',
  },
  segmentActive: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  segmentText: { fontSize: 12, fontWeight: '800', color: Brand.inkSoft },
  segmentTextActive: { color: '#FFFFFF' },
  sectionLabel: { fontSize: 15, fontWeight: '900', color: Brand.ink, marginTop: 4 },
  moduleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Brand.border,
    gap: 10,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  modCode: { fontSize: 11, fontWeight: '900', color: Brand.primary, letterSpacing: 0.4 },
  modName: { fontSize: 15, fontWeight: '800', color: Brand.ink, marginTop: 2 },
  modMeta: { fontSize: 12, color: Brand.muted, marginTop: 4 },
  scoreBadge: {
    alignItems: 'center',
    backgroundColor: Brand.primarySoft,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  scoreBadgeValue: { fontSize: 16, fontWeight: '900', color: Brand.primaryDark },
  scoreBadgeLabel: { fontSize: 10, color: Brand.muted, fontWeight: '700' },
  modStats: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  modStat: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Brand.inkSoft,
    backgroundColor: '#F4F2FB',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  weakText: { fontSize: 12, color: '#B45309' },
  startBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Brand.primary,
    borderRadius: 14,
    paddingVertical: 12,
  },
  startBtnDisabled: { backgroundColor: '#C4B5FD' },
  startBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
});
