import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EduSyncHeader } from '../../components/EduSyncHeader';
import Greeting from '../../components/Greeting';
import RecentActivity from '../../components/RecentActivity';
import RoboGreeter from '../../components/RoboGreeter';
import StreakCard from '../../components/StreakCard';
import TodaysPlan from '../../components/TodaysPlan';
import { auth, db } from '../../firebaseConfig';
import { updateExamModeSettings } from '../../services/semesterService';
import { syncStudyStreak } from '../../services/streakService';

interface AcademicSummary {
  university: string;
  faculty: string;
  department: string;
  year: string;
  semester: string;
  plan: 'free' | 'pro_semester';
}

type StudyRoute =
  | '/(tabs)/materials'
  | '/summary'
  | '/quizzes'
  | '/flashcards';

const STUDY_HUB_ITEMS: {
  key: string;
  title: string;
  subtitle: string;
  icon:
    | 'folder-open-outline'
    | 'document-text-outline'
    | 'help-circle-outline'
    | 'layers-outline';
  route: StudyRoute;
  iconBg: string;
  iconColor: string;
}[] = [
  {
    key: 'materials',
    title: 'Materials',
    subtitle: 'Notes & PDFs',
    icon: 'folder-open-outline',
    route: '/(tabs)/materials',
    iconBg: '#EFF6FF',
    iconColor: '#2563EB',
  },
  {
    key: 'summary',
    title: 'Summary',
    subtitle: 'AI key points',
    icon: 'document-text-outline',
    route: '/summary',
    iconBg: '#F0FDF4',
    iconColor: '#16A34A',
  },
  {
    key: 'quizzes',
    title: 'Quizzes',
    subtitle: 'Test yourself',
    icon: 'help-circle-outline',
    route: '/quizzes',
    iconBg: '#FEF3C7',
    iconColor: '#D97706',
  },
  {
    key: 'flashcards',
    title: 'Flashcards',
    subtitle: 'Quick recall',
    icon: 'layers-outline',
    route: '/flashcards',
    iconBg: '#EEF2FF',
    iconColor: '#4F46E5',
  },
];

