import { useEffect, useMemo, useState } from 'react';
import {
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import {
    UNIVERSITIES,
    getDepartmentsByFaculty,
    getFacultiesByUniversity,
} from '../constants/curriculumCatalog';
import {
    FREE_MODULE_LIMIT,
    StudentModule,
    addCustomModule,
    deleteUserModule,
    evaluateExamMode,
    getSemesterProfile,
    getSemesterProgressSummary,
    getUserModules,
    saveSemesterProfileAndSeedModules,
    setUserPlanStatus,
    toggleModuleTopic,
    updateCustomModule,
    updateExamModeSettings,
    updateModuleExamDate,
    updateModuleTopics,
} from '../services/semesterService';

interface Props {
  uid: string;
  showSetupSection?: boolean;
  initialProfile?: {
    university?: string;
    faculty?: string;
    department?: string;
    year?: number;
    semester?: number;
    semesterStartDate?: string | null;
    semesterEndDate?: string | null;
    examTriggerDays?: number;
    manualExamMode?: boolean;
    plan?: 'free' | 'pro_semester';
  };
}

export default function SemesterExamPanel({
  uid,
  initialProfile,
  showSetupSection = true,
}: Props) {
  const [university, setUniversity] = useState(
    initialProfile?.university || UNIVERSITIES[0]
  );
  const faculties = useMemo(() => getFacultiesByUniversity(university), [university]);
  const [faculty, setFaculty] = useState(
    initialProfile?.faculty || faculties[0] || 'Other Faculty'
  );
  const departments = useMemo(
    () => getDepartmentsByFaculty(university, faculty),
    [university, faculty]
  );
  const [department, setDepartment] = useState(
    initialProfile?.department || departments[0] || 'Other Department'
  );

  const [year, setYear] = useState<number>(initialProfile?.year || 4);
  const [semester, setSemester] = useState<number>(initialProfile?.semester || 1);
  const [semesterStartDate, setSemesterStartDate] = useState<string>(
    initialProfile?.semesterStartDate || '2026-08-01'
  );
  const [semesterEndDate, setSemesterEndDate] = useState<string>(
    initialProfile?.semesterEndDate || '2026-12-31'
  );

  const [examTriggerDays, setExamTriggerDays] = useState<number>(
    initialProfile?.examTriggerDays ?? 14
  );
  const [manualExamMode, setManualExamMode] = useState<boolean>(
    initialProfile?.manualExamMode ?? false
  );
  const [plan, setPlan] = useState<'free' | 'pro_semester'>(
    initialProfile?.plan || 'free'
  );

  const [modules, setModules] = useState<StudentModule[]>([]);
  const [loading, setLoading] = useState(false);

  // Custom module form state
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [customCode, setCustomCode] = useState('');
  const [customName, setCustomName] = useState('');
  const [customExamDate, setCustomExamDate] = useState('');
  const [customTopicsText, setCustomTopicsText] = useState('');
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingModule, setEditingModule] = useState<StudentModule | null>(null);
  const [editCode, setEditCode] = useState('');
  const [editName, setEditName] = useState('');
  const [editExamDate, setEditExamDate] = useState('');
  const [editTopicsText, setEditTopicsText] = useState('');

  // Paywall / Pro modal state
  const [proModalVisible, setProModalVisible] = useState(false);

  const isPro = plan === 'pro_semester';

  useEffect(() => {
    if (!uid) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setModules([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    (async () => {
      setModules([]);
      setLoading(true);
      try {
        const [profile, list] = await Promise.all([
          getSemesterProfile(uid),
          getUserModules(uid),
        ]);
        if (cancelled) return;
        if (profile) {
          setUniversity(profile.university || UNIVERSITIES[0]);
          setFaculty(profile.faculty || getFacultiesByUniversity(profile.university || UNIVERSITIES[0])[0]);
          setDepartment(profile.department || 'Other Department');
          setYear(profile.year);
          setSemester(profile.semester);
          setSemesterStartDate(profile.semesterStartDate || '2026-08-01');
          setSemesterEndDate(profile.semesterEndDate || '2026-12-31');
          setExamTriggerDays(profile.examTriggerDays ?? 14);
          setManualExamMode(profile.manualExamMode ?? false);
          setPlan(profile.plan || 'free');
        }
        setModules(list);
      } catch (e) {
        console.log('Error loading modules:', e);
        if (!cancelled) setModules([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const examStatus = useMemo(
    () => evaluateExamMode(modules, examTriggerDays, manualExamMode),
    [modules, examTriggerDays, manualExamMode]
  );

  const semesterSummary = useMemo(
    () => getSemesterProgressSummary(modules, semesterStartDate, semesterEndDate),
    [modules, semesterStartDate, semesterEndDate]
  );

  // Sort modules by exam urgency when Exam Mode is active
  const sortedModules = useMemo(() => {
    const copy = [...modules];
    if (!examStatus.isExamMode) return copy;

    return copy.sort((a, b) => {
      const aTime = a.examDate ? new Date(a.examDate).getTime() : Number.MAX_SAFE_INTEGER;
      const bTime = b.examDate ? new Date(b.examDate).getTime() : Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return (a.progress || 0) - (b.progress || 0);
    });
  }, [modules, examStatus.isExamMode]);

  async function handleAutoFetchModules() {
    if (!uid) return;
    setLoading(true);
    try {
      const res = await saveSemesterProfileAndSeedModules(
        uid,
        {
          university,
          faculty,
          department,
          year,
          semester,
          semesterStartDate: semesterStartDate || null,
          semesterEndDate: semesterEndDate || null,
          examTriggerDays,
          manualExamMode,
        },
        { isPro, overwriteExisting: modules.length === 0 }
      );
      const refreshed = await getUserModules(uid);
      setModules(refreshed);
      Alert.alert(
        'Saved',
        res.seededCount > 0
          ? `${res.seededCount} modules loaded for Year ${year}, Semester ${semester}.`
          : 'Semester details updated.'
      );
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Could not save semester profile.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateCustomModule() {
    if (!customCode.trim() || !customName.trim()) {
      Alert.alert('Missing Info', 'Please enter module code and module name.');
      return;
    }

    const topicTitles = customTopicsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await addCustomModule(
      uid,
      {
        code: customCode,
        name: customName,
        examDate: customExamDate.trim() || null,
        topicTitles: topicTitles.length > 0 ? topicTitles : ['Lecture Notes & Revision'],
      },
      isPro
    );

    if (!res.ok && res.reason === 'LIMIT_REACHED') {
      setCustomModalVisible(false);
      setProModalVisible(true);
      return;
    }

    if (res.module) {
      setModules((prev) => [...prev, res.module!]);
    }

    setCustomCode('');
    setCustomName('');
    setCustomExamDate('');
    setCustomTopicsText('');
    setCustomModalVisible(false);
  }

  function openEditModule(mod: StudentModule) {
    setEditingModule(mod);
    setEditCode(mod.code);
    setEditName(mod.name);
    setEditExamDate(mod.examDate || '');
    setEditTopicsText(mod.topics.map((topic) => topic.title).join(', '));
    setEditModalVisible(true);
  }

  async function handleDeleteModule(mod: StudentModule) {
    Alert.alert(
      'Delete Module',
      `Remove ${mod.code} - ${mod.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await deleteUserModule(uid, mod.id);
            setModules((previous) => previous.filter((item) => item.id !== mod.id));
          },
        },
      ]
    );
  }

  async function handleSaveModuleEdits() {
    if (!editingModule) return;
    if (!editCode.trim() || !editName.trim()) {
      Alert.alert('Missing Info', 'Please enter module code and module name.');
      return;
    }

    try {
      await updateCustomModule(uid, editingModule.id, {
        code: editCode,
        name: editName,
        examDate: editExamDate.trim() || null,
      });
      const topicTitles = editTopicsText
        .split(',')
        .map((title) => title.trim())
        .filter(Boolean);
      const topics =
        topicTitles.length > 0
          ? await updateModuleTopics(uid, editingModule.id, topicTitles)
          : editingModule.topics;

      setModules((previous) =>
        previous.map((mod) =>
          mod.id === editingModule.id
            ? {
                ...mod,
                code: editCode.trim().toUpperCase(),
                name: editName.trim(),
                examDate: editExamDate.trim() || null,
                topics,
                progress: topics.length > 0
                  ? topics.filter((topic) => topic.completed).length / topics.length * 100
                  : 0,
              }
            : mod
        )
      );
      setEditModalVisible(false);
      setEditingModule(null);
    } catch (error: any) {
      Alert.alert('Update Failed', error.message || 'Could not update module.');
    }
  }

  async function handleToggleTopic(mod: StudentModule, topicId: string) {
    const updated = await toggleModuleTopic(uid, mod, topicId);
    setModules((prev) => prev.map((m) => (m.id === mod.id ? updated : m)));
  }

  async function handleQuickSetExamDate(mod: StudentModule, daysFromNow: number) {
    const d = new Date();
    d.setDate(d.getDate() + daysFromNow);
    const isoDate = d.toISOString().slice(0, 10);
    await updateModuleExamDate(uid, mod.id, isoDate);
    setModules((prev) =>
      prev.map((m) => (m.id === mod.id ? { ...m, examDate: isoDate } : m))
    );
  }

  async function handleToggleManualExamMode() {
    const next = !manualExamMode;
    if (next && !isPro) {
      setProModalVisible(true);
      return;
    }
    setManualExamMode(next);
    if (uid) {
      await updateExamModeSettings(uid, { manualExamMode: next });
    }
  }

  async function handleUpgradePlan(nextPlan: 'free' | 'pro_semester') {
    setPlan(nextPlan);
    if (uid) {
      await setUserPlanStatus(uid, nextPlan);
    }
    setProModalVisible(false);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 40 }}>
      {/* EXAM MODE BANNER */}
      <View
        style={[
          styles.banner,
          examStatus.isExamMode ? styles.examBannerActive : styles.normalBanner,
        ]}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle}>
            {examStatus.isExamMode ? '🔥 EXAM MODE ACTIVE' : '📚 NORMAL STUDY MODE'}
          </Text>
          <Text style={styles.bannerSub}>
            {examStatus.isExamMode
              ? examStatus.nearestExamModule
                ? `Nearest exam: ${examStatus.nearestExamModule.code} in ${
                    examStatus.daysUntilNearestExam ?? '?'
                  } day(s). Focus on revision & weak topics!`
                : 'Manual Exam Mode enabled — prioritising exam readiness.'
              : semesterSummary.daysRemaining !== null
              ? `Semester ends in ${semesterSummary.daysRemaining} day(s) · Overall progress ${semesterSummary.overallModuleProgress}%`
              : `Overall module progress: ${semesterSummary.overallModuleProgress}%`}
          </Text>
        </View>

        <TouchableOpacity style={styles.smallBtn} onPress={handleToggleManualExamMode}>
          <Text style={styles.smallBtnText}>
            {manualExamMode ? 'Auto' : 'Exam ON'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* PLAN BADGE & UPGRADE TRIGGER */}
      <View style={styles.rowBetween}>
        <Text style={styles.planLabel}>
          Plan: <Text style={{ fontWeight: '700' }}>{isPro ? 'SEMESTER PASS (PRO)' : 'FREE'}</Text>{' '}
          ({modules.length}/{isPro ? '∞' : FREE_MODULE_LIMIT} modules)
        </Text>
        <TouchableOpacity onPress={() => setProModalVisible(true)}>
          <Text style={styles.upgradeLink}>
            {isPro ? 'Manage Pass' : 'Unlock Semester Pass'}
          </Text>
        </TouchableOpacity>
      </View>

      {showSetupSection ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>1. University & Semester Setup</Text>

        <Text style={styles.label}>University</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {UNIVERSITIES.map((u) => (
            <TouchableOpacity
              key={u}
              style={[styles.chip, university === u && styles.chipActive]}
              onPress={() => {
                setUniversity(u);
                const nextFaculties = getFacultiesByUniversity(u);
                const nextFaculty = nextFaculties[0] || 'Other Faculty';
                setFaculty(nextFaculty);
                setDepartment(
                  getDepartmentsByFaculty(u, nextFaculty)[0] || 'Other Department'
                );
              }}
            >
              <Text style={[styles.chipText, university === u && styles.chipTextActive]}>
                {u}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Faculty</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {faculties.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.chip, faculty === f && styles.chipActive]}
              onPress={() => {
                setFaculty(f);
                setDepartment(
                  getDepartmentsByFaculty(university, f)[0] || 'Other Department'
                );
              }}
            >
              <Text style={[styles.chipText, faculty === f && styles.chipTextActive]}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Department</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
          {departments.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.chip, department === d && styles.chipActive]}
              onPress={() => setDepartment(d)}
            >
              <Text style={[styles.chipText, department === d && styles.chipTextActive]}>
                {d}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.rowGap}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Year (1–4)</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={String(year)}
              onChangeText={(t) => setYear(Number(t) || 1)}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Semester (1–2)</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={String(semester)}
              onChangeText={(t) => setSemester(Number(t) || 1)}
            />
          </View>
        </View>

        <View style={styles.rowGap}>
          <View style={{ flex: 1 }}>
            <Text style={styles.label}>Semester End (YYYY-MM-DD)</Text>
            <TextInput
              style={styles.input}
              value={semesterEndDate}
              onChangeText={setSemesterEndDate}
              placeholder="2026-12-31"
            />
          </View>
          <View style={{ width: 110 }}>
            <Text style={styles.label}>Exam Alert Days</Text>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={String(examTriggerDays)}
              onChangeText={(t) => setExamTriggerDays(Number(t) || 14)}
            />
          </View>
        </View>

        <View style={styles.rowGap}>
          <TouchableOpacity
            style={[styles.primaryBtn, { flex: 1 }]}
            onPress={handleAutoFetchModules}
            disabled={loading}
          >
            <Text style={styles.primaryBtnText}>
              {loading ? 'Loading...' : 'Auto-Fetch & Save Modules'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => setCustomModalVisible(true)}
          >
            <Text style={styles.secondaryBtnText}>+ Custom</Text>
          </TouchableOpacity>
        </View>
        </View>
      ) : null}

      {/* MODULES & TOPIC PROGRESS */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {showSetupSection ? '2. ' : ''}Modules & Syllabus Progress ({modules.length})
        </Text>

        {sortedModules.length === 0 ? (
          <Text style={styles.mutedText}>
            {showSetupSection
              ? 'No modules yet. Tap "Auto-Fetch & Save Modules" or "+ Custom".'
              : 'No active modules yet. Add modules from the Semester screen.'}
          </Text>
        ) : (
          sortedModules.map((mod) => (
            <View key={mod.id} style={styles.moduleBox}>
              <View style={styles.rowBetween}>
                <Text style={styles.moduleTitle}>
                  {mod.code} · {mod.name}
                </Text>
                <Text style={styles.progressBadge}>{mod.progress}%</Text>
              </View>

              <Text style={styles.metaText}>
                Exam Date: {mod.examDate || 'Not set'}
              </Text>

              <TouchableOpacity
                style={styles.editModuleButton}
                onPress={() => openEditModule(mod)}
              >
                <Text style={styles.editModuleButtonText}>Edit Module / Topics</Text>
              </TouchableOpacity>
              {mod.isCustom ? (
                <TouchableOpacity
                  style={styles.deleteModuleButton}
                  onPress={() => handleDeleteModule(mod)}
                >
                  <Text style={styles.deleteModuleButtonText}>Delete</Text>
                </TouchableOpacity>
              ) : null}

              {/* Quick test buttons for setting exam proximity (e.g. 5 days or 20 days) */}
              <View style={styles.rowGapSmall}>
                <TouchableOpacity
                  style={styles.miniChip}
                  onPress={() => handleQuickSetExamDate(mod, 5)}
                >
                  <Text style={styles.miniChipText}>Exam in 5d</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.miniChip}
                  onPress={() => handleQuickSetExamDate(mod, 20)}
                >
                  <Text style={styles.miniChipText}>Exam in 20d</Text>
                </TouchableOpacity>
              </View>

              {mod.topics?.map((topic) => (
                <TouchableOpacity
                  key={topic.id}
                  style={styles.topicRow}
                  onPress={() => handleToggleTopic(mod, topic.id)}
                >
                  <Text style={styles.topicCheck}>{topic.completed ? '☑' : '☐'}</Text>
                  <Text
                    style={[
                      styles.topicText,
                      topic.completed && styles.topicCompleted,
                    ]}
                  >
                    {topic.title}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ))
        )}
      </View>

      {/* EDIT MODULE MODAL */}
      <Modal visible={editModalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Edit Module</Text>
            <TextInput
              style={styles.input}
              placeholder="Module Code"
              value={editCode}
              onChangeText={setEditCode}
            />
            <TextInput
              style={styles.input}
              placeholder="Module Name"
              value={editName}
              onChangeText={setEditName}
            />
            <TextInput
              style={styles.input}
              placeholder="Exam Date YYYY-MM-DD"
              value={editExamDate}
              onChangeText={setEditExamDate}
            />
            <TextInput
              style={styles.input}
              placeholder="Topics separated by comma"
              value={editTopicsText}
              onChangeText={setEditTopicsText}
              multiline
            />
            <View style={styles.rowGap}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }]}
                onPress={handleSaveModuleEdits}
              >
                <Text style={styles.primaryBtnText}>Save Changes</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setEditModalVisible(false)}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ADD CUSTOM MODULE MODAL */}
      <Modal visible={customModalVisible} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>Add Custom Module</Text>
            <TextInput
              style={styles.input}
              placeholder="Module Code (e.g. ITM4199)"
              value={customCode}
              onChangeText={setCustomCode}
            />
            <TextInput
              style={styles.input}
              placeholder="Module Name"
              value={customName}
              onChangeText={setCustomName}
            />
            <TextInput
              style={styles.input}
              placeholder="Exam Date YYYY-MM-DD (optional)"
              value={customExamDate}
              onChangeText={setCustomExamDate}
            />
            <TextInput
              style={styles.input}
              placeholder="Topics separated by comma (e.g. Topic 1, Topic 2)"
              value={customTopicsText}
              onChangeText={setCustomTopicsText}
            />
            <View style={styles.rowGap}>
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }]}
                onPress={handleCreateCustomModule}
              >
                <Text style={styles.primaryBtnText}>Add Module</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => setCustomModalVisible(false)}
              >
                <Text style={styles.secondaryBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SEMESTER PASS (FREEMIUM UPGRADE) MODAL */}
      <Modal visible={proModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.cardTitle}>🎓 EduSync Semester Pass</Text>
            <Text style={styles.mutedText}>
              Beat exam cramming with unlimited modules, full Exam Mode priority revision,
              and complete syllabus tracking.
            </Text>
            <Text style={styles.priceTag}>LKR 490 / Semester</Text>

            <TouchableOpacity
              style={[styles.primaryBtn, { marginBottom: 8 }]}
              onPress={() => handleUpgradePlan('pro_semester')}
            >
              <Text style={styles.primaryBtnText}>Activate Semester Pass (Demo)</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.secondaryBtn, { marginBottom: 8 }]}
              onPress={() => handleUpgradePlan('free')}
            >
              <Text style={styles.secondaryBtnText}>Switch Back to Free Tier</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setProModalVisible(false)}>
              <Text style={styles.cancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 14 },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
  },
  normalBanner: { backgroundColor: '#1E293B' },
  examBannerActive: { backgroundColor: '#7C2D12' },
  bannerTitle: { color: '#FFF', fontWeight: '800', fontSize: 15 },
  bannerSub: { color: '#F8FAFC', fontSize: 12, marginTop: 3 },
  smallBtn: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
  },
  smallBtnText: { color: '#FFF', fontWeight: '700', fontSize: 12 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  planLabel: { fontSize: 12, color: '#334155' },
  upgradeLink: { fontSize: 12, color: '#2563EB', fontWeight: '700' },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
    elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 10 },
  label: { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 5, marginTop: 6 },
  chipRow: { flexDirection: 'row', marginBottom: 4 },
  chip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    marginRight: 8,
  },
  chipActive: { backgroundColor: '#2563EB' },
  chipText: { fontSize: 12, color: '#334155' },
  chipTextActive: { color: '#FFF', fontWeight: '700' },
  rowGap: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 8 },
  rowGapSmall: { flexDirection: 'row', gap: 8, marginVertical: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  primaryBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  secondaryBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#1E293B', fontWeight: '700', fontSize: 13 },
  moduleBox: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    backgroundColor: '#F8FAFC',
  },
  moduleTitle: { fontWeight: '700', fontSize: 14, color: '#0F172A', flex: 1 },
  progressBadge: {
    backgroundColor: '#DBEAFE',
    color: '#1D4ED8',
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    fontSize: 12,
  },
  metaText: { fontSize: 12, color: '#64748B', marginTop: 2 },
  editModuleButton: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  editModuleButtonText: { fontSize: 11, fontWeight: '700', color: '#1D4ED8' },
  deleteModuleButton: {
    alignSelf: 'flex-start',
    marginTop: 6,
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  deleteModuleButtonText: { fontSize: 11, fontWeight: '700', color: '#DC2626' },
  miniChip: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  miniChipText: { fontSize: 11, fontWeight: '600', color: '#1E293B' },
  topicRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 4 },
  topicCheck: { fontSize: 15, marginRight: 8, color: '#2563EB' },
  topicText: { fontSize: 13, color: '#1E293B', flex: 1 },
  topicCompleted: { textDecorationLine: 'line-through', color: '#64748B' },
  mutedText: { fontSize: 13, color: '#64748B' },
  priceTag: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginVertical: 10 },
  cancelText: { textAlign: 'center', color: '#64748B', marginTop: 4, fontSize: 13 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: { backgroundColor: '#FFF', borderRadius: 14, padding: 16 },
});