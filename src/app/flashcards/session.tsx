import { LinearGradient } from 'expo-linear-gradient';
import { DecorBlobs } from '@/components/ui/DecorBlobs';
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
import { PremiumPromoCard } from '../../components/PremiumPromoCard';
import { StudySetProgressBar } from '../../components/StudySetProgressBar';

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
  // null = continue from the saved position.
  const [manualIndex, setManualIndex] = useState<number | null>(null);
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

  // Saved progress belongs to this exact deck; regenerating the deck starts fresh.
  const contentVersion = lesson?.generated?.updatedAt
    ? String(lesson.generated.updatedAt)
    : `n${cards.length}`;

  const lessonProgress = studyContentStore.getLessonProgress(
    moduleId,
    lessonId,
    contentVersion
  );

  const currentIndex = manualIndex ?? lessonProgress?.position ?? 0;
  const safeIndex =
    cards.length > 0 ? Math.min(currentIndex, cards.length - 1) : 0;
  const activeCard = cards[safeIndex] ?? null;
  const reviewedCount = lessonProgress?.reviewedIndices.length ?? 0;
  const activeRating = lessonProgress?.ratings[safeIndex];

  const handleRateCard = (rating: FlashcardRating) => {
    if (!moduleId || !lessonId || !activeCard) return;

    const next = studyContentStore.recordFlashcardReview({
      moduleId,
      lessonId,
      lessonTitle,
      cardIndex: safeIndex,
      rating,
      totalCards: cards.length,
      contentVersion,
    });

    setShowAnswer(false);
    setManualIndex(next.position);
  };

  const goToCard = (index: number) => {
    if (cards.length === 0) return;
    const next = (index + cards.length) % cards.length;
    setShowAnswer(false);
    setManualIndex(next);
    if (moduleId && lessonId) studyContentStore.setFlashcardPosition(moduleId, lessonId, next);
  };

  const handleReset = () => {
    studyContentStore.resetLessonFlashcardProgress(moduleId, lessonId);
    setShowAnswer(false);
    setManualIndex(0);
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#7C3AED" />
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
          <Ionicons name="arrow-back" size={20} color="#1E1B4B" />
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

      <LinearGradient
        colors={['#4F46E5', '#7C3AED', '#EC4899']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.headerCard}
      >
        <DecorBlobs />
        <Text style={[styles.codeText, styles.onGradCode]}>
          {currentModule?.code || params.moduleCode || 'Module'}
        </Text>
        <Text style={[styles.lessonHeading, styles.onGradTitle]}>{lessonTitle}</Text>
        {lessonProgress && (
          <Text style={[styles.statsSub, styles.onGradSub]}>
            Reviewed: {lessonProgress.reviewedIndices.length}/{cards.length} •
            Hard: {lessonProgress.ratingsCount.hard} • Good:{' '}
            {lessonProgress.ratingsCount.good} • Easy:{' '}
            {lessonProgress.ratingsCount.easy}
          </Text>
        )}
      </LinearGradient>

      {cards.length > 0 && (
        <StudySetProgressBar
          label="Flashcards"
          done={reviewedCount}
          total={cards.length}
          detail={
            lessonProgress && reviewedCount > 0
              ? `Hard ${lessonProgress.ratingsCount.hard} · Good ${lessonProgress.ratingsCount.good} · Easy ${lessonProgress.ratingsCount.easy}`
              : undefined
          }
          colors={['#4F46E5', '#7C3AED', '#EC4899']}
          resetWhat="card ratings"
          onReset={handleReset}
        />
      )}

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
              {activeRating ? `  •  Rated ${activeRating}` : ''}
            </Text>

            <Text style={styles.questionText}>{activeCard.question}</Text>

            {showAnswer ? (
              <View style={styles.answerDivider}>
                <Text style={styles.answerText}>{activeCard.answer}</Text>
              </View>
            ) : (
              <View style={styles.revealBtnHint}>
                <Ionicons name="eye-outline" size={16} color="#7C3AED" />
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
              <Ionicons name="layers-outline" size={16} color="#6B6A8A" />
              <Text style={styles.flipPromptText}>
                Flip the card to rate as Hard, Good, or Easy
              </Text>
            </View>
          )}

          <View style={styles.cardNavRow}>
            <TouchableOpacity
              style={styles.cardNavBtn}
              onPress={() => goToCard(safeIndex - 1)}
              activeOpacity={0.85}
            >
              <Ionicons name="chevron-back" size={16} color="#7C3AED" />
              <Text style={styles.cardNavText}>Previous</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.cardNavBtn}
              onPress={() => goToCard(safeIndex + 1)}
              activeOpacity={0.85}
            >
              <Text style={styles.cardNavText}>Skip</Text>
              <Ionicons name="chevron-forward" size={16} color="#7C3AED" />
            </TouchableOpacity>
          </View>
        </>
      )}
      <PremiumPromoCard />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  cardNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 6,
  },
  cardNavBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECE7FB',
  },
  cardNavText: { fontSize: 13, fontWeight: '800', color: '#7C3AED' },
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
  progressPill: {
    backgroundColor: '#EDE4FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  progressPillText: {
    fontSize: 12,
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
  statsSub: {
    fontSize: 12,
    color: '#4B4870',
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
    borderColor: '#D6D1EC',
    borderLeftWidth: 5,
    borderLeftColor: '#7C3AED',
    marginBottom: 16,
  },
  cardBoxRevealed: {
    borderLeftColor: '#059669',
    borderColor: '#A7F3D0',
  },
  cardHint: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B6A8A',
    marginBottom: 10,
  },
  questionText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E1B4B',
    lineHeight: 24,
  },
  answerDivider: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#E9E4F7',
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
    color: '#7C3AED',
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
    borderColor: '#D6D1EC',
  },
  flipPromptText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#6B6A8A',
  },
  ratingSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E9E4F7',
  },
  ratingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3F3D68',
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
    backgroundColor: '#F3EEFF',
    borderColor: '#C4B5FD',
  },
  goodText: {
    color: '#6D28D9',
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
    borderColor: '#E9E4F7',
  },
  emptyText: {
    fontSize: 13,
    color: '#6B6A8A',
    textAlign: 'center',
    lineHeight: 20,
  },
});