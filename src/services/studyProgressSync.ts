import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, getDocs, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { LessonProgressRecord, studyContentStore } from './studyContentStore';

/**
 * Auto-saves flashcard / quiz / summary progress per lesson, so a student who
 * studies a few pages a day always continues where they stopped.
 *
 * - Saved on the phone at once (AsyncStorage), so it survives closing the app.
 * - Synced to Firestore at users/{uid}/studyProgress/{moduleId__lessonId},
 *   so it is kept after reinstalling or signing in on another phone.
 * When loading, the newer copy of each lesson's progress wins.
 */

const CACHE_PREFIX = '@edusync_study_progress_v1:';
const WRITE_DELAY_MS = 800;

let currentUid: string | null = null;
let loadToken = 0;
const pendingWrites = new Map<string, ReturnType<typeof setTimeout>>();
let cacheTimer: ReturnType<typeof setTimeout> | undefined;

function docId(moduleId: string, lessonId: string) {
  return `${moduleId}__${lessonId}`.replace(/\//g, '_');
}

function cacheKey(uid: string) {
  return `${CACHE_PREFIX}${uid}`;
}

/** Firestore cannot store `undefined`; JSON round-trip drops those fields. */
function toPlain<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function scheduleCacheWrite(uid: string) {
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => {
    if (uid !== currentUid) return;
    AsyncStorage.setItem(
      cacheKey(uid),
      JSON.stringify(studyContentStore.getAllProgressRecords())
    ).catch((err) => console.warn('Could not cache study progress:', err));
  }, 300);
}

function scheduleRemoteWrite(uid: string, record: LessonProgressRecord) {
  const id = docId(record.moduleId, record.lessonId);
  clearTimeout(pendingWrites.get(id));
  pendingWrites.set(
    id,
    setTimeout(() => {
      pendingWrites.delete(id);
      if (uid !== currentUid) return;
      // Write the latest state of this lesson, not the one captured earlier.
      const latest = studyContentStore.getProgressRecord(record.moduleId, record.lessonId);
      setDoc(doc(db, 'users', uid, 'studyProgress', id), {
        ...toPlain(latest),
        updatedAt: serverTimestamp(),
      }).catch((err) => console.warn('Could not sync study progress:', err));
    }, WRITE_DELAY_MS)
  );
}

studyContentStore.setPersistence({
  save(record) {
    const uid = currentUid;
    if (!uid) return;
    scheduleCacheWrite(uid);
    scheduleRemoteWrite(uid, record);
  },
});

/** Call whenever the signed-in user changes (null on sign-out). */
export async function attachStudyProgressUser(uid: string | null): Promise<void> {
  if (uid === currentUid) return;
  currentUid = uid;
  const token = ++loadToken;
  pendingWrites.forEach((t) => clearTimeout(t));
  pendingWrites.clear();
  studyContentStore.clearProgress();
  if (!uid) return;

  // 1. Phone copy: instant, works offline.
  try {
    const cached = await AsyncStorage.getItem(cacheKey(uid));
    if (token !== loadToken) return;
    if (cached) studyContentStore.loadProgressRecords(JSON.parse(cached));
  } catch (err) {
    console.warn('Could not read cached study progress:', err);
  }

  // 2. Cloud copy: newer progress from another session / phone.
  try {
    const snap = await getDocs(collection(db, 'users', uid, 'studyProgress'));
    if (token !== loadToken) return;
    studyContentStore.loadProgressRecords(
      snap.docs.map((d) => d.data() as LessonProgressRecord)
    );
    scheduleCacheWrite(uid);
  } catch (err) {
    console.warn('Could not load study progress from the cloud:', err);
  }
}
