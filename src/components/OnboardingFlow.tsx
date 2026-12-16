import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { DateField } from '@/components/ui/DateField';
import { DecorBlobs } from '@/components/ui/DecorBlobs';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { FieldBlock, SignupStepLayout } from '@/components/onboarding/SignupStepLayout';
import { Brand, Gradients } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { auth, db } from '../firebaseConfig';
import {
  CurriculumModuleTemplate,
  UNIVERSITIES,
  getDegreesByDepartment,
  getDepartmentsByFaculty,
  getFacultiesByUniversity,
  getMatchingModules,
  getProgrammeInfo,
  getSemestersForSelection,
  getYearsForSelection,
} from '../constants/curriculumCatalog';
import { isClaudeConfigured, suggestSemesterModules } from '../services/aiStudyGenerator';
import { StudentModule, SyllabusTopic } from '../services/semesterService';

interface Props {
  onComplete: (uid: string) => void;
  onSwitchToLogin?: () => void;
}

type FlowStage =
  | 'welcome_anim'
  | 'app_idea'
  | 'signin_guide'
  | 'signin_form'
  | 'signup_uni_faculty'
  | 'signup_dept_year_sem'
  | 'signup_modules_electives'
  | 'signup_dates'
  | 'signup_credentials';

const IDEA_SLIDES = [
  {
    tag: 'SMART STUDY COMMAND CENTER',
    title: 'Learn, Practice & Track Exam Readiness',
    body: 'Organize PDFs by module, master topics step by step, and get ready for exams without losing track of your semester.',
  },
  {
    tag: 'SEMESTER PASS (PAID)',
    title: 'Exam Mode & Full Module Exam Quizzes',
    body: 'Upgrade to Semester Pass to unlock Exam Mode and launch module-wise Full Exam Practice Quizzes covering your studied lessons.',
  },
];

const GUIDE_STEPS = [
  {
    step: '01',
    title: 'Study Materials',
    desc: 'Upload PDFs into module categories, read topic summaries, and track studied vs. completed topics.',
  },
  {
    step: '02',
    title: 'Practice & Full Exam Quizzes',
    desc: 'Practice with topic quizzes, spaced-repetition flashcards, weak-area drills, and module-wise Full Exam Practice Quizzes (Semester Pass).',
  },
  {
    step: '03',
    title: 'Progress & Exam Countdown',
    desc: 'Check your semester days left, module credits, syllabus progress, and Exam Readiness Score.',
  },
];

