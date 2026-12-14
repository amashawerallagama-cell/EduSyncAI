import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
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

export default function ModuleSummaryScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    moduleId: string;
    moduleCode?: string;
    moduleName?: string;
  }>();

  const moduleId = params.moduleId;
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [currentModule, setCurrentModule] =
    useState<StudentModuleWithLessons | null>(null);
  const [, setStoreVersion] = useState(0);

  useEffect(() => {
    const unsubscribe = studyContentStore.subscribe(() => {
      setStoreVersion((prev) => prev + 1);
    });
    return unsubscribe;
  }, []);

  const loadModule = useCallback(
    async (userId: string, showLoader = true) => {
      try {
        if (showLoader) setLoading(true);
        const list = await getUserModulesWithLessons(userId);
        const found = list.find((m) => m.id === moduleId) ?? null;
        setCurrentModule(found);
      } catch (err) {
        console.error('Failed to load module summary:', err);
      } finally {
        if (showLoader) setLoading(false);
        setRefreshing(false);
      }
    },
    [moduleId]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      const nextUid = user?.uid ?? null;
      setUid(nextUid);
      setCurrentModule(null);
      if (nextUid && moduleId) {
        loadModule(nextUid, true);
      } else {
        setLoading(false);
      }
    });
    return unsub;
  }, [loadModule, moduleId]);

  useFocusEffect(
    useCallback(() => {
      if (uid && moduleId) {
        loadModule(uid, false);
      }
    }, [uid, moduleId, loadModule])
  );

  const headerCode = currentModule?.code || params.moduleCode || 'Module';
  const headerName = currentModule?.name || params.moduleName || 'Summary';

  const handleOpenLessonSummary = (lessonId: string, lessonTitle: string) => {
    router.push({
      pathname: '/summary/session',
      params: {
        moduleId,
        lessonId,
        lessonTitle,
        moduleCode: headerCode,
        moduleName: headerName,
      },
    });
  };

  const handleRefresh = () => {
    if (!uid || !moduleId) return;
    setRefreshing(true);
    loadModule(uid, false);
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
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor="#2563EB"
        />
      }
    >
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={20} color="#0F172A" />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.moduleHeaderCard}>
        <Text style={styles.modCode}>{headerCode}</Text>
        <Text style={styles.modTitle}>{headerName}</Text>
      </View>

      {!currentModule ? (
        <View style={styles.sectionCard}>
          <Text style={styles.emptySub}>Module not found.</Text>
        </View>
      ) : (
        <View style={styles.sectionCard}>
          <Text style={styles.cardHeading}>Lessons</Text>
          <Text style={styles.cardHelper}>
            Tap a lesson to read its generated summary
          </Text>

          {currentModule.lessons.length === 0 ? (
            <View style={styles.contentBox}>
              <Text style={styles.emptySub}>
                No lessons found for this module yet.
              </Text>
            </View>
          ) : (
            <View style={styles.lessonList}>
              {currentModule.lessons.map((lesson, index) => {
                const storePack =
                  moduleId && lesson.id
                    ? studyContentStore.getLessonContent(moduleId, lesson.id)
                    : null;
                const resolvedSummary =
                  storePack?.summary || lesson.generated?.summary || '';
                const isRead = studyContentStore.isSummaryRead(
                  moduleId,
                  lesson.id
                );

                return (
                  <TouchableOpacity
                    key={lesson.id}
                    style={styles.lessonRowCard}
                    onPress={() =>
                      handleOpenLessonSummary(lesson.id, lesson.title)
                    }
                    activeOpacity={0.82}
                  >
                    <View style={styles.lessonIndexBadge}>
                      <Text style={styles.lessonIndexText}>{index + 1}</Text>
                    </View>

                    <View style={{ flex: 1 }}>
                      <Text style={styles.lessonRowTitle}>{lesson.title}</Text>
                      <Text style={styles.lessonRowMeta}>
                        {resolvedSummary
                          ? isRead
                            ? 'Summary ready • Read'
                            : 'Summary ready'
                          : 'No summary generated yet'}
                      </Text>
                    </View>

                    {Boolean(resolvedSummary) && (
                      <View
                        style={[
                          styles.statusBadge,
                          isRead ? styles.readBadge : styles.readyBadge,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            isRead ? styles.readBadgeText : styles.readyBadgeText,
                          ]}
                        >
                          {isRead ? 'Read' : 'Ready'}
                        </Text>
                      </View>
                    )}

                    <Ionicons
                      name="chevron-forward"
                      size={20}
                      color="#475569"
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      )}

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
    padding: 20,
    backgroundColor: '#F4F7FB',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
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
  moduleHeaderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  modCode: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
  },
  modTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    marginBottom: 14,
  },
  cardHeading: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardHelper: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 14,
  },
  lessonList: {
    gap: 10,
  },
  lessonRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  lessonIndexBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#DBEAFE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lessonIndexText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  lessonRowTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  lessonRowMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  readyBadge: {
    backgroundColor: '#DCFCE7',
  },
  readyBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  readBadge: {
    backgroundColor: '#E0E7FF',
  },
  readBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#3730A3',
  },
  contentBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 15,
    padding: 15,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 20,
    textAlign: 'center',
  },
  premiumBtn: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#0F172A',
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