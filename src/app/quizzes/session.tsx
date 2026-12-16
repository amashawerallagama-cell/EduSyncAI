import { LinearGradient } from 'expo-linear-gradient';
import { DecorBlobs } from '@/components/ui/DecorBlobs';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth } from '../../firebaseConfig';
import {
    getUserModulesWithLessons,
    StudentModuleWithLessons,
} from '../../services/lessonStudyService';
import {
    studyContentStore,
    StudyQuizItem,
} from '../../services/studyContentStore';
import { PremiumPromoCard } from '../../components/PremiumPromoCard';
import { StudySetProgressBar } from '../../components/StudySetProgressBar';

export default function LessonQuizSessionScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    moduleId: string;
    lessonId: string;
    lessonTitle?: string;
    moduleCode?: string;
    moduleName?: string;
  }>();

  const { moduleId, lessonId } = params;
  const [loading, setLoading] = useState(true);
  const [currentModule, setCurrentModule] =
    useState<StudentModuleWithLessons | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const questionY = useRef<Record<number, number>>({});
  const didAutoScroll = useRef(false);
  const [, setStoreTick] = useState(0);

  useEffect(() => {
    const unsub = studyContentStore.subscribe(() => {
      setStoreTick((v) => v + 1);
    });
    return unsub;
  }, []);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, async (user) => {
      if (!user?.uid || !moduleId) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const list = await getUserModulesWithLessons(user.uid);
        const found = list.find((m) => m.id === moduleId) ?? null;
        setCurrentModule(found);
      } catch (err) {
        console.error('Failed to load lesson quiz:', err);
      } finally {
        setLoading(false);
      }
    });
    return unsubAuth;
  }, [moduleId]);

  const lesson =
    currentModule?.lessons.find((l) => l.id === lessonId) ?? null;
  const lessonTitle = lesson?.title || params.lessonTitle || 'Lesson Quiz';

  const storePack =
    moduleId && lessonId
      ? studyContentStore.getLessonContent(moduleId, lessonId)
      : null;
  const quizList: StudyQuizItem[] =
    storePack?.quiz && storePack.quiz.length > 0
      ? storePack.quiz
      : lesson?.generated?.quiz ?? [];

  // Saved answers belong to this exact quiz; regenerating it starts fresh.
  const contentVersion = lesson?.generated?.updatedAt
    ? String(lesson.generated.updatedAt)
    : `n${quizList.length}`;
  const quizProgress = studyContentStore.getLessonQuizProgress(
    moduleId,
    lessonId,
    contentVersion
  );
  // Answers come from the auto-saved progress, so they are still here after going back.
  const answers: Record<number, string> = quizProgress?.answers ?? {};

  const answeredCount = quizList.filter((_, i) => answers[i] !== undefined).length;
  const correctCount = quizList.reduce(
    (acc, q, i) => (answers[i] === q.correctAnswer ? acc + 1 : acc),
    0
  );
  const firstUnanswered = quizList.findIndex((_, i) => answers[i] === undefined);

  const handleSelectOption = (qIndex: number, option: string, q: StudyQuizItem) => {
    if (answers[qIndex] !== undefined || !moduleId || !lessonId) return;
    studyContentStore.recordQuizAnswer({
      moduleId,
      lessonId,
      lessonTitle,
      questionIndex: qIndex,
      selectedOption: option,
      isCorrect: option === q.correctAnswer,
      totalQuestions: quizList.length,
      contentVersion,
    });
  };

  const handleReset = () => {
    studyContentStore.resetLessonQuizProgress(moduleId, lessonId);
    scrollRef.current?.scrollTo({ y: 0, animated: true });
  };

  /** Once questions are laid out, jump to where the student stopped last time. */
  const handleQuestionsLayout = (sectionY: number) => {
    if (didAutoScroll.current || answeredCount === 0 || firstUnanswered <= 0) return;
    const y = questionY.current[firstUnanswered];
    if (y === undefined) return;
    didAutoScroll.current = true;
    scrollRef.current?.scrollTo({ y: Math.max(0, sectionY + y - 16), animated: true });
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  return (
    <ScrollView
      ref={scrollRef}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={20} color="#1E1B4B" />
          <Text style={styles.backText}>Lessons</Text>
        </TouchableOpacity>

        {quizList.length > 0 && (
          <View style={styles.scoreBadge}>
            <Text style={styles.scoreBadgeText}>
              {correctCount}/{quizList.length} • {answeredCount} done
            </Text>
          </View>
        )}
      </View>

      <LinearGradient
        colors={['#EA580C', '#F59E0B', '#EC4899']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerCard}
      >
        <DecorBlobs />
        <Text style={[styles.codeText, styles.onGradCode]}>
          {currentModule?.code || params.moduleCode || 'Module'}
        </Text>
        <Text style={[styles.lessonHeading, styles.onGradTitle]}>{lessonTitle}</Text>
      </LinearGradient>

      {quizList.length > 0 && (
        <StudySetProgressBar
          label="Quiz"
          done={answeredCount}
          total={quizList.length}
          detail={answeredCount > 0 ? `${correctCount} correct` : undefined}
          colors={['#EA580C', '#F59E0B', '#EC4899']}
          resetWhat="quiz answers"
          onReset={handleReset}
        />
      )}

      {quizList.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No quiz questions available for {lessonTitle} yet. Generate AI content
            for this lesson in Materials first.
          </Text>
        </View>
      ) : (
        <View
          style={styles.sectionCard}
          onLayout={(e) => handleQuestionsLayout(e.nativeEvent.layout.y)}
        >
          {quizList.map((q, idx) => {
            const picked = answers[idx];
            const alreadyAnswered = picked !== undefined;
            return (
              <View
                key={idx}
                style={styles.qBlock}
                onLayout={(e) => {
                  questionY.current[idx] = e.nativeEvent.layout.y;
                }}
              >
                <Text style={styles.qText}>
                  {idx + 1}. {q.question}
                </Text>
                {q.options.map((opt, oIdx) => {
                  const isPicked = picked === opt;
                  const isCorrect = opt === q.correctAnswer;
                  return (
                    <TouchableOpacity
                      key={oIdx}
                      disabled={alreadyAnswered}
                      style={[
                        styles.optBtn,
                        isPicked &&
                          (isCorrect ? styles.optCorrect : styles.optWrong),
                        alreadyAnswered &&
                          !isPicked &&
                          isCorrect &&
                          styles.optCorrect,
                      ]}
                      onPress={() => handleSelectOption(idx, opt, q)}
                      activeOpacity={0.82}
                    >
                      <Text
                        style={[
                          styles.optText,
                          isPicked && styles.optTextSelected,
                        ]}
                      >
                        {opt}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                {alreadyAnswered && (
                  <Text style={styles.feedback}>
                    Correct: {q.correctAnswer}
                    {q.explanation ? ` — ${q.explanation}` : ''}
                  </Text>
                )}
              </View>
            );
          })}

          {answeredCount > 0 && (
            <TouchableOpacity
              style={styles.resetBtn}
              onPress={() =>
                Alert.alert('Reset quiz?', 'This clears your quiz answers for this lesson.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Reset', style: 'destructive', onPress: handleReset },
                ])
              }
              activeOpacity={0.82}
            >
              <Ionicons name="refresh-outline" size={16} color="#7C3AED" />
              <Text style={styles.resetBtnText}>Reset Quiz Answers</Text>
            </TouchableOpacity>
          )}
        </View>
      )}
      <PremiumPromoCard />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingTop: 46,
    paddingBottom: 34,
    backgroundColor: '#F6F4FE',
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F6F4FE',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#DDD0FE',
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  scoreBadge: {
    backgroundColor: '#F3EEFF',
    borderWidth: 1,
    borderColor: '#DDD0FE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  scoreBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6D28D9',
  },
  headerCard: {
    borderRadius: 26,
    padding: 20,
    paddingVertical: 22,
    marginBottom: 16,
    overflow: 'hidden',
  },
  onGradCode: {
    color: 'rgba(255,255,255,0.9)',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
    letterSpacing: 0.4,
  },
  onGradTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '900',
    marginTop: 8,
    letterSpacing: -0.3,
  },
  onGradSub: {
    color: 'rgba(255,255,255,0.88)',
  },
  codeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
  },
  lessonHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E1B4B',
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ECE7FB',
  },
  qBlock: {
    backgroundColor: '#FAF9FF',
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    marginBottom: 12,
  },
  qText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E1B4B',
    marginBottom: 10,
    lineHeight: 20,
  },
  optBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9E4F7',
    padding: 12,
    borderRadius: 11,
    marginBottom: 7,
  },
  optCorrect: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  optWrong: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  optText: {
    fontSize: 13,
    color: '#1E1B4B',
  },
  optTextSelected: {
    fontWeight: '700',
  },
  feedback: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6D28D9',
    marginTop: 6,
    lineHeight: 18,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F3EEFF',
    marginTop: 4,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#7C3AED',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E9E4F7',
  },
  emptyText: {
    fontSize: 13,
    color: '#6B6A8A',
    textAlign: 'center',
    lineHeight: 20,
  },
});