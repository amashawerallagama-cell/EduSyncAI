import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import {
    ActivityIndicator,
    Animated,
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
    FlashcardRating,
    studyContentStore,
    StudyFlashcardItem,
} from '../../services/studyContentStore';

export default function LessonFlashcardSessionScreen() {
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
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [, setStoreTick] = useState(0);

  // Flip කළ පසු rating buttons animate වී පෙනීම සඳහා
  const ratingAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (showAnswer) {
      ratingAnim.setValue(0);
      Animated.spring(ratingAnim, {
        toValue: 1,
        friction: 7,
        tension: 65,
        useNativeDriver: true,
      }).start();
    } else {
      ratingAnim.setValue(0);
    }
  }, [showAnswer, ratingAnim]);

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
        console.error('Failed to load lesson flashcards:', err);
      } finally {
        setLoading(false);
      }
    });
    return unsubAuth;
  }, [moduleId]);

  const lesson =
    currentModule?.lessons.find((l) => l.id === lessonId) ?? null;
  const lessonTitle = lesson?.title || params.lessonTitle || 'Lesson Flashcards';

  const storePack =
    moduleId && lessonId
      ? studyContentStore.getLessonContent(moduleId, lessonId)
      : null;
  const cards: StudyFlashcardItem[] =
    storePack?.flashcards && storePack.flashcards.length > 0
      ? storePack.flashcards
      : lesson?.generated?.flashcards ?? [];

  const safeIndex =
    cards.length > 0 ? Math.min(currentIndex, cards.length - 1) : 0;
  const activeCard = cards[safeIndex] ?? null;

  const lessonProgress = studyContentStore.getLessonProgress(
    moduleId,
    lessonId
  );

  const handleRateCard = (rating: FlashcardRating) => {
    if (!moduleId || !lessonId || !activeCard) return;

    studyContentStore.recordFlashcardReview({
      moduleId,
      lessonId,
      lessonTitle,
      cardIndex: safeIndex,
      rating,
    });

    setShowAnswer(false);
    if (safeIndex + 1 < cards.length) {
      setCurrentIndex(safeIndex + 1);
    } else {
      setCurrentIndex(0);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  const ratingTranslateY = ratingAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [18, 0],
  });

  const ratingScale = ratingAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.96, 1],
  });

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
          <Text style={styles.backText}>Lessons</Text>
        </TouchableOpacity>

        {cards.length > 0 && (
          <View style={styles.progressPill}>
            <Text style={styles.progressPillText}>
              Card {safeIndex + 1} / {cards.length}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.headerCard}>
        <Text style={styles.codeText}>
          {currentModule?.code || params.moduleCode || 'Module'}
        </Text>
        <Text style={styles.lessonHeading}>{lessonTitle}</Text>
        {lessonProgress && (
          <Text style={styles.statsSub}>
            Reviewed: {lessonProgress.reviewedIndices.length}/{cards.length} •
            Hard: {lessonProgress.ratingsCount.hard} • Good:{' '}
            {lessonProgress.ratingsCount.good} • Easy:{' '}
            {lessonProgress.ratingsCount.easy}
          </Text>
        )}
      </View>

      {!activeCard ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            No flashcards available for {lessonTitle} yet. Generate AI content
            for this lesson first.
          </Text>
        </View>
      ) : (
        <>
          <TouchableOpacity
            style={[styles.cardBox, showAnswer && styles.cardBoxRevealed]}
            onPress={() => setShowAnswer((prev) => !prev)}
            activeOpacity={0.88}
          >
            <Text style={styles.cardHint}>
              {showAnswer
                ? 'ANSWER • Tap card to show question'
                : 'QUESTION • Tap card to reveal answer'}
            </Text>

            <Text style={styles.questionText}>{activeCard.question}</Text>

            {showAnswer ? (
              <View style={styles.answerDivider}>
                <Text style={styles.answerText}>{activeCard.answer}</Text>
              </View>
            ) : (
              <View style={styles.revealBtnHint}>
                <Ionicons name="eye-outline" size={16} color="#2563EB" />
                <Text style={styles.revealBtnHintText}>Tap to Flip</Text>
              </View>
            )}
          </TouchableOpacity>

          {showAnswer ? (
            <Animated.View
              style={[
                styles.ratingSection,
                {
                  opacity: ratingAnim,
                  transform: [
                    { translateY: ratingTranslateY },
                    { scale: ratingScale },
                  ],
                },
              ]}
            >
              <Text style={styles.ratingTitle}>Rate your recall:</Text>
              <View style={styles.ratingRow}>
                <TouchableOpacity
                  style={[styles.rateBtn, styles.hardBtn]}
                  onPress={() => handleRateCard('hard')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.hardText}>Hard</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.rateBtn, styles.goodBtn]}
                  onPress={() => handleRateCard('good')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.goodText}>Good</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.rateBtn, styles.easyBtn]}
                  onPress={() => handleRateCard('easy')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.easyText}>Easy</Text>
                </TouchableOpacity>
              </View>
            </Animated.View>
          ) : (
            <View style={styles.flipPromptBox}>
              <Ionicons name="layers-outline" size={16} color="#64748B" />
              <Text style={styles.flipPromptText}>
                Flip the card to rate as Hard, Good, or Easy
              </Text>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingTop: 46,
    paddingBottom: 34,
    backgroundColor: '#F4F7FB',
    flexGrow: 1,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F4F7FB',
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
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  progressPill: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  progressPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  codeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  lessonHeading: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  statsSub: {
    fontSize: 12,
    color: '#475569',
    marginTop: 6,
    fontWeight: '600',
  },
  cardBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    minHeight: 230,
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderLeftWidth: 5,
    borderLeftColor: '#2563EB',
    marginBottom: 16,
  },
  cardBoxRevealed: {
    borderLeftColor: '#059669',
    borderColor: '#A7F3D0',
  },
  cardHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 10,
  },
  questionText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 24,
  },
  answerDivider: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  answerText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#047857',
    lineHeight: 22,
  },
  revealBtnHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
  },
  revealBtnHintText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  flipPromptBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
  },
  flipPromptText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  ratingSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  ratingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 10,
  },
  ratingRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rateBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  hardBtn: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FCA5A5',
  },
  hardText: {
    color: '#B91C1C',
    fontWeight: '800',
    fontSize: 13,
  },
  goodBtn: {
    backgroundColor: '#EFF6FF',
    borderColor: '#93C5FD',
  },
  goodText: {
    color: '#1D4ED8',
    fontWeight: '800',
    fontSize: 13,
  },
  easyBtn: {
    backgroundColor: '#ECFDF5',
    borderColor: '#6EE7B7',
  },
  easyText: {
    color: '#047857',
    fontWeight: '800',
    fontSize: 13,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 20,
  },
});