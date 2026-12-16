import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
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
import { DateField } from '../../components/ui/DateField';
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
  gradient: readonly [string, string, ...string[]];
}[] = [
  {
    key: 'materials',
    title: 'Materials',
    subtitle: 'Notes & PDFs',
    icon: 'folder-open-outline',
    route: '/(tabs)/materials',
    gradient: ['#0EA5E9', '#6366F1'],
  },
  {
    key: 'summary',
    title: 'Summary',
    subtitle: 'AI key points',
    icon: 'document-text-outline',
    route: '/summary',
    gradient: ['#10B981', '#06B6D4'],
  },
  {
    key: 'quizzes',
    title: 'Quizzes',
    subtitle: 'Test yourself',
    icon: 'help-circle-outline',
    route: '/quizzes',
    gradient: ['#F59E0B', '#EC4899'],
  },
  {
    key: 'flashcards',
    title: 'Flashcards',
    subtitle: 'Quick recall',
    icon: 'layers-outline',
    route: '/flashcards',
    gradient: ['#8B5CF6', '#D946EF'],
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
            tintColor="#7C3AED"
          />
        }
      >
        <View style={styles.headerLayer}>
          <EduSyncHeader
            title="EduSync AI"
            subtitle="Smart study & exam readiness"
            onPressProfile={openProfileCard}
            onPressSettings={openSettingsCard}
          >
            <Greeting />
            <RoboGreeter />

            <View style={styles.quickRow}>
              <TouchableOpacity
                style={styles.quickPill}
                onPress={() => handleOpenStudyRoute('/(tabs)/materials')}
                activeOpacity={0.85}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons name="sparkles" size={16} color="#FFFFFF" />
                <Text style={styles.quickPillText}>Study Pack</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickPill, styles.quickPillPrimary]}
                onPress={() => handleOpenStudyRoute('/quizzes')}
                activeOpacity={0.85}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Ionicons name="school" size={16} color="#6D28D9" />
                <Text style={styles.quickPillPrimaryText}>Practice Quiz</Text>
              </TouchableOpacity>
            </View>
          </EduSyncHeader>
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
                style={styles.hubTileWrap}
                onPress={() => handleOpenStudyRoute(item.route)}
                activeOpacity={0.86}
              >
                <LinearGradient
                  colors={item.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.hubTile}
                >
                  <View style={styles.hubTileGlow} />
                  <View style={styles.hubIconWrap}>
                    <Ionicons name={item.icon} size={22} color="#FFFFFF" />
                  </View>
                  <Text style={styles.hubTileTitle}>{item.title}</Text>
                  <Text style={styles.hubTileSub}>{item.subtitle}</Text>
                  <Ionicons
                    name="arrow-forward-circle"
                    size={22}
                    color="rgba(255,255,255,0.85)"
                    style={styles.hubArrow}
                  />
                </LinearGradient>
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
                  <Ionicons name="person" size={18} color="#7C3AED" />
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
                <Ionicons name="close" size={22} color="#6B6A8A" />
              </TouchableOpacity>
            </View>

            {accountLoading ? (
              <ActivityIndicator color="#7C3AED" style={{ marginVertical: 20 }} />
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
                  <Ionicons name="settings" size={18} color="#7C3AED" />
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
                <Ionicons name="close" size={22} color="#6B6A8A" />
              </TouchableOpacity>
            </View>

            {accountLoading ? (
              <ActivityIndicator color="#7C3AED" style={{ marginVertical: 20 }} />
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
                <DateField
                  style={styles.fieldInput}
                  placeholder="2027-05-30"
                  placeholderTextColor="#A3A1BF"
                  value={semesterEndDate}
                  onChange={setSemesterEndDate}
                  title="Semester end date"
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
                    trackColor={{ false: '#D6D1EC', true: '#C4B5FD' }}
                    thumbColor={manualExamMode ? '#7C3AED' : '#FAF9FF'}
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
    backgroundColor: '#F6F4FE',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 28,
  },
  headerLayer: {
    zIndex: 10,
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
    paddingVertical: 12,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  quickPillText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  quickPillPrimary: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  quickPillPrimaryText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#6D28D9',
  },
  hubCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#ECE7FB',
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  hubHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  hubTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#1E1B4B',
    letterSpacing: -0.3,
  },
  hubHint: {
    fontSize: 11,
    fontWeight: '800',
    color: '#7C3AED',
    backgroundColor: '#F3EEFF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
  },
  hubGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 12,
  },
  hubTileWrap: {
    width: '48%',
    borderRadius: 22,
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 14,
    elevation: 5,
  },
  hubTileGlow: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    top: -40,
    right: -35,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  hubArrow: {
    position: 'absolute',
    right: 12,
    bottom: 12,
  },
  hubTile: {
    borderRadius: 22,
    padding: 15,
    minHeight: 132,
    overflow: 'hidden',
  },
  hubIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  hubTileTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  hubTileSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 2,
    fontWeight: '600',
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
    borderRadius: 26,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E9E4F7',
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
    backgroundColor: '#F3EEFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  popupTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  popupSub: {
    fontSize: 12,
    color: '#6B6A8A',
    marginTop: 1,
  },
  infoBox: {
    backgroundColor: '#FAF9FF',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    gap: 6,
    marginBottom: 14,
  },
  infoLine: {
    fontSize: 13,
    color: '#3F3D68',
  },
  infoKey: {
    fontWeight: '700',
    color: '#1E1B4B',
  },
  popupActions: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    backgroundColor: '#F3EEFF',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#7C3AED',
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
    color: '#4B4870',
    marginTop: 6,
    marginBottom: 5,
  },
  fieldInput: {
    borderWidth: 1,
    borderColor: '#D6D1EC',
    borderRadius: 11,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: '#FAF9FF',
    color: '#1E1B4B',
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
    color: '#1E1B4B',
  },
  switchSub: {
    fontSize: 11,
    color: '#6B6A8A',
    marginTop: 2,
  },
  primarySaveBtn: {
    backgroundColor: '#7C3AED',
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