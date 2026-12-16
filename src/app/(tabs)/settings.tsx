import { EduSyncHeader } from '@/components/EduSyncHeader';
import { DateField, parseIsoDate } from '@/components/ui/DateField';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../../firebaseConfig';
import {
  StudentModule,
  getUserModules,
  setUserPlanStatus,
  updateExamModeSettings,
  updateModuleExamDate,
} from '../../services/semesterService';

export default function SettingsScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [examTriggerDays, setExamTriggerDays] = useState('14');
  const [semesterEndDate, setSemesterEndDate] = useState('');
  const [manualExamMode, setManualExamMode] = useState(false);
  const [plan, setPlan] = useState<'free' | 'pro_semester'>('free');
  const [modules, setModules] = useState<StudentModule[]>([]);
  const [examDates, setExamDates] = useState<Record<string, string>>({});
  const [savingExamDates, setSavingExamDates] = useState(false);

  useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setLoading(true);
        setExamTriggerDays('14');
        setSemesterEndDate('');
        setManualExamMode(false);
        setPlan('free');
        setModules([]);
        setExamDates({});
      }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    if (!user?.uid) {
      setLoading(false);
      return;
    }

    (async () => {
      try {
        const [snap, moduleList] = await Promise.all([
          getDoc(doc(db, 'users', user.uid)),
          getUserModules(user.uid),
        ]);
        if (!cancelled) {
          const sorted = [...moduleList].sort((a, b) => a.code.localeCompare(b.code));
          setModules(sorted);
          setExamDates(
            Object.fromEntries(sorted.map((m) => [m.id, m.examDate || '']))
          );
        }
        if (!cancelled && snap.exists()) {
          const data = snap.data();
          setExamTriggerDays(String(data.examTriggerDays ?? 14));
          setSemesterEndDate(
            typeof data.semesterEndDate === 'string' ? data.semesterEndDate : ''
          );
          setManualExamMode(Boolean(data.manualExamMode));
          setPlan(data.plan === 'pro_semester' ? 'pro_semester' : 'free');
        }
      } catch (error: any) {
        Alert.alert(
          'Settings Error',
          error.message || 'Could not load settings.'
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  const handleSave = async () => {
    if (!user?.uid) return;
    if (semesterEndDate.trim() && !parseIsoDate(semesterEndDate)) {
      Alert.alert('Invalid Date', 'Semester end date must be in YYYY-MM-DD format.');
      return;
    }
    try {
      setSaving(true);
      await updateExamModeSettings(user.uid, {
        examTriggerDays: Math.max(1, Number(examTriggerDays) || 14),
        semesterEndDate: semesterEndDate.trim() || null,
        manualExamMode,
      });
      Alert.alert(
        'Settings Saved',
        'Your semester and exam settings are updated.'
      );
    } catch (error: any) {
      Alert.alert('Save Failed', error.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveExamDates = async () => {
    if (!user?.uid) return;
    const invalid = modules.find(
      (m) => (examDates[m.id] || '').trim() && !parseIsoDate(examDates[m.id])
    );
    if (invalid) {
      Alert.alert(
        'Invalid Date',
        `${invalid.code} exam date must be in YYYY-MM-DD format.`
      );
      return;
    }
    const changed = modules.filter(
      (m) => (examDates[m.id] || '').trim() !== (m.examDate || '')
    );
    if (changed.length === 0) {
      Alert.alert('No Changes', 'Exam dates are already up to date.');
      return;
    }
    try {
      setSavingExamDates(true);
      await Promise.all(
        changed.map((m) =>
          updateModuleExamDate(user.uid, m.id, examDates[m.id].trim() || null)
        )
      );
      setModules((prev) =>
        prev.map((m) => ({ ...m, examDate: (examDates[m.id] || '').trim() || null }))
      );
      Alert.alert(
        'Exam Dates Saved',
        `${changed.length} exam date${changed.length === 1 ? '' : 's'} updated.`
      );
    } catch (error: any) {
      Alert.alert('Save Failed', error.message || 'Could not save exam dates.');
    } finally {
      setSavingExamDates(false);
    }
  };

  const handlePlanChange = async (nextPlan: 'free' | 'pro_semester') => {
    if (!user?.uid) return;
    try {
      await setUserPlanStatus(user.uid, nextPlan);
      setPlan(nextPlan);
      Alert.alert(
        nextPlan === 'pro_semester' ? 'Semester Pass Active' : 'Free Plan Active',
        nextPlan === 'pro_semester'
          ? 'Unlimited modules and full Exam Mode tools are ready.'
          : 'Your account is using the free 3-module plan.'
      );
    } catch (error: any) {
      Alert.alert('Plan Update Failed', error.message || 'Could not update plan.');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch (error: any) {
      Alert.alert('Sign Out Failed', error.message || 'Could not sign out.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <EduSyncHeader
          title="Settings"
          subtitle="Tune exam alerts, semester dates & your account"
          onBack={() => router.navigate('/(tabs)')}
          backLabel="Home"
          onPressProfile={() => router.navigate('/(tabs)/profile')}
          colors={['#1E1B4B', '#4F46E5', '#7C3AED']}
        />

        {loading ? (
          <ActivityIndicator color="#7C3AED" style={{ marginTop: 30 }} />
        ) : (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Semester & Exam</Text>

              <Text style={styles.label}>Exam Alert Lead Days</Text>
              <TextInput
                style={styles.input}
                keyboardType="number-pad"
                value={examTriggerDays}
                onChangeText={setExamTriggerDays}
              />

              <Text style={styles.label}>Semester End Date (YYYY-MM-DD)</Text>
              <DateField
                style={styles.input}
                placeholder="2027-05-30"
                placeholderTextColor="#A3A1BF"
                value={semesterEndDate}
                onChange={setSemesterEndDate}
                title="Semester end date"
              />

              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Manual Exam Mode</Text>
                  <Text style={styles.switchSubtitle}>
                    Prioritize the nearest exam and lowest-progress modules.
                  </Text>
                </View>
                <Switch
                  value={manualExamMode}
                  onValueChange={setManualExamMode}
                  trackColor={{ false: '#D6D1EC', true: '#C4B5FD' }}
                  thumbColor={manualExamMode ? '#7C3AED' : '#FAF9FF'}
                />
              </View>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={handleSave}
                disabled={saving}
                activeOpacity={0.85}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.primaryButtonText}>Save Exam Settings</Text>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Exam Dates</Text>
              {modules.length === 0 ? (
                <Text style={styles.switchSubtitle}>
                  No modules yet. Add modules from the Semester screen to set
                  their exam dates.
                </Text>
              ) : (
                <>
                  {modules.map((m) => (
                    <View key={m.id} style={styles.examRow}>
                      <Text style={styles.label} numberOfLines={1}>
                        {m.code} · {m.name}
                      </Text>
                      <DateField
                        style={styles.input}
                        placeholder="YYYY-MM-DD (not set)"
                        placeholderTextColor="#A3A1BF"
                        value={examDates[m.id] || ''}
                        onChange={(val) =>
                          setExamDates((prev) => ({ ...prev, [m.id]: val }))
                        }
                        title={`${m.code} exam date`}
                      />
                    </View>
                  ))}
                  <TouchableOpacity
                    style={[styles.primaryButton, { marginTop: 14 }]}
                    onPress={handleSaveExamDates}
                    disabled={savingExamDates}
                    activeOpacity={0.85}
                  >
                    {savingExamDates ? (
                      <ActivityIndicator color="#FFFFFF" size="small" />
                    ) : (
                      <Text style={styles.primaryButtonText}>Save Exam Dates</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Account Plan</Text>
              <View style={styles.planBadge}>
                <Ionicons
                  name={plan === 'pro_semester' ? 'ribbon' : 'leaf-outline'}
                  size={18}
                  color={plan === 'pro_semester' ? '#F59E0B' : '#7C3AED'}
                />
                <Text style={styles.planText}>
                  {plan === 'pro_semester' ? 'Semester Pass' : 'Free Plan'}
                </Text>
              </View>

              {plan === 'free' ? (
                <TouchableOpacity
                  style={styles.proButton}
                  onPress={() => handlePlanChange('pro_semester')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.proButtonText}>
                    Activate Semester Pass (Demo)
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.secondaryButton}
                  onPress={() => handlePlanChange('free')}
                  activeOpacity={0.85}
                >
                  <Text style={styles.secondaryButtonText}>
                    Switch to Free Plan
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <TouchableOpacity
              style={styles.signOutButton}
              onPress={handleSignOut}
              activeOpacity={0.85}
            >
              <Ionicons name="log-out-outline" size={20} color="#DC2626" />
              <Text style={styles.signOutText}>Sign Out</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F4FE' },
  content: { padding: 20, paddingBottom: 40 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#ECE7FB',
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 3,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E1B4B',
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4B4870',
    marginTop: 8,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E9E4F7',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#FAF9FF',
    color: '#1E1B4B',
  },
  examRow: { marginBottom: 4 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 14,
  },
  switchTitle: { fontSize: 14, fontWeight: '700', color: '#1E1B4B' },
  switchSubtitle: { fontSize: 12, color: '#6B6A8A', marginTop: 3 },
  primaryButton: {
    backgroundColor: '#7C3AED',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryButtonText: { color: '#FFFFFF', fontWeight: '800' },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  planText: { fontSize: 15, fontWeight: '800', color: '#1E1B4B' },
  proButton: {
    backgroundColor: '#F59E0B',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  proButtonText: { color: '#FFFFFF', fontWeight: '800' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#D6D1EC',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: { color: '#3F3D68', fontWeight: '700' },
  signOutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingVertical: 14,
  },
  signOutText: { color: '#DC2626', fontSize: 15, fontWeight: '800' },
});