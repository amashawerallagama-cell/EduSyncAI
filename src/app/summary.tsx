import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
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
import { EduSyncHeader } from '../components/EduSyncHeader';
import { auth } from '../firebaseConfig';
import {
  getUserModulesWithLessons,
  StudentModuleWithLessons,
} from '../services/lessonStudyService';

export default function SummaryModulesScreen() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modules, setModules] = useState<StudentModuleWithLessons[]>([]);

  const loadData = useCallback(async (userId: string, showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      const list = await getUserModulesWithLessons(userId);
      setModules(list);
    } catch (err) {
      console.error('Failed to load summary modules:', err);
    } finally {
      if (showLoader) setLoading(false);
      setRefreshing(false);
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
      pathname: '/summary/[moduleId]',
      params: {
        moduleId: mod.id,
        moduleCode: mod.code,
        moduleName: mod.name,
      },
    });
  };

  const handleRefresh = () => {
    if (!uid) return;
    setRefreshing(true);
    loadData(uid, false);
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

  if (!uid) {
    return (
      <View style={styles.center}>
        <View style={styles.emptyCard}>
          <Ionicons name="lock-closed-outline" size={32} color="#2563EB" />
          <Text style={styles.emptyTitle}>Sign In Required</Text>
          <Text style={styles.emptySub}>
            Sign in to view module and lesson summaries.
          </Text>
        </View>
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
          <Text style={styles.backText}>Home</Text>
        </TouchableOpacity>
      </View>

      <EduSyncHeader
        title="Summary"
        subtitle="Tap a module to view lesson summaries"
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
              const readyCount = mod.lessons.filter(
                (l) => Boolean(l.generated?.summary)
              ).length;
              return (
                <TouchableOpacity
                  key={mod.id}
                  style={styles.moduleBtn}
                  onPress={() => handleOpenModule(mod)}
                  activeOpacity={0.82}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modCode}>
                      {mod.code} • {mod.lessons.length} Lessons • {readyCount}{' '}
                      Ready
                    </Text>
                    <Text style={styles.modName}>{mod.name}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={19} color="#94A3B8" />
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
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E8EEF5',
    gap: 8,
    width: '100%',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    marginBottom: 14,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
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
    color: '#0F172A',
  },
  countPill: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2563EB',
    backgroundColor: '#EFF6FF',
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
    backgroundColor: '#F8FAFC',
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  modCode: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  modName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 2,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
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