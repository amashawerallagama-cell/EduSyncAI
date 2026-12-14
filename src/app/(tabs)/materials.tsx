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
import { EduSyncHeader } from '../../components/EduSyncHeader';
import { auth } from '../../firebaseConfig';
import {
  getUserModulesWithLessons,
  StudentModuleWithLessons,
} from '../../services/lessonStudyService';

export default function MaterialsTab() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [loading, setLoading] = useState(true);
  const [modules, setModules] = useState<StudentModuleWithLessons[]>([]);

  const loadData = useCallback(async (userId: string, showLoader = true) => {
    try {
      if (showLoader) setLoading(true);
      const list = await getUserModulesWithLessons(userId);
      setModules(list);
    } catch (error: any) {
      console.error('Failed to load modules:', error);
      if (showLoader) {
        Alert.alert('Error', 'Could not load modules.');
      }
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
      pathname: '/module/[moduleId]',
      params: {
        moduleId: mod.id,
        moduleCode: mod.code,
        moduleName: mod.name,
      },
    });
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
        <Text style={styles.emptyTitle}>Sign In Required</Text>
        <Text style={styles.emptySub}>
          Sign in to view your modules and upload lesson materials.
        </Text>
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      <EduSyncHeader
        title="Materials"
        subtitle="Tap a module to view lessons & upload materials"
      />

      <Text style={styles.sectionLabel}>Modules ({modules.length})</Text>

      {modules.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.emptySub}>
            No modules found yet. Complete setup or reload semester modules in
            Profile.
          </Text>
        </View>
      ) : (
        <View style={styles.moduleList}>
          {modules.map((mod) => (
            <TouchableOpacity
              key={mod.id}
              style={styles.moduleCard}
              onPress={() => handleOpenModule(mod)}
              activeOpacity={0.8}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.modCode}>
                  {mod.code} • {mod.lessons.length} Lessons
                </Text>
                <Text style={styles.modName}>{mod.name}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#64748B" />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 18,
    paddingTop: 48,
    paddingBottom: 32,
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
  sectionLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  moduleList: {
    gap: 8,
    marginBottom: 18,
  },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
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
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
    textAlign: 'center',
  },
});