export default function OnboardingFlow({ onComplete, onSwitchToLogin }: Props) {
  const insets = useSafeAreaInsets();
  const [stage, setStage] = useState<FlowStage>('welcome_anim');
  const [ideaIdx, setIdeaIdx] = useState(0);
  const [guideIdx, setGuideIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Welcome animation
  const logoScale = useRef(new Animated.Value(0.65)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;

  // Animated transition for idea text & module list
  const cardFade = useRef(new Animated.Value(1)).current;
  const cardSlide = useRef(new Animated.Value(0)).current;

  // Sign-In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Cascading academic selection (select only)
  const [university, setUniversity] = useState<string>(UNIVERSITIES[0] || '');
  const faculties = useMemo(() => getFacultiesByUniversity(university), [university]);
  const [faculty, setFaculty] = useState<string>('');

  const departments = useMemo(
    () => getDepartmentsByFaculty(university, faculty),
    [university, faculty]
  );
  const [department, setDepartment] = useState<string>('');

  const degrees = useMemo(
    () => getDegreesByDepartment(university, faculty, department),
    [university, faculty, department]
  );
  const [degreeChoice, setDegreeChoice] = useState<string>('');
  // Always a valid degree for the current department ('' when none is verified yet).
  const degree = degrees.includes(degreeChoice) ? degreeChoice : degrees[0] ?? '';
  const programmeInfo = useMemo(
    () => getProgrammeInfo(university, faculty, degree || undefined),
    [university, faculty, degree]
  );

  const years = useMemo(
    () => getYearsForSelection(university, faculty, department, degree || undefined),
    [university, faculty, department, degree]
  );
  const [year, setYear] = useState<number>(1);

  const semesters = useMemo(
    () => getSemestersForSelection(university, faculty, department, year, degree || undefined),
    [university, faculty, department, year, degree]
  );
  const [semester, setSemester] = useState<number>(1);

  /**
   * Cascading selection: changing a parent resets every dependent choice to the
   * first valid option, so an invalid combination can never be selected.
   */
  function resetFromDegree(u: string, f: string, d: string, deg: string) {
    setDegreeChoice(deg);
    const nextYears = getYearsForSelection(u, f, d, deg || undefined);
    const nextYear = nextYears[0] ?? 1;
    setYear(nextYear);
    setSemester(getSemestersForSelection(u, f, d, nextYear, deg || undefined)[0] ?? 1);
  }

  function selectDepartment(d: string, u = university, f = faculty) {
    setDepartment(d);
    resetFromDegree(u, f, d, getDegreesByDepartment(u, f, d)[0] ?? '');
  }

  function selectFaculty(f: string, u = university) {
    setFaculty(f);
    selectDepartment(getDepartmentsByFaculty(u, f)[0] ?? '', u, f);
  }

  function selectUniversity(u: string) {
    setUniversity(u);
    selectFaculty(getFacultiesByUniversity(u)[0] ?? '', u);
  }

  function selectDegree(deg: string) {
    resetFromDegree(university, faculty, department, deg);
  }

  function selectYear(y: number) {
    setYear(y);
    setSemester(
      getSemestersForSelection(university, faculty, department, y, degree || undefined)[0] ?? 1
    );
  }

  // Modules & Electives: built-in catalog first, Claude suggestions when the catalog has none
  const catalogTemplates: CurriculumModuleTemplate[] = useMemo(
    () =>
      getMatchingModules(university, faculty, department, year, semester, degree || undefined),
    [university, faculty, department, year, semester, degree]
  );
  // AI results are tied to the selection they were generated for, so changing
  // degree / year / semester automatically hides stale suggestions.
  const selectionKey = `${university}|${faculty}|${department}|${degree}|${year}|${semester}`;
  const [aiResult, setAiResult] = useState<{
    key: string;
    modules: CurriculumModuleTemplate[] | null;
    error: string | null;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const aiTemplates = aiResult?.key === selectionKey ? aiResult.modules : null;
  const aiError = aiResult?.key === selectionKey ? aiResult.error : null;
  const usingAiModules = catalogTemplates.length === 0;

  const matchedTemplates: CurriculumModuleTemplate[] = useMemo(
    () => (catalogTemplates.length > 0 ? catalogTemplates : aiTemplates ?? []),
    [catalogTemplates, aiTemplates]
  );

  async function loadAiModules() {
    const key = selectionKey;
    if (!isClaudeConfigured()) {
      setAiResult({
        key,
        modules: null,
        error: 'AI suggestions are unavailable: the Claude API key is not configured.',
      });
      return;
    }
    setAiLoading(true);
    try {
      const suggested = await suggestSemesterModules({
        university,
        faculty,
        department: degree ? `${degree} (${department})` : department,
        year,
        semester,
      });
      setAiResult({
        key,
        error: null,
        modules: suggested.map((m) => ({
          id: `ai-${m.code.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}`,
          code: m.code,
          name: m.name,
          credits: m.credits,
          isElective: m.isElective,
          defaultTopics: m.topics,
        })),
      });
    } catch (err: any) {
      setAiResult({
        key,
        modules: null,
        error: err?.message || 'Could not get AI module suggestions.',
      });
    } finally {
      setAiLoading(false);
    }
  }

  /** Opens the modules step, asking Claude for modules if the catalog has none. */
  function goToModulesStep() {
    animateTransition(() => setStage('signup_modules_electives'));
    if (usingAiModules && !aiTemplates && !aiLoading && isClaudeConfigured()) {
      loadAiModules();
    }
  }

  const coreModules = useMemo(
    () => matchedTemplates.filter((m) => !m.isElective),
    [matchedTemplates]
  );
  const electiveModules = useMemo(
    () => matchedTemplates.filter((m) => !!m.isElective),
    [matchedTemplates]
  );

  const [selectedElectiveCodes, setSelectedElectiveCodes] = useState<string[]>([]);
  const [moduleExamDates, setModuleExamDates] = useState<Record<string, string>>({});
  const [semesterEndDate, setSemesterEndDate] = useState<string>('2027-05-30');
  const [examTriggerDays, setExamTriggerDays] = useState<number>(14);

  // Final account credentials
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Launch animation
  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 5,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 750,
        useNativeDriver: true,
      }),
    ]).start();

    const t = setTimeout(() => {
      setStage((curr) => (curr === 'welcome_anim' ? 'app_idea' : curr));
    }, 2000);

    return () => clearTimeout(t);
  }, []);

  // Keep cascading selections valid
  useEffect(() => {
    const facs = getFacultiesByUniversity(university);
    const nextFac = facs.includes(faculty) ? faculty : facs[0] || '';
    setFaculty(nextFac);
  }, [university]);

  useEffect(() => {
    const depts = getDepartmentsByFaculty(university, faculty);
    const nextDept = depts.includes(department) ? department : depts[0] || '';
    setDepartment(nextDept);
  }, [university, faculty]);

  useEffect(() => {
    const yrs = getYearsForSelection(university, faculty, department, degree || undefined);
    const nextYr = yrs.includes(year) ? year : yrs[0] || 1;
    setYear(nextYr);
  }, [university, faculty, department, degree]);

  useEffect(() => {
    const sems = getSemestersForSelection(university, faculty, department, year, degree || undefined);
    const nextSem = sems.includes(semester) ? semester : sems[0] || 1;
    setSemester(nextSem);
  }, [university, faculty, department, year, degree]);

  // Reset electives & exam dates when semester changes
  useEffect(() => {
    setSelectedElectiveCodes(electiveModules.length > 0 ? [electiveModules[0].code] : []);
    const initialDates: Record<string, string> = {};
    matchedTemplates.forEach((m) => {
      initialDates[m.code] = '';
    });
    setModuleExamDates(initialDates);
  }, [matchedTemplates]);

  function animateTransition(callback: () => void) {
    cardFade.setValue(0);
    cardSlide.setValue(14);
    callback();
    Animated.parallel([
      Animated.timing(cardFade, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
      Animated.timing(cardSlide, {
        toValue: 0,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }

  function toggleElective(code: string) {
    setSelectedElectiveCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }

  const activeTemplates: CurriculumModuleTemplate[] = useMemo(() => {
    const chosenElectives = electiveModules.filter((e) =>
      selectedElectiveCodes.includes(e.code)
    );
    return [...coreModules, ...chosenElectives];
  }, [coreModules, electiveModules, selectedElectiveCodes]);

  async function handleSignInSubmit() {
    if (!loginEmail.trim() || !loginPassword) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const cred = await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
      onComplete(cred.user.uid);
    } catch (err: any) {
      Alert.alert('Sign In Failed', err?.message || 'Could not sign in.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleFinishSignUp() {
    const emailClean = regEmail.trim();
    if (!emailClean || regPassword.length < 6) {
      Alert.alert('Invalid Credentials', 'Enter a valid email and password (min 6 chars).');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      Alert.alert('Password Mismatch', 'Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const cred = await createUserWithEmailAndPassword(auth, emailClean, regPassword);
      const uid = cred.user.uid;

      const totalCredits = activeTemplates.reduce((sum, m) => sum + (m.credits || 3), 0);

      await setDoc(
        doc(db, 'users', uid),
        {
          email: emailClean,
          university,
          faculty,
          department,
          degree,
          year,
          semester,
          totalCredits,
          semesterEndDate: semesterEndDate.trim() || null,
          examTriggerDays: examTriggerDays || 14,
          examModeEnabled: false,
          hasSemesterPass: false,
          plan: 'free',
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      for (const tpl of activeTemplates) {
        const modId = `${tpl.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        const topics: SyllabusTopic[] = tpl.defaultTopics.map((title, i) => ({
          id: `topic-${i + 1}`,
          title,
          completed: false,
        }));

        const studentMod: StudentModule = {
          id: modId,
          code: tpl.code,
          name: tpl.name,
          credits: tpl.credits ?? 3,
          examDate: moduleExamDates[tpl.code]?.trim() || null,
          topics,
          progress: 0,
          isCustom: false,
        };

        await setDoc(doc(db, 'users', uid, 'modules', modId), studentMod);
      }

      Alert.alert('All Set to Study!', 'Your semester modules and schedule are ready.');
      onComplete(uid);
    } catch (err: any) {
      Alert.alert('Registration Failed', err?.message || 'Could not create account.');
    } finally {
      setSubmitting(false);
    }
  }

  // 1. LAUNCH ANIMATION
  if (stage === 'welcome_anim') {
    return (
      <View style={styles.splashContainer}>
        <LinearGradient
          colors={Gradients.hero}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        <DecorBlobs />
        <Animated.View
          style={[
            styles.splashCard,
            { opacity: logoOpacity, transform: [{ scale: logoScale }] },
          ]}
        >
          <Text style={styles.splashEmoji}>🎓</Text>
          <Text style={styles.splashTitle}>EduSync AI</Text>
          <Text style={styles.splashSub}>Smart Study & Exam Readiness Assistant</Text>
        </Animated.View>
        <TouchableOpacity onPress={() => animateTransition(() => setStage('app_idea'))}>
          <Text style={styles.splashHint}>Tap to continue →</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // 2. OVERALL IDEA + SIGN IN / SIGN UP CHOICE
  if (stage === 'app_idea') {
    const slide = IDEA_SLIDES[ideaIdx];
    return (
      <ScrollView
        style={styles.screenBg}
        contentContainerStyle={[
          styles.screen,
          { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 18 },
        ]}
      >
        <Animated.View
          style={[
            styles.card,
            { opacity: cardFade, transform: [{ translateY: cardSlide }] },
          ]}
        >
          <Text style={styles.pill}>{slide.tag}</Text>
          <Text style={styles.title}>{slide.title}</Text>
          <Text style={styles.bodyText}>{slide.body}</Text>

          <View style={styles.dots}>
            {IDEA_SLIDES.map((_, idx) => (
              <TouchableOpacity
                key={idx}
                onPress={() => animateTransition(() => setIdeaIdx(idx))}
                style={[styles.dot, idx === ideaIdx && styles.dotActive]}
              />
            ))}
          </View>

          <View style={styles.rowGap}>
            {ideaIdx < IDEA_SLIDES.length - 1 ? (
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }]}
                onPress={() => animateTransition(() => setIdeaIdx((i) => i + 1))}
              >
                <Text style={styles.primaryBtnText}>Next →</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.primaryBtn, { flex: 1 }]}
                onPress={() => animateTransition(() => setStage('signup_uni_faculty'))}
              >
                <Text style={styles.primaryBtnText}>Start Sign Up →</Text>
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => {
              setGuideIdx(0);
              animateTransition(() => setStage('signin_guide'));
            }}
          >
            <Text style={styles.outlineBtnText}>Already have an account? Sign In</Text>
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    );
  }

  // 3A. SIGN-IN WELCOME + USER GUIDE (CONTINUE / SKIP)
  if (stage === 'signin_guide') {
    const g = GUIDE_STEPS[guideIdx];
    return (
      <ScrollView
        style={styles.screenBg}
        contentContainerStyle={[
          styles.screen,
          { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 18 },
        ]}
      >
        <View style={styles.topRow}>
          <Text style={styles.stepLabel}>Welcome • User Guide</Text>
          <TouchableOpacity onPress={() => animateTransition(() => setStage('signin_form'))}>
            <Text style={styles.skipText}>Skip →</Text>
          </TouchableOpacity>
        </View>

        <Animated.View
          style={[
            styles.card,
            { opacity: cardFade, transform: [{ translateY: cardSlide }] },
          ]}
        >
          <Text style={styles.welcomeBanner}>Welcome to EduSync AI</Text>
          <Text style={styles.guideStepNum}>GUIDE {g.step} / 03</Text>
          <Text style={styles.title}>{g.title}</Text>
          <Text style={styles.bodyText}>{g.desc}</Text>

          <View style={styles.rowGap}>
            {guideIdx > 0 && (
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={() => animateTransition(() => setGuideIdx((i) => i - 1))}
              >
                <Text style={styles.secondaryBtnText}>← Back</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.primaryBtn, { flex: 1 }]}
              onPress={() => {
                if (guideIdx < GUIDE_STEPS.length - 1) {
                  animateTransition(() => setGuideIdx((i) => i + 1));
                } else {
                  animateTransition(() => setStage('signin_form'));
                }
              }}
            >
              <Text style={styles.primaryBtnText}>
                {guideIdx < GUIDE_STEPS.length - 1 ? 'Continue →' : 'Continue to Sign In →'}
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    );
  }

  // 3B. SIGN-IN FORM
  if (stage === 'signin_form') {
    return (
      <ScrollView
        style={styles.screenBg}
        contentContainerStyle={[
          styles.screen,
          { paddingTop: insets.top + 18, paddingBottom: insets.bottom + 18 },
        ]}
      >
        <View style={styles.card}>
          <Text style={styles.title}>Sign In</Text>
          <Text style={styles.subtitle}>Sign in to continue your semester & study progress.</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="you@university.lk"
            autoCapitalize="none"
            keyboardType="email-address"
            value={loginEmail}
            onChangeText={setLoginEmail}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            placeholder="Your password"
            secureTextEntry
            value={loginPassword}
            onChangeText={setLoginPassword}
          />

          <TouchableOpacity
            style={[styles.primaryBtn, { marginTop: 14 }]}
            onPress={handleSignInSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.primaryBtnText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={{ marginTop: 14 }}
            onPress={() => {
              if (onSwitchToLogin) {
                onSwitchToLogin();
              } else {
                animateTransition(() => setStage('app_idea'));
              }
            }}
          >
            <Text style={styles.linkText}>← Back to App Idea / Sign Up</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // SIGN-UP STEPS (full-screen, guided)
  // ---------------------------------------------------------------------------
  const SIGNUP_STEPS = 5;
  const stepAnimStyle = { opacity: cardFade, transform: [{ translateY: cardSlide }] };

  // 4A. SIGN-UP: UNIVERSITY & FACULTY
  if (stage === 'signup_uni_faculty') {
    return (
      <SignupStepLayout
        step={1}
        totalSteps={SIGNUP_STEPS}
        icon="school"
        title="Where do you study?"
        guide="Please select the university you are studying at, then choose your faculty."
        onBack={() => animateTransition(() => setStage('app_idea'))}
        primaryLabel="Continue"
        onPrimary={() => animateTransition(() => setStage('signup_dept_year_sem'))}
        primaryDisabled={!university || !faculty}
        disabledHint="Select your university and faculty to continue."
        contentStyle={stepAnimStyle}
      >
        <FieldBlock
          icon="business-outline"
          label="University"
          hint="Please select the university you are studying at. Tip: search with initials like RUSL or USJ."
        >
          <SearchableSelect
            title="Select University"
            value={university}
            options={UNIVERSITIES}
            onSelect={selectUniversity}
            placeholder="Choose your university"
            searchPlaceholder="Search, e.g. Rajarata or RUSL"
          />
        </FieldBlock>

        <FieldBlock
          icon="library-outline"
          label="Faculty"
          hint="Now choose the faculty you belong to at this university."
        >
          <SearchableSelect
            title="Select Faculty"
            value={faculty}
            options={faculties}
            onSelect={(f) => selectFaculty(f)}
            placeholder="Choose your faculty"
            searchPlaceholder="Search, e.g. Management or FMS"
          />
        </FieldBlock>
      </SignupStepLayout>
    );
  }

  // 4B. SIGN-UP: DEPARTMENT, DEGREE, YEAR & SEMESTER
  if (stage === 'signup_dept_year_sem') {
    return (
      <SignupStepLayout
        step={2}
        totalSteps={SIGNUP_STEPS}
        icon="ribbon"
        title="Your degree programme"
        guide="Tell us your department and degree, and which year and semester you are in right now."
        onBack={() => animateTransition(() => setStage('signup_uni_faculty'))}
        primaryLabel="View my modules"
        onPrimary={goToModulesStep}
        primaryDisabled={!department}
        disabledHint="Select your department to continue."
        summary={[university, faculty]}
        contentStyle={stepAnimStyle}
      >
        <FieldBlock
          icon="git-branch-outline"
          label="Department"
          hint="Please select your department. You can search with initials like IS or HRM."
        >
          <SearchableSelect
            title="Select Department"
            value={department}
            options={departments}
            onSelect={(d) => selectDepartment(d)}
            placeholder="Choose your department"
            searchPlaceholder="Search, e.g. Information Systems or IS"
          />
        </FieldBlock>

        <FieldBlock
          icon="ribbon-outline"
          label="Degree Programme"
          hint="Choose the degree programme you are enrolled in."
        >
          {degrees.length > 0 ? (
            <SearchableSelect
              title="Select Degree Programme"
              value={degree}
              options={degrees}
              onSelect={selectDegree}
              placeholder="Choose your degree programme"
              searchPlaceholder="Search your degree"
            />
          ) : (
            <View style={styles.noticeBox}>
              <Ionicons name="information-circle" size={18} color={Brand.amber} />
              <Text style={styles.noticeText}>
                Degree programmes for this department are still being verified. You can
                continue — AI will suggest your modules.
              </Text>
            </View>
          )}
          {!programmeInfo.hasCatalogModules && programmeInfo.verification === 'incomplete' ? (
            <Text style={styles.smallNote}>
              Some details for this faculty are still being verified with the university.
            </Text>
          ) : null}
        </FieldBlock>

        <FieldBlock
          icon="calendar-outline"
          label="Academic Year"
          hint="Which year of your degree are you in right now?"
        >
          <View style={styles.segmentRow}>
            {years.map((y) => (
              <TouchableOpacity
                key={y}
                style={[styles.segment, year === y && styles.segmentActive]}
                onPress={() => selectYear(y)}
              >
                <Text style={[styles.segmentText, year === y && styles.segmentTextActive]}>
                  Year {y}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </FieldBlock>

        <FieldBlock
          icon="time-outline"
          label="Semester"
          hint="Which semester are you currently studying?"
        >
          <View style={styles.segmentRow}>
            {semesters.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.segment, semester === s && styles.segmentActive]}
                onPress={() => setSemester(s)}
              >
                <Text style={[styles.segmentText, semester === s && styles.segmentTextActive]}>
                  Semester {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </FieldBlock>
      </SignupStepLayout>
    );
  }

  // 4C. SIGN-UP: MODULES & ELECTIVES
  if (stage === 'signup_modules_electives') {
    return (
      <SignupStepLayout
        step={3}
        totalSteps={SIGNUP_STEPS}
        icon="book"
        title="Your modules"
        guide={
          electiveModules.length > 0
            ? `These are your Year ${year} · Semester ${semester} modules. Core modules are added for you — please tap the electives you are taking.`
            : `These are your Year ${year} · Semester ${semester} modules. Check them and continue — you can edit modules later.`
        }
        onBack={() => animateTransition(() => setStage('signup_dept_year_sem'))}
        primaryLabel="Continue"
        onPrimary={() => animateTransition(() => setStage('signup_dates'))}
        summary={[degree || department, `Year ${year} · Semester ${semester}`]}
        contentStyle={stepAnimStyle}
      >
        {usingAiModules && (
          <View style={styles.aiBox}>
            <View style={styles.aiBoxHeader}>
              <Ionicons name="sparkles" size={16} color={Brand.primaryDark} />
              <Text style={styles.aiBoxTitle}>AI-suggested modules</Text>
            </View>
            <Text style={styles.aiBoxText}>
              {aiLoading
                ? 'Claude is finding the typical modules for your degree…'
                : aiError
                  ? aiError
                  : aiTemplates && aiTemplates.length > 0
                    ? 'Your degree is not in our catalog yet, so Claude suggested these. Review them; you can edit modules later in Profile.'
                    : 'Your degree is not in our catalog yet. Let Claude suggest your modules.'}
            </Text>
            {aiLoading ? (
              <ActivityIndicator color={Brand.primary} style={{ marginTop: 10 }} />
            ) : (
              <TouchableOpacity style={styles.aiBtn} onPress={loadAiModules}>
                <Text style={styles.aiBtnText}>
                  {aiTemplates && aiTemplates.length > 0 ? '↻ Suggest again' : '✨ Suggest modules with AI'}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {coreModules.length > 0 && (
          <FieldBlock icon="checkmark-done-outline" label={`Core modules (${coreModules.length})`}>
            {coreModules.map((m) => (
              <View key={m.code} style={styles.modCard}>
                <View style={styles.modIcon}>
                  <Ionicons name="book-outline" size={18} color={Brand.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modCode}>{m.code}</Text>
                  <Text style={styles.modName}>{m.name}</Text>
                </View>
                <Text style={styles.creditBadge}>{m.credits} Cr</Text>
              </View>
            ))}
          </FieldBlock>
        )}

        {electiveModules.length > 0 && (
          <FieldBlock
            icon="options-outline"
            label="Elective modules"
            hint="Please tap each elective you are taking this semester."
          >
            {electiveModules.map((el) => {
              const active = selectedElectiveCodes.includes(el.code);
              return (
                <TouchableOpacity
                  key={el.code}
                  style={[styles.modCard, active && styles.modCardActive]}
                  onPress={() => toggleElective(el.code)}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name={active ? 'checkbox' : 'square-outline'}
                    size={22}
                    color={active ? Brand.primary : '#A3A1BF'}
                  />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.modCode}>{el.code}</Text>
                    <Text style={styles.modName}>{el.name}</Text>
                  </View>
                  <Text style={styles.creditBadge}>{el.credits} Cr</Text>
                </TouchableOpacity>
              );
            })}
          </FieldBlock>
        )}
      </SignupStepLayout>
    );
  }

  // 4D. SIGN-UP: SEMESTER END & EXAM DATES
  if (stage === 'signup_dates') {
    return (
      <SignupStepLayout
        step={4}
        totalSteps={SIGNUP_STEPS}
        icon="calendar"
        title="Important dates"
        guide="When does your semester end? Add exam dates if you know them — you can change these later in Settings."
        onBack={goToModulesStep}
        primaryLabel="Continue"
        onPrimary={() => animateTransition(() => setStage('signup_credentials'))}
        contentStyle={stepAnimStyle}
      >
        <FieldBlock
          icon="flag-outline"
          label="Semester end date"
          hint="Please pick the last day of your current semester."
        >
          <DateField
            style={styles.input}
            placeholder="2027-05-30"
            value={semesterEndDate}
            onChange={setSemesterEndDate}
            title="Semester end date"
          />
        </FieldBlock>

        <FieldBlock
          icon="notifications-outline"
          label="Exam alert"
          hint="How many days before an exam should we switch you into Exam Mode?"
        >
          <View style={styles.segmentRow}>
            {[7, 14, 21].map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.segment, examTriggerDays === d && styles.segmentActive]}
                onPress={() => setExamTriggerDays(d)}
              >
                <Text
                  style={[styles.segmentText, examTriggerDays === d && styles.segmentTextActive]}
                >
                  {d} days
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </FieldBlock>

        {activeTemplates.length > 0 && (
          <FieldBlock
            icon="alarm-outline"
            label="Module exam dates (optional)"
            hint="Add an exam date for each module if you already know it."
          >
            {activeTemplates.map((m) => (
              <View key={m.code} style={styles.examRow}>
                <Text style={styles.examRowTitle} numberOfLines={2}>
                  <Text style={styles.modCode}>{m.code}</Text> · {m.name}
                </Text>
                <DateField
                  style={styles.input}
                  placeholder="YYYY-MM-DD"
                  title={`${m.code} exam date`}
                  value={moduleExamDates[m.code] || ''}
                  onChange={(val) =>
                    setModuleExamDates((prev) => ({ ...prev, [m.code]: val }))
                  }
                />
              </View>
            ))}
          </FieldBlock>
        )}
      </SignupStepLayout>
    );
  }

  // 4E. FINAL STEP: EMAIL & PASSWORD -> "ALL SET TO STUDY"
  return (
    <SignupStepLayout
      step={5}
      totalSteps={SIGNUP_STEPS}
      icon="person-add"
      title="Create your account"
      guide={`Last step! Please enter your email and a password to save your ${activeTemplates.length} module${activeTemplates.length === 1 ? '' : 's'} and open your dashboard.`}
      onBack={() => animateTransition(() => setStage('signup_dates'))}
      primaryLabel="All set — start studying"
      onPrimary={handleFinishSignUp}
      primaryLoading={submitting}
      contentStyle={stepAnimStyle}
    >
      <FieldBlock
        icon="mail-outline"
        label="Email address"
        hint="Use an email you can access, so you never lose your progress."
      >
        <View style={styles.iconInput}>
          <Ionicons name="mail-outline" size={18} color={Brand.muted} />
          <TextInput
            style={styles.iconInputText}
            placeholder="student@university.ac.lk"
            placeholderTextColor="#A3A1BF"
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
            value={regEmail}
            onChangeText={setRegEmail}
          />
        </View>
      </FieldBlock>

      <FieldBlock
        icon="lock-closed-outline"
        label="Password"
        hint="Choose a password with at least 6 characters."
      >
        <View style={styles.iconInput}>
          <Ionicons name="lock-closed-outline" size={18} color={Brand.muted} />
          <TextInput
            style={styles.iconInputText}
            placeholder="At least 6 characters"
            placeholderTextColor="#A3A1BF"
            secureTextEntry={!showRegPassword}
            textContentType="newPassword"
            value={regPassword}
            onChangeText={setRegPassword}
          />
          <TouchableOpacity onPress={() => setShowRegPassword((v) => !v)} hitSlop={8}>
            <Ionicons
              name={showRegPassword ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={Brand.muted}
            />
          </TouchableOpacity>
        </View>
        <View style={[styles.iconInput, { marginTop: 10 }]}>
          <Ionicons name="shield-checkmark-outline" size={18} color={Brand.muted} />
          <TextInput
            style={styles.iconInputText}
            placeholder="Re-enter password"
            placeholderTextColor="#A3A1BF"
            secureTextEntry={!showRegPassword}
            value={regConfirmPassword}
            onChangeText={setRegConfirmPassword}
          />
          {regConfirmPassword ? (
            <Ionicons
              name={regConfirmPassword === regPassword ? 'checkmark-circle' : 'close-circle'}
              size={20}
              color={regConfirmPassword === regPassword ? Brand.emerald : '#DC2626'}
            />
          ) : null}
        </View>
      </FieldBlock>
    </SignupStepLayout>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#3730A3',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  splashCard: {
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingVertical: 38,
    paddingHorizontal: 30,
    borderRadius: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  splashEmoji: { fontSize: 50, marginBottom: 10 },
  splashTitle: { fontSize: 28, fontWeight: '800', color: '#FFFFFF' },
  splashSub: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 6, textAlign: 'center' },
  splashHint: { color: '#FBCFE8', marginTop: 26, fontSize: 13, fontWeight: '600' },
  screenBg: { flex: 1, backgroundColor: '#F6F4FE' },
  screen: { flexGrow: 1, padding: 18, justifyContent: 'center', backgroundColor: '#F6F4FE' },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepLabel: { fontSize: 12, fontWeight: '700', color: '#7C3AED', marginBottom: 8 },
  skipText: { fontSize: 13, fontWeight: '700', color: '#7C3AED' },
  card: {
    backgroundColor: '#FFF',
    borderRadius: 26,
    padding: 22,
    borderWidth: 1,
    borderColor: '#ECE7FB',
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 6,
  },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: '#F3EEFF',
    color: '#6D28D9',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 10,
  },
  welcomeBanner: { fontSize: 13, fontWeight: '800', color: '#059669', marginBottom: 4 },
  guideStepNum: { fontSize: 11, fontWeight: '800', color: '#6B6A8A', marginBottom: 4 },
  title: { fontSize: 23, fontWeight: '900', color: '#1E1B4B', letterSpacing: -0.3 },
  subtitle: { fontSize: 13, color: '#6B6A8A', marginTop: 4, marginBottom: 12 },
  bodyText: { fontSize: 14, color: '#3F3D68', lineHeight: 21, marginTop: 8, marginBottom: 14 },
  dots: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#D6D1EC' },
  dotActive: { width: 22, backgroundColor: '#7C3AED' },
  label: { fontSize: 12, fontWeight: '700', color: '#3F3D68', marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#D6D1EC',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    backgroundColor: '#FAF9FF',
  },
  selectItem: {
    borderWidth: 1,
    borderColor: '#E9E4F7',
    borderRadius: 14,
    padding: 13,
    marginBottom: 8,
    backgroundColor: '#FAF9FF',
  },
  selectItemActive: { borderColor: '#7C3AED', backgroundColor: '#F3EEFF' },
  selectText: { fontSize: 13, color: '#2E2A5E' },
  selectTextActive: { color: '#6D28D9', fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F0FB',
    borderWidth: 1,
    borderColor: '#E9E4F7',
  },
  chipActive: { backgroundColor: '#7C3AED', borderColor: '#7C3AED' },
  chipText: { fontSize: 13, color: '#3F3D68', fontWeight: '600' },
  chipTextActive: { color: '#FFF', fontWeight: '700' },
  modCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FAF9FF',
    borderWidth: 1,
    borderColor: '#ECE7FB',
    borderRadius: 16,
    padding: 13,
    marginBottom: 10,
  },
  modCardActive: { borderColor: Brand.primary, backgroundColor: Brand.primarySoft },
  modIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: Brand.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modCode: { fontSize: 11, fontWeight: '800', color: Brand.primary, letterSpacing: 0.3 },
  modName: { fontSize: 14, fontWeight: '700', color: Brand.ink, marginTop: 2 },
  creditBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: Brand.primaryDark,
    backgroundColor: Brand.primaryTint,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    overflow: 'hidden',
  },
  segmentRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  segment: {
    flexGrow: 1,
    minWidth: 72,
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    backgroundColor: '#FAF9FF',
  },
  segmentActive: { backgroundColor: Brand.primary, borderColor: Brand.primary },
  segmentText: { fontSize: 13, fontWeight: '700', color: Brand.inkSoft },
  segmentTextActive: { color: '#FFFFFF' },
  noticeBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 14,
    padding: 12,
  },
  noticeText: { flex: 1, fontSize: 12.5, color: '#92400E', lineHeight: 18 },
  smallNote: { fontSize: 11.5, color: Brand.muted, marginTop: 6 },
  examRow: { marginBottom: 12 },
  examRowTitle: { fontSize: 13, color: Brand.ink, fontWeight: '600', marginBottom: 6 },
  iconInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#D6D1EC',
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: '#FAF9FF',
  },
  iconInputText: { flex: 1, paddingVertical: 13, fontSize: 14, color: Brand.ink },
  aiBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  rowGap: { flexDirection: 'row', gap: 10, marginTop: 16, alignItems: 'center' },
  primaryBtn: {
    backgroundColor: '#7C3AED',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 5,
  },
  primaryBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
  secondaryBtn: {
    backgroundColor: '#EDE4FF',
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 16,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#2E2A5E', fontWeight: '700', fontSize: 14 },
  outlineBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#7C3AED',
    paddingVertical: 12,
    borderRadius: 16,
    alignItems: 'center',
  },
  outlineBtnText: { color: '#7C3AED', fontWeight: '700', fontSize: 13 },
  aiBox: {
    backgroundColor: '#F3EEFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#DDD0FE',
  },
  aiBoxTitle: { fontSize: 13, fontWeight: '800', color: '#6D28D9' },
  aiBoxText: { fontSize: 13, color: '#4B4870', lineHeight: 19 },
  aiBtn: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#7C3AED',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  aiBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  linkText: { textAlign: 'center', color: '#7C3AED', fontWeight: '600', fontSize: 13 },
});