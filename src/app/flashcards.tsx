import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { EduSyncHeader } from '../components/EduSyncHeader';
import { auth } from '../firebaseConfig';
import {
  getUserModulesWithLessons,
  StudentModuleWithLessons,
} from '../services/lessonStudyService';
import { studyContentStore } from '../services/studyContentStore';
import { PremiumPromoCard } from '../components/PremiumPromoCard';

export default function FlashcardsModulesScreen() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [loading, setLoading] = useState(true);
  const [modules, setModules] = useState<StudentModuleWithLessons[]>([]);
  const [, setStoreTick] = useState(0);

  useEffect(() => {
    const unsubStore = studyContentStore.subscribe(() => {
      setStoreTick((prev) => prev + 1);
    });
    return unsubStore;
  }, []);

  const loadData = useCallback(async (userId: string, showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      const list = await getUserModulesWithLessons(userId);
      setModules(list);
    } catch (err) {
      console.error('Failed to load flashcard modules:', err);
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const nextUid = user?.uid ?? null;
      setUid(nextUid);
      setModules([]);
      if (nextUid) {
        loadData(nextUid, true);
      } else {
        setLoading(false);
      }
    });
    return unsub;
  }, [loadData]);

  useFocusEffect(
    useCallback(() => {
      if (uid) {
        loadData(uid, false);
      }
    }, [uid, loadData])
  );

  const handleOpenModule = (mod: StudentModuleWithLessons) => {
    router.push({
      pathname: '/flashcards/[moduleId]',
      params: {
        moduleId: mod.id,
        moduleCode: mod.code,
        moduleName: mod.name,
      },
    });
  };

  const handleBuyPremium = () => {
    Alert.alert(
      'Semester Pass Premium',
      'Unlock full-module exam coverage, Exam Mode, and complete exam prep across all lessons.',
      [
        { text: 'Not Now', style: 'cancel' },
        { text: 'Open Profile', onPress: () => router.push('/(tabs)/profile') },
      ]
    );
  };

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
        <View style={styles.emptyCard}>
          <Ionicons name="lock-closed-outline" size={32} color="#7C3AED" />
          <Text style={styles.emptyTitle}>Sign In Required</Text>
          <Text style={styles.emptySub}>
            Sign in to review lesson-wise flashcards.
          </Text>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <EduSyncHeader
        onBack={() => router.back()}
        backLabel="Home"
        colors={['#4F46E5', '#7C3AED', '#EC4899']}
        title="Flashcards"
        subtitle="Tap a module to view lesson flashcards"
      />

      <View style={styles.sectionCard}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionLabel}>Modules</Text>
          <Text style={styles.countPill}>{modules.length}</Text>
        </View>

        {modules.length === 0 ? (
          <Text style={styles.emptySub}>
            No modules found yet. Add or load modules from your profile.
          </Text>
        ) : (
          <View style={styles.moduleList}>
            {modules.map((mod) => {
              const totalCards = mod.lessons.reduce((sum, l) => {
                const storePack = studyContentStore.getLessonContent(
                  mod.id,
                  l.id
                );
                const count =
                  storePack?.flashcards && storePack.flashcards.length > 0
                    ? storePack.flashcards.length
                    : l.generated?.flashcards?.length ?? 0;
                return sum + count;
              }, 0);

              return (
                <TouchableOpacity
                  key={mod.id}
                  style={styles.moduleBtn}
                  onPress={() => handleOpenModule(mod)}
                  activeOpacity={0.82}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modCode}>
                      {mod.code} • {mod.lessons.length} Lessons • {totalCards}{' '}
                      Cards
                    </Text>
                    <Text style={styles.modName}>{mod.name}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={19} color="#A3A1BF" />
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <TouchableOpacity
        style={styles.premiumBtn}
        onPress={handleBuyPremium}
        activeOpacity={0.86}
      >
        <Ionicons name="sparkles" size={18} color="#FDE68A" />
        <Text style={styles.premiumBtnText}>
          Need to cover up the whole module for the exams?, buy the premium today!
        </Text>
      </TouchableOpacity>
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
    padding: 20,
    backgroundColor: '#F6F4FE',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ECE7FB',
    gap: 8,
    width: '100%',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#ECE7FB',
    marginBottom: 14,
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  countPill: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
    backgroundColor: '#F3EEFF',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  moduleList: {
    gap: 8,
  },
  moduleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF9FF',
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E9E4F7',
  },
  modCode: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
  },
  modName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E1B4B',
    marginTop: 2,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  emptySub: {
    fontSize: 13,
    color: '#6B6A8A',
    lineHeight: 20,
    textAlign: 'center',
  },
  premiumBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#1E1B4B',
    borderRadius: 16,
    paddingVertical: 15,
    paddingHorizontal: 16,
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#F59E0B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  premiumBtnText: {
    flex: 1,
    color: '#FDE68A',
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
    lineHeight: 19,
  },
});