import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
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
import { studyContentStore } from '../../services/studyContentStore';

export default function LessonSummarySessionScreen() {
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
        console.error('Failed to load lesson summary:', err);
      } finally {
        setLoading(false);
      }
    });
    return unsubAuth;
  }, [moduleId]);

  const lesson =
    currentModule?.lessons.find((l) => l.id === lessonId) ?? null;
  const lessonTitle = lesson?.title || params.lessonTitle || 'Lesson Summary';

  const storePack =
    moduleId && lessonId
      ? studyContentStore.getLessonContent(moduleId, lessonId)
      : null;
  const resolvedSummary =
    storePack?.summary || lesson?.generated?.summary || '';

  useEffect(() => {
    if (!loading && resolvedSummary && moduleId && lessonId) {
      studyContentStore.markSummaryRead(moduleId, lessonId);
    }
  }, [loading, resolvedSummary, moduleId, lessonId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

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

        {Boolean(resolvedSummary) && (
          <View style={styles.readyChip}>
            <Text style={styles.readyChipText}>Ready</Text>
          </View>
        )}
      </View>

      <View style={styles.headerCard}>
        <Text style={styles.codeText}>
          {currentModule?.code || params.moduleCode || 'Module'}
        </Text>
        <Text style={styles.lessonHeading}>{lessonTitle}</Text>
      </View>

      <View style={styles.sectionCard}>
        {resolvedSummary ? (
          <Text style={styles.summaryText}>{resolvedSummary}</Text>
        ) : (
          <Text style={styles.emptySub}>
            No summary available for {lessonTitle} yet. Upload materials in
            Materials and tap Generate AI.
          </Text>
        )}
      </View>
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
  readyChip: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  readyChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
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
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },
  summaryText: {
    fontSize: 15,
    lineHeight: 24,
    color: '#334155',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 20,
    textAlign: 'center',
  },
});