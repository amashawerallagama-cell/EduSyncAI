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
import { auth, db } from '../firebaseConfig';
import {
  CurriculumModuleTemplate,
  UNIVERSITIES,
  getDepartmentsByFaculty,
  getFacultiesByUniversity,
  getMatchingModules,
  getSemestersForSelection,
  getYearsForSelection,
} from '../constants/curriculumCatalog';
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

  const years = useMemo(
    () => getYearsForSelection(university, faculty, department),
    [university, faculty, department]
  );
  const [year, setYear] = useState<number>(1);

  const semesters = useMemo(
    () => getSemestersForSelection(university, faculty, department, year),
    [university, faculty, department, year]
  );
  const [semester, setSemester] = useState<number>(1);

  // Modules & Electives
  const matchedTemplates: CurriculumModuleTemplate[] = useMemo(
    () => getMatchingModules(university, faculty, department, year, semester),
    [university, faculty, department, year, semester]
  );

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
    const yrs = getYearsForSelection(university, faculty, department);
    const nextYr = yrs.includes(year) ? year : yrs[0] || 1;
    setYear(nextYr);
  }, [university, faculty, department]);

  useEffect(() => {
    const sems = getSemestersForSelection(university, faculty, department, year);
    const nextSem = sems.includes(semester) ? semester : sems[0] || 1;
    setSemester(nextSem);
  }, [university, faculty, department, year]);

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
      <ScrollView contentContainerStyle={styles.screen}>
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
      <ScrollView contentContainerStyle={styles.screen}>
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
      <ScrollView contentContainerStyle={styles.screen}>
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

  // 4A. SIGN-UP: SELECT UNIVERSITY -> SELECT FACULTY
  if (stage === 'signup_uni_faculty') {
    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Text style={styles.stepLabel}>Sign Up • Step 1: University & Faculty</Text>
        <View style={styles.card}>
          <Text style={styles.title}>Select Your University</Text>
          {UNIVERSITIES.map((u) => (
            <TouchableOpacity
              key={u}
              style={[styles.selectItem, university === u && styles.selectItemActive]}
              onPress={() => setUniversity(u)}
            >
              <Text style={[styles.selectText, university === u && styles.selectTextActive]}>
                {university === u ? '✓ ' : ''}
                {u}
              </Text>
            </TouchableOpacity>
          ))}

          <Text style={[styles.title, { marginTop: 16, fontSize: 17 }]}>Select Faculty</Text>
          {faculties.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.selectItem, faculty === f && styles.selectItemActive]}
              onPress={() => setFaculty(f)}
            >
              <Text style={[styles.selectText, faculty === f && styles.selectTextActive]}>
                {faculty === f ? '✓ ' : ''}
                {f}
              </Text>
            </TouchableOpacity>
          ))}

          <View style={styles.rowGap}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => animateTransition(() => setStage('app_idea'))}
            >
              <Text style={styles.secondaryBtnText}>← Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, { flex: 1 }]}
              onPress={() => animateTransition(() => setStage('signup_dept_year_sem'))}
            >
              <Text style={styles.primaryBtnText}>Next: Department →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  // 4B. SIGN-UP: SELECT DEPARTMENT -> SELECT YEAR & SEMESTER
  if (stage === 'signup_dept_year_sem') {
    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Text style={styles.stepLabel}>Sign Up • Step 2: Department, Year & Semester</Text>
        <View style={styles.card}>
          <Text style={styles.title}>Select Department</Text>
          {departments.map((d) => (
            <TouchableOpacity
              key={d}
              style={[styles.selectItem, department === d && styles.selectItemActive]}
              onPress={() => setDepartment(d)}
            >
              <Text style={[styles.selectText, department === d && styles.selectTextActive]}>
                {department === d ? '✓ ' : ''}
                {d}
              </Text>
            </TouchableOpacity>
          ))}

          <Text style={styles.label}>Select Year</Text>
          <View style={styles.chipWrap}>
            {years.map((y) => (
              <TouchableOpacity
                key={y}
                style={[styles.chip, year === y && styles.chipActive]}
                onPress={() => setYear(y)}
              >
                <Text style={[styles.chipText, year === y && styles.chipTextActive]}>
                  Year {y}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>Select Semester</Text>
          <View style={styles.chipWrap}>
            {semesters.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.chip, semester === s && styles.chipActive]}
                onPress={() => setSemester(s)}
              >
                <Text style={[styles.chipText, semester === s && styles.chipTextActive]}>
                  Semester {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.rowGap}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => animateTransition(() => setStage('signup_uni_faculty'))}
            >
              <Text style={styles.secondaryBtnText}>← Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, { flex: 1 }]}
              onPress={() => animateTransition(() => setStage('signup_modules_electives'))}
            >
              <Text style={styles.primaryBtnText}>View Modules →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  // 4C. SIGN-UP: ANIMATED MODULES LIST + ELECTIVE SELECTION
  if (stage === 'signup_modules_electives') {
    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Text style={styles.stepLabel}>
          Year {year} • Semester {semester} Modules
        </Text>

        <Animated.View
          style={[
            styles.card,
            { opacity: cardFade, transform: [{ translateY: cardSlide }] },
          ]}
        >
          <Text style={styles.title}>Semester Course Modules</Text>
          <Text style={styles.subtitle}>
            {electiveModules.length > 0
              ? 'Core modules are included. Tap electives to include them.'
              : 'Modules for your selected semester:'}
          </Text>

          {coreModules.map((m) => (
            <View key={m.code} style={styles.modCard}>
              <Text style={styles.modCode}>
                {m.code} • {m.credits} Credits (Core)
              </Text>
              <Text style={styles.modName}>{m.name}</Text>
            </View>
          ))}

          {electiveModules.length > 0 && (
            <>
              <Text style={styles.label}>Elective Modules (Tap to Select)</Text>
              {electiveModules.map((el) => {
                const active = selectedElectiveCodes.includes(el.code);
                return (
                  <TouchableOpacity
                    key={el.code}
                    style={[styles.selectItem, active && styles.selectItemActive]}
                    onPress={() => toggleElective(el.code)}
                  >
                    <Text style={[styles.selectText, active && styles.selectTextActive]}>
                      {active ? '☑ ' : '☐ '}
                      {el.code} - {el.name} ({el.credits} Cr)
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </>
          )}

          <View style={styles.rowGap}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => animateTransition(() => setStage('signup_dept_year_sem'))}
            >
              <Text style={styles.secondaryBtnText}>← Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, { flex: 1 }]}
              onPress={() => animateTransition(() => setStage('signup_dates'))}
            >
              <Text style={styles.primaryBtnText}>Exam & Semester Dates →</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </ScrollView>
    );
  }

  // 4D. SIGN-UP: EXAM DATES & SEMESTER END DATE
  if (stage === 'signup_dates') {
    return (
      <ScrollView contentContainerStyle={styles.screen}>
        <Text style={styles.stepLabel}>Step 4: Exam & Semester Dates</Text>
        <View style={styles.card}>
          <Text style={styles.title}>Exam & Semester Dates</Text>
          <Text style={styles.subtitle}>
            Set your semester end date and module exam dates (YYYY-MM-DD).
          </Text>

          <Text style={styles.label}>Semester End Date (YYYY-MM-DD)</Text>
          <TextInput
            style={styles.input}
            placeholder="2027-05-30"
            value={semesterEndDate}
            onChangeText={setSemesterEndDate}
          />

          <Text style={styles.label}>Exam Alert Lead Days</Text>
          <View style={styles.chipWrap}>
            {[7, 14, 21].map((d) => (
              <TouchableOpacity
                key={d}
                style={[styles.chip, examTriggerDays === d && styles.chipActive]}
                onPress={() => setExamTriggerDays(d)}
              >
                <Text style={[styles.chipText, examTriggerDays === d && styles.chipTextActive]}>
                  {d} Days
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {activeTemplates.map((m) => (
            <View key={m.code} style={{ marginTop: 10 }}>
              <Text style={styles.label}>
                {m.code} — {m.name} (Exam Date)
              </Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD (optional)"
                value={moduleExamDates[m.code] || ''}
                onChangeText={(val) =>
                  setModuleExamDates((prev) => ({ ...prev, [m.code]: val }))
                }
              />
            </View>
          ))}

          <View style={styles.rowGap}>
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => animateTransition(() => setStage('signup_modules_electives'))}
            >
              <Text style={styles.secondaryBtnText}>← Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.primaryBtn, { flex: 1 }]}
              onPress={() => animateTransition(() => setStage('signup_credentials'))}
            >
              <Text style={styles.primaryBtnText}>Set Email & Password →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    );
  }

  // 4E. FINAL STEP: EMAIL & PASSWORD -> "ALL SET TO STUDY"
  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text style={styles.stepLabel}>Final Step: Create Account</Text>
      <View style={styles.card}>
        <Text style={styles.title}>Set Email & Password</Text>
        <Text style={styles.subtitle}>
          Create your account to save {activeTemplates.length} modules and open your dashboard.
        </Text>

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          placeholder="student@rusl.ac.lk"
          autoCapitalize="none"
          keyboardType="email-address"
          value={regEmail}
          onChangeText={setRegEmail}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          placeholder="At least 6 characters"
          secureTextEntry
          value={regPassword}
          onChangeText={setRegPassword}
        />

        <Text style={styles.label}>Confirm Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Re-enter password"
          secureTextEntry
          value={regConfirmPassword}
          onChangeText={setRegConfirmPassword}
        />

        <View style={styles.rowGap}>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => animateTransition(() => setStage('signup_dates'))}
          >
            <Text style={styles.secondaryBtnText}>← Back</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.primaryBtn, { flex: 1 }]}
            onPress={handleFinishSignUp}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#FFF" />
            ) : (
              <Text style={styles.primaryBtnText}>All Set to Study</Text>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  splashCard: {
    backgroundColor: '#1E293B',
    paddingVertical: 34,
    paddingHorizontal: 28,
    borderRadius: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#334155',
  },
  splashEmoji: { fontSize: 50, marginBottom: 10 },
  splashTitle: { fontSize: 28, fontWeight: '800', color: '#FFFFFF' },
  splashSub: { fontSize: 13, color: '#94A3B8', marginTop: 6, textAlign: 'center' },
  splashHint: { color: '#60A5FA', marginTop: 26, fontSize: 13, fontWeight: '600' },
  screen: { flexGrow: 1, padding: 16, justifyContent: 'center', backgroundColor: '#F1F5F9' },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  stepLabel: { fontSize: 12, fontWeight: '700', color: '#2563EB', marginBottom: 8 },
  skipText: { fontSize: 13, fontWeight: '700', color: '#2563EB' },
  card: { backgroundColor: '#FFF', borderRadius: 16, padding: 18, elevation: 2 },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: '#EFF6FF',
    color: '#1D4ED8',
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
    marginBottom: 10,
  },
  welcomeBanner: { fontSize: 13, fontWeight: '800', color: '#059669', marginBottom: 4 },
  guideStepNum: { fontSize: 11, fontWeight: '800', color: '#64748B', marginBottom: 4 },
  title: { fontSize: 21, fontWeight: '800', color: '#0F172A' },
  subtitle: { fontSize: 13, color: '#64748B', marginTop: 4, marginBottom: 12 },
  bodyText: { fontSize: 14, color: '#334155', lineHeight: 21, marginTop: 8, marginBottom: 14 },
  dots: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#CBD5E1' },
  dotActive: { width: 22, backgroundColor: '#2563EB' },
  label: { fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 10, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    backgroundColor: '#F8FAFC',
  },
  selectItem: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  selectItemActive: { borderColor: '#2563EB', backgroundColor: '#EFF6FF' },
  selectText: { fontSize: 13, color: '#1E293B' },
  selectTextActive: { color: '#1D4ED8', fontWeight: '700' },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 6 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  chipText: { fontSize: 13, color: '#334155', fontWeight: '600' },
  chipTextActive: { color: '#FFF', fontWeight: '700' },
  modCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  modCode: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  modName: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginTop: 2 },
  rowGap: { flexDirection: 'row', gap: 10, marginTop: 16, alignItems: 'center' },
  primaryBtn: {
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignItems: 'center',
  },
  primaryBtnText: { color: '#FFF', fontWeight: '700', fontSize: 14 },
  secondaryBtn: {
    backgroundColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#1E293B', fontWeight: '700', fontSize: 14 },
  outlineBtn: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#2563EB',
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
  },
  outlineBtnText: { color: '#2563EB', fontWeight: '700', fontSize: 13 },
  linkText: { textAlign: 'center', color: '#2563EB', fontWeight: '600', fontSize: 13 },
});