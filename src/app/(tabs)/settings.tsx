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
  setUserPlanStatus,
  updateExamModeSettings,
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

  useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setLoading(true);
        setExamTriggerDays('14');
        setSemesterEndDate('');
        setManualExamMode(false);
        setPlan('free');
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
        const snap = await getDoc(doc(db, 'users', user.uid));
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
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.topIconBtn}
            onPress={() => router.navigate('/(tabs)')}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.title}>Settings</Text>
          <TouchableOpacity
            style={styles.topIconBtn}
            onPress={() => router.navigate('/(tabs)/profile')}
            activeOpacity={0.8}
          >
            <Ionicons name="person-outline" size={20} color="#0F172A" />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator color="#2563EB" style={{ marginTop: 30 }} />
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
              <TextInput
                style={styles.input}
                placeholder="2027-05-30"
                placeholderTextColor="#94A3B8"
                value={semesterEndDate}
                onChangeText={setSemesterEndDate}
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
                  trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                  thumbColor={manualExamMode ? '#2563EB' : '#F8FAFC'}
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
              <Text style={styles.cardTitle}>Account Plan</Text>
              <View style={styles.planBadge}>
                <Ionicons
                  name={plan === 'pro_semester' ? 'ribbon' : 'leaf-outline'}
                  size={18}
                  color={plan === 'pro_semester' ? '#F59E0B' : '#2563EB'}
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
  container: { flex: 1, backgroundColor: '#F4F7FB' },
  content: { padding: 20, paddingBottom: 40 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
  },
  topIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8EEF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 22, fontWeight: '800', color: '#0F172A' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E8EEF5',
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 12,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginTop: 8,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 14,
  },
  switchTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  switchSubtitle: { fontSize: 12, color: '#64748B', marginTop: 3 },
  primaryButton: {
    backgroundColor: '#2563EB',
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
  planText: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  proButton: {
    backgroundColor: '#F59E0B',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  proButtonText: { color: '#FFFFFF', fontWeight: '800' },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonText: { color: '#334155', fontWeight: '700' },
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