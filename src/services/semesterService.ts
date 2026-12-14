import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import {
  CurriculumModuleTemplate,
  getMatchingModules,
} from '../constants/curriculumCatalog';
import { db } from '../firebaseConfig';

export interface SyllabusTopic {
  id: string;
  title: string;
  completed: boolean;
}

export interface StudentModule {
  id: string;
  code: string;
  name: string;
  credits?: number;
  examDate?: string | null; // ISO date string e.g. "2026-12-20"
  topics: SyllabusTopic[];
  quizAverage?: number; // 0 - 100 optional
  progress: number; // 0 - 100
  isCustom?: boolean;
}

export interface SemesterProfileInput {
  university: string;
  faculty: string;
  department: string;
  degree?: string;
  year: number;
  semester: number;
  semesterStartDate?: string | null; // ISO string
  semesterEndDate?: string | null; // ISO string
  examTriggerDays?: number; // default 14
  manualExamMode?: boolean;
}

export interface ExamModeStatus {
  isExamMode: boolean;
  reason: 'manual' | 'upcoming_exam' | 'none';
  nearestExamModule: StudentModule | null;
  daysUntilNearestExam: number | null;
}

export interface SemesterProgressSummary {
  daysRemaining: number | null;
  totalSemesterDays: number | null;
  elapsedPercent: number;
  overallModuleProgress: number;
  totalModules: number;
}

export interface SavedSemesterProfile extends SemesterProfileInput {
  degree?: string;
  plan?: 'free' | 'pro_semester';
}

export interface AIModuleCandidate {
  code: string;
  name: string;
  credits?: number;
  topics?: string[];
}

export const FREE_MODULE_LIMIT = 3;

export async function getSemesterProfile(
  uid: string
): Promise<SavedSemesterProfile | null> {
  const snap = await getDoc(doc(db, 'users', uid));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    university: data.university ?? '',
    faculty: data.faculty ?? '',
    department: data.department ?? '',
    degree: data.degree ?? '',
    year: Number(data.year) || 1,
    semester: Number(data.semester) || 1,
    semesterStartDate: data.semesterStartDate ?? null,
    semesterEndDate: data.semesterEndDate ?? null,
    examTriggerDays: Number(data.examTriggerDays) || 14,
    manualExamMode: Boolean(data.manualExamMode),
    plan: data.plan === 'pro_semester' ? 'pro_semester' : 'free',
  };
}

