import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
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
import {
  getDepartmentsByFaculty,
  getFacultiesByUniversity,
  UNIVERSITIES,
} from '../../constants/curriculumCatalog';
import { auth, db } from '../../firebaseConfig';
import {
  DEFAULT_REMINDER_SETTINGS,
  getSavedReminderSettings,
  scheduleDailyStudyNotifications,
  sendTestStudyNotification,
} from '../../services/notificationService';
import {
  saveSemesterProfileAndSeedModules,
  SemesterProfileInput,
  updateSemesterProfile,
} from '../../services/semesterService';

const MORNING_SLOTS = [
  { label: '7:00 AM', hour: 7, minute: 0 },
  { label: '8:00 AM', hour: 8, minute: 0 },
  { label: '9:00 AM', hour: 9, minute: 0 },
];

const EVENING_SLOTS = [
  { label: '6:00 PM', hour: 18, minute: 0 },
  { label: '7:30 PM', hour: 19, minute: 30 },
  { label: '9:00 PM', hour: 21, minute: 0 },
];

export default function ProfileScreen() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [selectedMorning, setSelectedMorning] = useState(MORNING_SLOTS[1]);
  const [selectedEvening, setSelectedEvening] = useState(EVENING_SLOTS[1]);
  const [savingReminders, setSavingReminders] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [reloadingModules, setReloadingModules] = useState(false);
  const [university, setUniversity] = useState(UNIVERSITIES[0]);
  const [faculty, setFaculty] = useState('');
  const [department, setDepartment] = useState('');
  const [year, setYear] = useState('1');
  const [semester, setSemester] = useState('1');
  const [semesterEndDate, setSemesterEndDate] = useState('');
  const [examTriggerDays, setExamTriggerDays] = useState('14');
  const [manualExamMode, setManualExamMode] = useState(false);
  const [profilePhotoUri, setProfilePhotoUri] = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);

  const faculties = getFacultiesByUniversity(university);
  const departments = getDepartmentsByFaculty(university, faculty);

  useEffect(
    () =>
      onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        setLoadingProfile(true);
        setFaculty('');
        setDepartment('');
        setYear('1');
        setSemester('1');
        setSemesterEndDate('');
        setExamTriggerDays('14');
        setManualExamMode(false);
        setProfilePhotoUri('');
      }),
    []
  );

  useEffect(() => {
    let cancelled = false;
    if (!user?.uid) {
      setLoadingProfile(false);
      return;
    }

    (async () => {
      try {
        const snap = await getDoc(doc(db, 'users', user.uid));
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data();
          const nextUniversity =
            typeof data.university === 'string' && data.university
              ? data.university
              : UNIVERSITIES[0];
          const nextFaculties = getFacultiesByUniversity(nextUniversity);
          const nextFaculty =
            typeof data.faculty === 'string' &&
            nextFaculties.includes(data.faculty)
              ? data.faculty
              : nextFaculties[0];
          const nextDepartments = getDepartmentsByFaculty(
            nextUniversity,
            nextFaculty
          );
          setUniversity(nextUniversity);
          setFaculty(nextFaculty);
          setDepartment(
            typeof data.department === 'string' &&
            nextDepartments.includes(data.department)
              ? data.department
              : nextDepartments[0]
          );
          setYear(String(data.year ?? 1));
          setSemester(String(data.semester ?? 1));
          setSemesterEndDate(
            typeof data.semesterEndDate === 'string' ? data.semesterEndDate : ''
          );
          setExamTriggerDays(String(data.examTriggerDays ?? 14));
          setManualExamMode(Boolean(data.manualExamMode));
          setProfilePhotoUri(
            typeof data.profilePhotoUri === 'string' ? data.profilePhotoUri : ''
          );
        } else {
          const nextFaculties = getFacultiesByUniversity(UNIVERSITIES[0]);
          setUniversity(UNIVERSITIES[0]);
          setFaculty(nextFaculties[0]);
          setDepartment(
            getDepartmentsByFaculty(UNIVERSITIES[0], nextFaculties[0])[0]
          );
        }
      } catch (error: any) {
        Alert.alert(
          'Profile Error',
          error.message || 'Could not load academic profile.'
        );
      } finally {
        if (!cancelled) setLoadingProfile(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [user?.uid]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await getSavedReminderSettings(user?.uid);
      if (!mounted) return;

      const matchedMorning =
        MORNING_SLOTS.find(
          (s) => s.hour === saved.morningHour && s.minute === saved.morningMinute
        ) ?? {
          label: `${saved.morningHour}:${String(saved.morningMinute).padStart(2, '0')}`,
          hour: saved.morningHour ?? DEFAULT_REMINDER_SETTINGS.morningHour,
          minute: saved.morningMinute ?? DEFAULT_REMINDER_SETTINGS.morningMinute,
        };

      const matchedEvening =
        EVENING_SLOTS.find(
          (s) => s.hour === saved.eveningHour && s.minute === saved.eveningMinute
        ) ?? {
          label: `${saved.eveningHour}:${String(saved.eveningMinute).padStart(2, '0')}`,
          hour: saved.eveningHour ?? DEFAULT_REMINDER_SETTINGS.eveningHour,
          minute: saved.eveningMinute ?? DEFAULT_REMINDER_SETTINGS.eveningMinute,
        };

      setSelectedMorning(matchedMorning);
      setSelectedEvening(matchedEvening);
    })();
    return () => {
      mounted = false;
    };
  }, [user?.uid]);

  const buildProfile = (): SemesterProfileInput => ({
    university,
    faculty,
    department,
    year: Math.max(1, Number(year) || 1),
    semester: Math.max(1, Number(semester) || 1),
    semesterEndDate: semesterEndDate.trim() || null,
    examTriggerDays: Math.max(1, Number(examTriggerDays) || 14),
    manualExamMode,
  });

  const handleChangeProfilePhoto = async () => {
    if (!user?.uid) {
      Alert.alert(
        'Sign In Required',
        'Please sign in to change your profile photo.'
      );
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permission Needed',
        'Allow photo access to choose a profile picture.'
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets[0]) return;

    try {
      setSavingPhoto(true);
      const uri = result.assets[0].uri;
      await setDoc(
        doc(db, 'users', user.uid),
        { profilePhotoUri: uri, updatedAt: serverTimestamp() },
        { merge: true }
      );
      setProfilePhotoUri(uri);
      Alert.alert('Photo Updated', 'Your profile photo has been saved.');
    } catch (error: any) {
      Alert.alert(
        'Photo Update Failed',
        error.message || 'Could not save the photo.'
      );
    } finally {
      setSavingPhoto(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.uid) {
      Alert.alert('Sign In Required', 'Please sign in to save your profile.');
      return;
    }
    if (!university || !faculty || !department) {
      Alert.alert(
        'Missing Details',
        'Select a university, faculty, and department.'
      );
      return;
    }

    try {
      setSavingProfile(true);
      await updateSemesterProfile(user.uid, buildProfile());
      Alert.alert('Profile Saved', 'Your academic profile has been updated.');
    } catch (error: any) {
      Alert.alert('Save Failed', error.message || 'Could not save the profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleReloadModules = async () => {
    if (!user?.uid) {
      Alert.alert('Sign In Required', 'Please sign in to reload modules.');
      return;
    }
    if (!university || !faculty || !department) {
      Alert.alert(
        'Missing Details',
        'Select a university, faculty, and department.'
      );
      return;
    }

    try {
      setReloadingModules(true);
      await updateSemesterProfile(user.uid, buildProfile());
      const result = await saveSemesterProfileAndSeedModules(
        user.uid,
        buildProfile(),
        { isPro: false, overwriteExisting: true }
      );
      Alert.alert(
        'Semester Reloaded',
        result.seededCount > 0
          ? `${result.seededCount} modules loaded for Year ${buildProfile().year}, Semester ${buildProfile().semester}.`
          : 'No catalog modules matched this selection. You can add custom modules from the Semester screen.'
      );
    } catch (error: any) {
      Alert.alert(
        'Reload Failed',
        error.message || 'Could not reload semester modules.'
      );
    } finally {
      setReloadingModules(false);
    }
  };

  const handleSaveReminders = async () => {
    try {
      setSavingReminders(true);
      const granted = await scheduleDailyStudyNotifications({
        morningHour: selectedMorning.hour,
        morningMinute: selectedMorning.minute,
        eveningHour: selectedEvening.hour,
        eveningMinute: selectedEvening.minute,
        uid: user?.uid,
      });

      if (!granted) {
        Alert.alert(
          'Permission Needed',
          'Please allow notifications in your device settings to receive daily study reminders.'
        );
        return;
      }

      Alert.alert(
        'Reminders Saved',
        `Morning motivation set for ${selectedMorning.label} and daily quiz prompt set for ${selectedEvening.label}.`
      );
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Could not schedule reminders.');
    } finally {
      setSavingReminders(false);
    }
  };

  const handleSendTest = async (type: 'morning' | 'quiz') => {
    try {
      setSendingTest(true);
      const granted = await sendTestStudyNotification(type);
      if (!granted) {
        Alert.alert(
          'Permission Needed',
          'Notification permission was not granted.'
        );
        return;
      }
      Alert.alert(
        'Test Scheduled',
        'A sample notification will appear in about 2 seconds.'
      );
    } catch (error: any) {
      Alert.alert(
        'Test Failed',
        error.message || 'Could not send test notification.'
      );
    } finally {
      setSendingTest(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar with Back + Settings Shortcut */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.topIconBtn}
            onPress={() => router.navigate('/(tabs)')}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color="#0F172A" />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Student Profile</Text>
          <TouchableOpacity
            style={styles.topIconBtn}
            onPress={() => router.navigate('/(tabs)/settings')}
            activeOpacity={0.8}
          >
            <Ionicons name="settings-outline" size={20} color="#0F172A" />
          </TouchableOpacity>
        </View>

        {/* Hero Profile Card */}
        <View style={styles.heroCard}>
          <TouchableOpacity
            style={styles.avatar}
            onPress={handleChangeProfilePhoto}
            disabled={savingPhoto}
            activeOpacity={0.85}
          >
            {savingPhoto ? (
              <ActivityIndicator color="#2563EB" />
            ) : profilePhotoUri ? (
              <Image
                source={{ uri: profilePhotoUri }}
                style={styles.profilePhoto}
                contentFit="cover"
              />
            ) : (
              <Ionicons name="person" size={38} color="#2563EB" />
            )}
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={13} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
          <Text style={styles.email}>
            {user?.isAnonymous ? 'Guest Account' : user?.email || 'User'}
          </Text>
          <Text style={styles.photoHint}>Tap avatar to update profile photo</Text>
        </View>

        {/* Academic Profile Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconBadge}>
              <Ionicons name="school-outline" size={18} color="#2563EB" />
            </View>
            <Text style={styles.cardTitle}>Academic Profile</Text>
          </View>

          {loadingProfile ? (
            <ActivityIndicator color="#2563EB" style={{ marginVertical: 20 }} />
          ) : (
            <>
              <Text style={styles.slotLabel}>University</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.optionRow}
              >
                {UNIVERSITIES.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.optionChip,
                      university === item && styles.optionChipActive,
                    ]}
                    onPress={() => {
                      setUniversity(item);
                      const nextFaculties = getFacultiesByUniversity(item);
                      const nextFaculty = nextFaculties[0] || 'Other Faculty';
                      setFaculty(nextFaculty);
                      setDepartment(
                        getDepartmentsByFaculty(item, nextFaculty)[0] ||
                          'Other Department'
                      );
                    }}
                  >
                    <Text
                      style={[
                        styles.optionChipText,
                        university === item && styles.optionChipTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.slotLabel}>Faculty</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.optionRow}
              >
                {faculties.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.optionChip,
                      faculty === item && styles.optionChipActive,
                    ]}
                    onPress={() => {
                      setFaculty(item);
                      setDepartment(
                        getDepartmentsByFaculty(university, item)[0] ||
                          'Other Department'
                      );
                    }}
                  >
                    <Text
                      style={[
                        styles.optionChipText,
                        faculty === item && styles.optionChipTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={styles.slotLabel}>Department</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.optionRow}
              >
                {departments.map((item) => (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.optionChip,
                      department === item && styles.optionChipActive,
                    ]}
                    onPress={() => setDepartment(item)}
                  >
                    <Text
                      style={[
                        styles.optionChipText,
                        department === item && styles.optionChipTextActive,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <View style={styles.profileInputRow}>
                <View style={styles.profileInputFlex}>
                  <Text style={styles.slotLabel}>Year</Text>
                  <TextInput
                    style={styles.profileInput}
                    keyboardType="number-pad"
                    value={year}
                    onChangeText={setYear}
                  />
                </View>
                <View style={styles.profileInputFlex}>
                  <Text style={styles.slotLabel}>Semester</Text>
                  <TextInput
                    style={styles.profileInput}
                    keyboardType="number-pad"
                    value={semester}
                    onChangeText={setSemester}
                  />
                </View>
              </View>

              <View style={styles.profileInputRow}>
                <View style={styles.profileInputFlex}>
                  <Text style={styles.slotLabel}>Semester End</Text>
                  <TextInput
                    style={styles.profileInput}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#94A3B8"
                    value={semesterEndDate}
                    onChangeText={setSemesterEndDate}
                  />
                </View>
                <View style={styles.profileInputNarrow}>
                  <Text style={styles.slotLabel}>Alert Days</Text>
                  <TextInput
                    style={styles.profileInput}
                    keyboardType="number-pad"
                    value={examTriggerDays}
                    onChangeText={setExamTriggerDays}
                  />
                </View>
              </View>

              <View style={styles.switchRow}>
                <Text style={styles.slotLabel}>Manual Exam Mode</Text>
                <Switch
                  value={manualExamMode}
                  onValueChange={setManualExamMode}
                  trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                  thumbColor={manualExamMode ? '#2563EB' : '#F8FAFC'}
                />
              </View>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveProfile}
                disabled={savingProfile}
                activeOpacity={0.85}
              >
                {savingProfile ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Profile</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.reloadButton,
                  reloadingModules && styles.disabledButton,
                ]}
                onPress={handleReloadModules}
                disabled={reloadingModules}
                activeOpacity={0.85}
              >
                {reloadingModules ? (
                  <ActivityIndicator color="#2563EB" size="small" />
                ) : (
                  <Text style={styles.reloadButtonText}>
                    Reload Semester Modules
                  </Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Daily Study Reminders Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconBadge}>
              <Ionicons name="notifications-outline" size={18} color="#2563EB" />
            </View>
            <Text style={styles.cardTitle}>Daily Study Reminders</Text>
          </View>
          <Text style={styles.cardSubtitle}>
            Get personalized morning motivation and a daily quiz prompt to review
            what you learned.
          </Text>

          <Text style={styles.slotLabel}>Morning Motivation Time</Text>
          <View style={styles.slotRow}>
            {MORNING_SLOTS.map((slot) => {
              const isSelected =
                slot.hour === selectedMorning.hour &&
                slot.minute === selectedMorning.minute;
              return (
                <TouchableOpacity
                  key={slot.label}
                  style={[styles.slotChip, isSelected && styles.slotChipActive]}
                  onPress={() => setSelectedMorning(slot)}
                >
                  <Text
                    style={[
                      styles.slotText,
                      isSelected && styles.slotTextActive,
                    ]}
                  >
                    {slot.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.slotLabel}>Daily Quiz Prompt Time</Text>
          <View style={styles.slotRow}>
            {EVENING_SLOTS.map((slot) => {
              const isSelected =
                slot.hour === selectedEvening.hour &&
                slot.minute === selectedEvening.minute;
              return (
                <TouchableOpacity
                  key={slot.label}
                  style={[styles.slotChip, isSelected && styles.slotChipActive]}
                  onPress={() => setSelectedEvening(slot)}
                >
                  <Text
                    style={[
                      styles.slotText,
                      isSelected && styles.slotTextActive,
                    ]}
                  >
                    {slot.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={styles.saveButton}
            onPress={handleSaveReminders}
            disabled={savingReminders}
            activeOpacity={0.85}
          >
            {savingReminders ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons
                  name="alarm-outline"
                  size={18}
                  color="#FFFFFF"
                  style={{ marginRight: 8 }}
                />
                <Text style={styles.saveButtonText}>
                  Save & Schedule Reminders
                </Text>
              </>
            )}
          </TouchableOpacity>

          <View style={styles.testRow}>
            <TouchableOpacity
              style={styles.testButton}
              onPress={() => handleSendTest('morning')}
              disabled={sendingTest}
            >
              <Text style={styles.testButtonText}>Test Morning</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.testButton}
              onPress={() => handleSendTest('quiz')}
              disabled={sendingTest}
            >
              <Text style={styles.testButtonText}>Test Quiz Alert</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Sign Out */}
        <View style={styles.menuContainer}>
          <TouchableOpacity
            style={styles.logoutButton}
            onPress={handleLogout}
            activeOpacity={0.85}
          >
            <Ionicons
              name="log-out-outline"
              size={20}
              color="#EF4444"
              style={{ marginRight: 8 }}
            />
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F4F7FB' },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 34,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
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
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  heroCard: {
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    marginBottom: 14,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: '#EFF6FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    overflow: 'visible',
  },
  profilePhoto: {
    width: 82,
    height: 82,
    borderRadius: 41,
  },
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  email: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  photoHint: { fontSize: 12, color: '#64748B', marginTop: 3 },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E8EEF5',
    marginBottom: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  cardIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 19,
    marginBottom: 14,
  },
  optionRow: { flexDirection: 'row', marginBottom: 10 },
  optionChip: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    marginRight: 8,
  },
  optionChipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  optionChipText: { fontSize: 12, color: '#334155', fontWeight: '600' },
  optionChipTextActive: { color: '#FFFFFF' },
  profileInputRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  profileInputFlex: { flex: 1 },
  profileInputNarrow: { width: 110 },
  profileInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#0F172A',
    marginBottom: 8,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 8,
  },
  reloadButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2563EB',
    backgroundColor: '#EFF6FF',
    paddingVertical: 12,
  },
  reloadButtonText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '700',
  },
  disabledButton: { opacity: 0.6 },
  slotLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  slotRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  slotChip: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  slotChipActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  slotText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  slotTextActive: {
    color: '#FFFFFF',
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderRadius: 14,
    paddingVertical: 13,
    marginBottom: 10,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  testRow: {
    flexDirection: 'row',
    gap: 10,
  },
  testButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  testButtonText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  menuContainer: { marginTop: 6 },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 16,
    paddingVertical: 14,
  },
  logoutText: { color: '#EF4444', fontSize: 15, fontWeight: '700' },
});