export default function DashboardScreen() {
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const didInitRef = useRef(false);

  // Popup Card States
  const [profileVisible, setProfileVisible] = useState(false);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [academic, setAcademic] = useState<AcademicSummary>({
    university: 'Not set',
    faculty: 'Not set',
    department: 'Not set',
    year: '1',
    semester: '1',
    plan: 'free',
  });

  const [examTriggerDays, setExamTriggerDays] = useState('14');
  const [semesterEndDate, setSemesterEndDate] = useState('');
  const [manualExamMode, setManualExamMode] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!didInitRef.current) {
        didInitRef.current = true;
        return;
      }
      setRefreshKey((key) => key + 1);
    });

    return unsubscribe;
  }, []);

  const loadAccountDetails = useCallback(async () => {
    if (!user?.uid) return;
    try {
      setAccountLoading(true);
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        const data = snap.data();
        setAcademic({
          university:
            typeof data.university === 'string' && data.university
              ? data.university
              : 'Not set',
          faculty:
            typeof data.faculty === 'string' && data.faculty
              ? data.faculty
              : 'Not set',
          department:
            typeof data.department === 'string' && data.department
              ? data.department
              : 'Not set',
          year: String(data.year ?? 1),
          semester: String(data.semester ?? 1),
          plan: data.plan === 'pro_semester' ? 'pro_semester' : 'free',
        });
        setExamTriggerDays(String(data.examTriggerDays ?? 14));
        setSemesterEndDate(
          typeof data.semesterEndDate === 'string' ? data.semesterEndDate : ''
        );
        setManualExamMode(Boolean(data.manualExamMode));
      }
    } catch (error: any) {
      Alert.alert(
        'Load Error',
        error?.message || 'Could not load account details.'
      );
    } finally {
      setAccountLoading(false);
    }
  }, [user?.uid]);

  const openProfileCard = () => {
    setSettingsVisible(false);
    setProfileVisible(true);
    loadAccountDetails();
  };

  const openSettingsCard = () => {
    setProfileVisible(false);
    setSettingsVisible(true);
    loadAccountDetails();
  };

  const handleOpenStudyRoute = (route: StudyRoute) => {
    try {
      router.push(route);
    } catch {
      router.navigate(route);
    }
  };

  const handleSaveSettings = async () => {
    if (!user?.uid) return;
    try {
      setSavingSettings(true);
      await updateExamModeSettings(user.uid, {
        examTriggerDays: Math.max(1, Number(examTriggerDays) || 14),
        semesterEndDate: semesterEndDate.trim() || null,
        manualExamMode,
      });
      Alert.alert('Settings Saved', 'Your exam & semester settings are updated.');
      setSettingsVisible(false);
    } catch (error: any) {
      Alert.alert('Save Failed', error?.message || 'Could not save settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleLogout = async () => {
    try {
      setSigningOut(true);
      setProfileVisible(false);
      setSettingsVisible(false);
      await signOut(auth);
    } catch (error: any) {
      Alert.alert('Sign Out Failed', error?.message || 'Could not sign out.');
    } finally {
      setSigningOut(false);
    }
  };

  const handleSync = useCallback(async (isPull = false) => {
    try {
      if (isPull) setRefreshing(true);
      await syncStudyStreak();
      setRefreshKey((k) => k + 1);
    } finally {
      if (isPull) setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      handleSync(false);
    }, [handleSync])
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => handleSync(true)}
            tintColor="#2563EB"
          />
        }
      >
        <View style={styles.headerLayer}>
          <EduSyncHeader
            title="EduSync AI"
            subtitle="Smart study & exam readiness"
            onPressProfile={openProfileCard}
            onPressSettings={openSettingsCard}
          />
        </View>

        <View style={styles.heroBanner}>
          <Greeting />
          <RoboGreeter />

          <View style={styles.quickRow}>
            <TouchableOpacity
              style={styles.quickPill}
              onPress={() => handleOpenStudyRoute('/(tabs)/materials')}
              activeOpacity={0.85}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="sparkles-outline" size={16} color="#2563EB" />
              <Text style={styles.quickPillText}>Study Pack</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.quickPill, styles.quickPillPrimary]}
              onPress={() => handleOpenStudyRoute('/quizzes')}
              activeOpacity={0.85}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            >
              <Ionicons name="school-outline" size={16} color="#FFFFFF" />
              <Text style={styles.quickPillPrimaryText}>Practice Quiz</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* STUDY HUB GRID: Materials, Summary, Quizzes, Flashcards */}
        <View style={styles.hubCard}>
          <View style={styles.hubHeaderRow}>
            <Text style={styles.hubTitle}>Study Workspace</Text>
            <Text style={styles.hubHint}>Tap to open</Text>
          </View>

          <View style={styles.hubGrid}>
            {STUDY_HUB_ITEMS.map((item) => (
              <TouchableOpacity
                key={item.key}
                style={styles.hubTile}
                onPress={() => handleOpenStudyRoute(item.route)}
                activeOpacity={0.82}
              >
                <View
                  style={[styles.hubIconWrap, { backgroundColor: item.iconBg }]}
                >
                  <Ionicons name={item.icon} size={22} color={item.iconColor} />
                </View>
                <Text style={styles.hubTileTitle}>{item.title}</Text>
                <Text style={styles.hubTileSub}>{item.subtitle}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <StreakCard key={`streak-${refreshKey}`} />
        </View>

        <View style={styles.sectionBlock}>
          <TodaysPlan key={`plan-${refreshKey}`} />
        </View>

        <View style={styles.sectionBlock}>
          <RecentActivity key={`recent-${refreshKey}`} />
        </View>
      </ScrollView>

      {/* PROFILE POPUP CARD */}
      <Modal
        visible={profileVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setProfileVisible(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setProfileVisible(false)}
        >
          <Pressable style={styles.popupCard} onPress={() => {}}>
            <View style={styles.popupHeader}>
              <View style={styles.popupTitleRow}>
                <View style={styles.popupIconBadge}>
                  <Ionicons name="person" size={18} color="#2563EB" />
                </View>
                <View>
                  <Text style={styles.popupTitle}>Student Profile</Text>
                  <Text style={styles.popupSub} numberOfLines={1}>
                    {user?.isAnonymous
                      ? 'Guest Account'
                      : user?.email || 'Signed-in User'}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setProfileVisible(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {accountLoading ? (
              <ActivityIndicator color="#2563EB" style={{ marginVertical: 20 }} />
            ) : (
              <View style={styles.infoBox}>
                <Text style={styles.infoLine}>
                  <Text style={styles.infoKey}>University: </Text>
                  {academic.university}
                </Text>
                <Text style={styles.infoLine}>
                  <Text style={styles.infoKey}>Faculty: </Text>
                  {academic.faculty}
                </Text>
                <Text style={styles.infoLine}>
                  <Text style={styles.infoKey}>Department: </Text>
                  {academic.department}
                </Text>
                <Text style={styles.infoLine}>
                  <Text style={styles.infoKey}>Year & Semester: </Text>
                  Year {academic.year} · Sem {academic.semester}
                </Text>
                <Text style={styles.infoLine}>
                  <Text style={styles.infoKey}>Plan: </Text>
                  {academic.plan === 'pro_semester'
                    ? 'Semester Pass'
                    : 'Free Plan'}
                </Text>
              </View>
            )}

            <View style={styles.popupActions}>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => {
                  setProfileVisible(false);
                  router.push('/(tabs)/profile');
                }}
              >
                <Text style={styles.secondaryBtnText}>Full Profile</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.dangerBtn}
                onPress={handleLogout}
                disabled={signingOut}
              >
                <Ionicons name="log-out-outline" size={17} color="#DC2626" />
                <Text style={styles.dangerBtnText}>
                  {signingOut ? 'Signing out...' : 'Logout'}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      {/* SETTINGS POPUP CARD */}
      <Modal
        visible={settingsVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setSettingsVisible(false)}
        >
          <Pressable style={styles.popupCard} onPress={() => {}}>
            <View style={styles.popupHeader}>
              <View style={styles.popupTitleRow}>
                <View style={styles.popupIconBadge}>
                  <Ionicons name="settings" size={18} color="#2563EB" />
                </View>
                <View>
                  <Text style={styles.popupTitle}>Quick Settings</Text>
                  <Text style={styles.popupSub}>
                    Exam mode & semester preferences
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => setSettingsVisible(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            {accountLoading ? (
              <ActivityIndicator color="#2563EB" style={{ marginVertical: 20 }} />
            ) : (
              <>
                <Text style={styles.fieldLabel}>Exam Alert Lead Days</Text>
                <TextInput
                  style={styles.fieldInput}
                  keyboardType="number-pad"
                  value={examTriggerDays}
                  onChangeText={setExamTriggerDays}
                />

                <Text style={styles.fieldLabel}>
                  Semester End Date (YYYY-MM-DD)
                </Text>
                <TextInput
                  style={styles.fieldInput}
                  placeholder="2027-05-30"
                  placeholderTextColor="#94A3B8"
                  value={semesterEndDate}
                  onChangeText={setSemesterEndDate}
                />

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.switchTitle}>Manual Exam Mode</Text>
                    <Text style={styles.switchSub}>
                      Prioritize nearest exam modules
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
                  style={styles.primarySaveBtn}
                  onPress={handleSaveSettings}
                  disabled={savingSettings}
                >
                  {savingSettings ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <Text style={styles.primarySaveBtnText}>Save Settings</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.logoutFullBtn}
                  onPress={handleLogout}
                  disabled={signingOut}
                >
                  <Ionicons name="log-out-outline" size={18} color="#DC2626" />
                  <Text style={styles.dangerBtnText}>
                    {signingOut ? 'Signing out...' : 'Sign Out'}
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
  },
  headerLayer: {
    zIndex: 10,
  },
  heroBanner: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginTop: 8,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  quickPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
  },
  quickPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2563EB',
  },
  quickPillPrimary: {
    backgroundColor: '#2563EB',
  },
  quickPillPrimaryText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  hubCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 8,
    elevation: 2,
  },
  hubHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  hubTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  hubHint: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  hubTile: {
    width: '48.3%',
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  hubIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  hubTileTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  hubTileSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  sectionBlock: {
    marginBottom: 14,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  popupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  popupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  popupTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  popupIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  popupSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  infoBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
    marginBottom: 14,
  },
  infoLine: {
    fontSize: 13,
    color: '#334155',
  },
  infoKey: {
    fontWeight: '700',
    color: '#0F172A',
  },
  popupActions: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#EFF6FF',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#2563EB',
    fontWeight: '700',
    fontSize: 13,
  },
  dangerBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dangerBtnText: {
    color: '#DC2626',
    fontWeight: '800',
    fontSize: 13,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    marginTop: 6,
    marginBottom: 5,
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#F8FAFC',
    color: '#0F172A',
    fontSize: 13,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 12,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  switchSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  primarySaveBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 10,
  },
  primarySaveBtnText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  logoutFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingVertical: 11,
  },
});