export async function updateSemesterProfile(
  uid: string,
  profile: SemesterProfileInput
): Promise<void> {
  await setDoc(
    doc(db, 'users', uid),
    {
      university: profile.university.trim(),
      faculty: profile.faculty.trim(),
      department: profile.department.trim(),
      degree: profile.degree?.trim() ?? '',
      year: profile.year,
      semester: profile.semester,
      semesterStartDate: profile.semesterStartDate ?? null,
      semesterEndDate: profile.semesterEndDate ?? null,
      examTriggerDays: profile.examTriggerDays ?? 14,
      manualExamMode: profile.manualExamMode ?? false,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
}

function parseDateSafe(
  dateInput?: string | Timestamp | Date | null
): Date | null {
  if (!dateInput) return null;
  if (dateInput instanceof Date)
    return isNaN(dateInput.getTime()) ? null : dateInput;
  if (
    typeof dateInput === 'object' &&
    'toDate' in dateInput &&
    typeof dateInput.toDate === 'function'
  ) {
    const d = dateInput.toDate();
    return isNaN(d.getTime()) ? null : d;
  }
  const parsed = new Date(String(dateInput));
  return isNaN(parsed.getTime()) ? null : parsed;
}

export function calculateDaysDifference(
  targetDateStr?: string | null
): number | null {
  const target = parseDateSafe(targetDateStr);
  if (!target) return null;

  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );

  const diffMs = startOfTarget.getTime() - startOfToday.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function calculateModuleProgress(
  topics: SyllabusTopic[],
  quizAverage?: number
): number {
  if (!topics || topics.length === 0) {
    return typeof quizAverage === 'number' ? Math.round(quizAverage) : 0;
  }

  const completedCount = topics.filter((t) => t.completed).length;
  const topicPercent = (completedCount / topics.length) * 100;

  if (typeof quizAverage === 'number' && !isNaN(quizAverage)) {
    return Math.round(topicPercent * 0.7 + quizAverage * 0.3);
  }

  return Math.round(topicPercent);
}

export function getSemesterProgressSummary(
  modules: StudentModule[],
  semesterStartDate?: string | null,
  semesterEndDate?: string | null
): SemesterProgressSummary {
  const daysRemaining = calculateDaysDifference(semesterEndDate);
  const start = parseDateSafe(semesterStartDate);
  const end = parseDateSafe(semesterEndDate);

  let totalSemesterDays: number | null = null;
  let elapsedPercent = 0;

  if (start && end && end.getTime() > start.getTime()) {
    totalSemesterDays = Math.ceil(
      (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)
    );
    const now = new Date();
    const elapsedMs = Math.min(
      Math.max(now.getTime() - start.getTime(), 0),
      end.getTime() - start.getTime()
    );
    elapsedPercent = Math.round(
      (elapsedMs / (end.getTime() - start.getTime())) * 100
    );
  }

  const totalModules = modules.length;
  const overallModuleProgress =
    totalModules > 0
      ? Math.round(
          modules.reduce((sum, m) => sum + (m.progress || 0), 0) / totalModules
        )
      : 0;

  return {
    daysRemaining,
    totalSemesterDays,
    elapsedPercent,
    overallModuleProgress,
    totalModules,
  };
}

export function evaluateExamMode(
  modules: StudentModule[],
  examTriggerDays = 14,
  manualExamMode = false
): ExamModeStatus {
  let nearestModule: StudentModule | null = null;
  let minDays: number | null = null;

  for (const mod of modules) {
    const days = calculateDaysDifference(mod.examDate);
    if (days !== null && days >= 0) {
      if (minDays === null || days < minDays) {
        minDays = days;
        nearestModule = mod;
      }
    }
  }

  if (manualExamMode) {
    return {
      isExamMode: true,
      reason: 'manual',
      nearestExamModule: nearestModule,
      daysUntilNearestExam: minDays,
    };
  }

  if (minDays !== null && minDays <= examTriggerDays) {
    return {
      isExamMode: true,
      reason: 'upcoming_exam',
      nearestExamModule: nearestModule,
      daysUntilNearestExam: minDays,
    };
  }

  return {
    isExamMode: false,
    reason: 'none',
    nearestExamModule: nearestModule,
    daysUntilNearestExam: minDays,
  };
}

export async function fetchModulesFromAI(
  profile: SemesterProfileInput
): Promise<AIModuleCandidate[]> {
  const apiKey = process.env.EXPO_PUBLIC_AI_API_KEY;
  if (!apiKey) {
    throw new Error('Missing EXPO_PUBLIC_AI_API_KEY');
  }

  const program = profile.degree?.trim()
    ? `${profile.degree.trim()} (${profile.department})`
    : profile.department;

  const prompt = `Return ONLY a valid JSON array (no markdown, no explanation) of typical university modules for:
University: ${profile.university}
Faculty: ${profile.faculty}
Degree / Department: ${program}
Year: ${profile.year}
Semester: ${profile.semester}

Each element must have:
{"code":"MOD101","name":"Module Name","credits":3,"topics":["Topic 1","Topic 2","Topic 3"]}`;

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'openai/gpt-oss-120b:free',
      messages: [
        {
          role: 'system',
          content:
            'You are a university curriculum assistant. Respond strictly with a JSON array.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    throw new Error(`AI module fetch failed (${response.status})`);
  }

  const data = await response.json();
  const raw: string = data?.choices?.[0]?.message?.content ?? '[]';
  const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(cleaned);

  if (!Array.isArray(parsed)) return [];

  return parsed
    .filter(
      (item) => item && typeof item.name === 'string' && item.name.trim().length > 0
    )
    .map((item, idx) => ({
      code:
        typeof item.code === 'string' && item.code.trim()
          ? item.code.trim().toUpperCase()
          : `MOD-${profile.year}${profile.semester}0${idx + 1}`,
      name: item.name.trim(),
      credits: typeof item.credits === 'number' ? item.credits : 3,
      topics: Array.isArray(item.topics)
        ? item.topics
            .filter((t: unknown): t is string => typeof t === 'string')
            .map((t: string) => t.trim())
            .filter(Boolean)
        : [],
    }));
}

export async function saveSemesterProfileAndSeedModules(
  uid: string,
  profile: SemesterProfileInput,
  options?: { isPro?: boolean; overwriteExisting?: boolean }
): Promise<{ seededCount: number; modules: StudentModule[] }> {
  const isPro = options?.isPro ?? false;
  const overwriteExisting = options?.overwriteExisting ?? false;

  const userRef = doc(db, 'users', uid);
  await setDoc(
    userRef,
    {
      university: profile.university,
      faculty: profile.faculty,
      department: profile.department,
      degree: profile.degree ?? '',
      year: profile.year,
      semester: profile.semester,
      semesterStartDate: profile.semesterStartDate ?? null,
      semesterEndDate: profile.semesterEndDate ?? null,
      examTriggerDays: profile.examTriggerDays ?? 14,
      manualExamMode: profile.manualExamMode ?? false,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  const existingModules = await getUserModules(uid);
  if (existingModules.length > 0 && !overwriteExisting) {
    return { seededCount: 0, modules: existingModules };
  }

  if (overwriteExisting) {
    await Promise.all(
      existingModules.map((module) =>
        deleteDoc(doc(db, 'users', uid, 'modules', module.id))
      )
    );
  }

  let candidates: AIModuleCandidate[] = [];
  try {
    candidates = await fetchModulesFromAI(profile);
  } catch {
    const matchedTemplates: CurriculumModuleTemplate[] = getMatchingModules(
      profile.university,
      profile.faculty,
      profile.department,
      profile.year,
      profile.semester
    );
    candidates = matchedTemplates.map((tpl) => ({
      code: tpl.code,
      name: tpl.name,
      credits: tpl.credits ?? 3,
      topics: tpl.defaultTopics,
    }));
  }

  const allowedCandidates = isPro
    ? candidates
    : candidates.slice(0, FREE_MODULE_LIMIT);

  const createdModules: StudentModule[] = [];

  for (let i = 0; i < allowedCandidates.length; i++) {
    const item = allowedCandidates[i];
    const moduleId = `ai-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
    const topics: SyllabusTopic[] = (item.topics ?? []).map((title, idx) => ({
      id: `topic-${idx + 1}`,
      title,
      completed: false,
    }));

    const newMod: StudentModule = {
      id: moduleId,
      code: item.code,
      name: item.name,
      credits: item.credits ?? 3,
      examDate: null,
      topics,
      progress: 0,
      isCustom: false,
    };

    await setDoc(doc(db, 'users', uid, 'modules', moduleId), newMod);
    createdModules.push(newMod);
  }

  return { seededCount: createdModules.length, modules: createdModules };
}

export async function getUserModules(uid: string): Promise<StudentModule[]> {
  const colRef = collection(db, 'users', uid, 'modules');
  const snap = await getDocs(colRef);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<StudentModule, 'id'>),
  }));
}

export async function addCustomModule(
  uid: string,
  input: {
    code: string;
    name: string;
    credits?: number;
    examDate?: string | null;
    topicTitles: string[];
  },
  isPro = false
): Promise<{ ok: boolean; reason?: 'LIMIT_REACHED'; module?: StudentModule }> {
  const currentModules = await getUserModules(uid);
  if (!isPro && currentModules.length >= FREE_MODULE_LIMIT) {
    return { ok: false, reason: 'LIMIT_REACHED' };
  }

  const moduleId = `custom-${Date.now()}`;
  const topics: SyllabusTopic[] = input.topicTitles
    .map((t) => t.trim())
    .filter(Boolean)
    .map((title, idx) => ({
      id: `topic-${idx + 1}`,
      title,
      completed: false,
    }));

  const newModule: StudentModule = {
    id: moduleId,
    code: input.code.trim().toUpperCase(),
    name: input.name.trim(),
    credits: input.credits ?? 3,
    examDate: input.examDate ?? null,
    topics,
    progress: 0,
    isCustom: true,
  };

  await setDoc(doc(db, 'users', uid, 'modules', moduleId), newModule);
  return { ok: true, module: newModule };
}

export async function toggleModuleTopic(
  uid: string,
  moduleData: StudentModule,
  topicId: string
): Promise<StudentModule> {
  const updatedTopics = moduleData.topics.map((t) =>
    t.id === topicId ? { ...t, completed: !t.completed } : t
  );
  const progress = calculateModuleProgress(
    updatedTopics,
    moduleData.quizAverage
  );

  const modRef = doc(db, 'users', uid, 'modules', moduleData.id);
  await updateDoc(modRef, {
    topics: updatedTopics,
    progress,
  });

  return {
    ...moduleData,
    topics: updatedTopics,
    progress,
  };
}

export async function updateModuleExamDate(
  uid: string,
  moduleId: string,
  examDate: string | null
): Promise<void> {
  const modRef = doc(db, 'users', uid, 'modules', moduleId);
  await updateDoc(modRef, { examDate });
}

export async function updateCustomModule(
  uid: string,
  moduleId: string,
  input: {
    code?: string;
    name?: string;
    credits?: number;
    examDate?: string | null;
  }
): Promise<void> {
  const modRef = doc(db, 'users', uid, 'modules', moduleId);
  await updateDoc(modRef, {
    ...(input.code ? { code: input.code.trim().toUpperCase() } : {}),
    ...(input.name ? { name: input.name.trim() } : {}),
    ...(typeof input.credits === 'number' ? { credits: input.credits } : {}),
    ...(Object.prototype.hasOwnProperty.call(input, 'examDate')
      ? { examDate: input.examDate ?? null }
      : {}),
  });
}

export async function updateModuleTopics(
  uid: string,
  moduleId: string,
  topicTitles: string[]
): Promise<SyllabusTopic[]> {
  const topics: SyllabusTopic[] = topicTitles
    .map((title) => title.trim())
    .filter(Boolean)
    .map((title, index) => ({
      id: `topic-${index + 1}`,
      title,
      completed: false,
    }));

  await updateDoc(doc(db, 'users', uid, 'modules', moduleId), {
    topics,
    progress: 0,
  });
  return topics;
}

export async function deleteUserModule(
  uid: string,
  moduleId: string
): Promise<void> {
  const modRef = doc(db, 'users', uid, 'modules', moduleId);
  await deleteDoc(modRef);
}

export async function updateExamModeSettings(
  uid: string,
  settings: {
    manualExamMode?: boolean;
    examTriggerDays?: number;
    semesterEndDate?: string | null;
  }
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    ...settings,
    updatedAt: serverTimestamp(),
  });
}

export async function setUserPlanStatus(
  uid: string,
  plan: 'free' | 'pro_semester'
): Promise<void> {
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    plan,
    updatedAt: serverTimestamp(),
  });
}