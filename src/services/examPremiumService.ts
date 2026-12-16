import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Application from 'expo-application';
import * as Device from 'expo-device';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  where,
} from 'firebase/firestore';
import { Linking, Platform } from 'react-native';
import { auth, db } from '../firebaseConfig';

/**
 * Exam Mode premium: unlocked with a one-time code that support emails to the
 * student after payment.
 *
 * Codes live in Firestore at unlockCodes/{CODE} (created by the admin, see
 * docs/exam-mode-setup.md). Redeeming a code marks it as used by this account
 * AND this phone in one transaction, so:
 *   - a code works only once (a second redeem is rejected), and
 *   - Exam Mode stays unlocked only on the phone where the code was entered.
 * The Firestore security rules in docs/exam-mode-setup.md enforce this on the
 * server, so a modified app cannot skip it.
 */

/** Where "Need to cover up" sends the purchase request. */
export const SUPPORT_EMAIL = 'support@edusync.gmail';

const CODES_COLLECTION = 'unlockCodes';
const FALLBACK_DEVICE_KEY = '@edusync_device_id_v1';
const STATUS_CACHE_PREFIX = '@edusync_exam_premium_v1:';

export type ExamPremiumStatus =
  | { state: 'unlocked'; code: string; unlockedAt: string | null }
  | { state: 'locked' }
  /** A code was redeemed by this account, but on a different phone. */
  | { state: 'other_device' };

/* -------------------------------------------------------------------------- */
/*                                 Device ID                                  */
/* -------------------------------------------------------------------------- */

let cachedDeviceId: string | null = null;

function randomId(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 24; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

async function fallbackDeviceId(): Promise<string> {
  const stored = await AsyncStorage.getItem(FALLBACK_DEVICE_KEY);
  if (stored) return stored;
  const created = `local-${randomId()}`;
  await AsyncStorage.setItem(FALLBACK_DEVICE_KEY, created);
  return created;
}

/**
 * Stable identifier for this phone + app install.
 * Android: ANDROID_ID (kept across app reinstalls; changes on factory reset).
 * iOS: identifierForVendor (changes only if every app from this developer is removed).
 */
export async function getDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;
  let id: string | null = null;
  try {
    if (Platform.OS === 'android') {
      id = Application.getAndroidId() || null;
      if (id) id = `android-${id}`;
    } else if (Platform.OS === 'ios') {
      let vendorId = await Application.getIosIdForVendorAsync();
      if (!vendorId) {
        // Can be null right after a restart before the first unlock; retry once.
        await new Promise((r) => setTimeout(r, 800));
        vendorId = await Application.getIosIdForVendorAsync();
      }
      if (vendorId) id = `ios-${vendorId}`;
    }
  } catch {
    id = null;
  }
  cachedDeviceId = id ?? (await fallbackDeviceId());
  return cachedDeviceId;
}

/* -------------------------------------------------------------------------- */
/*                              Premium status                                */
/* -------------------------------------------------------------------------- */

/** Latest known status, so the tab bar can show "Locked" until a code is redeemed. */
let lastKnownUnlocked = false;
const listeners = new Set<(unlocked: boolean) => void>();

function publishStatus(status: ExamPremiumStatus) {
  const unlocked = status.state === 'unlocked';
  if (unlocked === lastKnownUnlocked) return;
  lastKnownUnlocked = unlocked;
  listeners.forEach((l) => l(unlocked));
}

export function isExamModeUnlockedCached(): boolean {
  return lastKnownUnlocked;
}

export function subscribeExamModeUnlocked(listener: (unlocked: boolean) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Codes are shown as ABCD-EFGH-JKLM; stored without dashes or spaces. */
export function normalizeUnlockCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function cacheKey(uid: string) {
  return `${STATUS_CACHE_PREFIX}${uid}`;
}

/**
 * Checks Firestore for a code this account redeemed on this phone.
 * Falls back to the last known result when offline.
 */
export async function getExamPremiumStatus(uid: string): Promise<ExamPremiumStatus> {
  const deviceId = await getDeviceId();
  try {
    const snap = await getDocs(
      query(collection(db, CODES_COLLECTION), where('redeemedBy', '==', uid), limit(10))
    );
    let status: ExamPremiumStatus = { state: 'locked' };
    for (const d of snap.docs) {
      const data = d.data() as any;
      if (data.status !== 'redeemed') continue;
      if (data.deviceId === deviceId) {
        const at = data.redeemedAt?.toDate?.();
        status = {
          state: 'unlocked',
          code: d.id,
          unlockedAt: at instanceof Date ? at.toISOString() : null,
        };
        break;
      }
      status = { state: 'other_device' };
    }
    await AsyncStorage.setItem(cacheKey(uid), JSON.stringify({ deviceId, status }));
    publishStatus(status);
    return status;
  } catch (err) {
    const cached = await AsyncStorage.getItem(cacheKey(uid)).catch(() => null);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (parsed?.deviceId === deviceId && parsed?.status?.state) {
          publishStatus(parsed.status);
          return parsed.status as ExamPremiumStatus;
        }
      } catch {
        // ignore a corrupt cache entry
      }
    }
    throw err;
  }
}

/**
 * Redeems a one-time unlock code for the signed-in account on this phone.
 * Throws an Error with a student-friendly message when the code can't be used.
 */
export async function redeemUnlockCode(rawCode: string): Promise<ExamPremiumStatus> {
  const user = auth.currentUser;
  if (!user || user.isAnonymous) {
    throw new Error('Please sign in with your email account before entering a code.');
  }
  const code = normalizeUnlockCode(rawCode);
  if (code.length < 8) {
    throw new Error('Please enter the full code from your email.');
  }

  const deviceId = await getDeviceId();
  const codeRef = doc(db, CODES_COLLECTION, code);
  const userEmail = (user.email || '').trim().toLowerCase();

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(codeRef);
      if (!snap.exists()) {
        throw new Error('This code is not valid. Please check it and try again.');
      }
      const data = snap.data() as any;
      if (data.status !== 'unused') {
        throw new Error(
          data.redeemedBy === user.uid
            ? 'You have already used this code. Each code works on one phone only.'
            : 'This code has already been used. Each code can be used only once.'
        );
      }
      const issuedTo = typeof data.email === 'string' ? data.email.trim().toLowerCase() : '';
      if (issuedTo && issuedTo !== userEmail) {
        throw new Error(
          `This code was issued for a different account. Sign in with the email you used to request it.`
        );
      }
      tx.update(codeRef, {
        status: 'redeemed',
        redeemedBy: user.uid,
        deviceId,
        redeemedAt: serverTimestamp(),
      });
    });
  } catch (err: any) {
    if (err?.code === 'permission-denied') {
      throw new Error('This code could not be used. It may already be redeemed or belong to another account.');
    }
    if (err?.code === 'unavailable') {
      throw new Error('You are offline. Connect to the internet and try again.');
    }
    throw err;
  }

  return getExamPremiumStatus(user.uid);
}

/* -------------------------------------------------------------------------- */
/*                      "Need to cover up" support email                      */
/* -------------------------------------------------------------------------- */

async function buildSupportEmail(): Promise<{ subject: string; body: string }> {
  const user = auth.currentUser;
  const deviceId = await getDeviceId();
  let profile: any = {};
  if (user) {
    profile = (await getDoc(doc(db, 'users', user.uid)).catch(() => null))?.data() ?? {};
  }

  const line = (label: string, value: unknown) =>
    `${label}: ${value === undefined || value === null || value === '' ? '-' : String(value)}`;

  const body = [
    'Hi EduSync AI team,',
    '',
    'I would like to buy the Exam Mode premium plan. Please send me the payment details and my unlock code.',
    '',
    '--- My details ---',
    line('Name', profile.name || user?.displayName),
    line('Account email', user?.email),
    line('Account ID', user?.uid),
    line('University', profile.university),
    line('Faculty', profile.faculty),
    line('Department', profile.department),
    line('Degree', profile.degree),
    line('Year / Semester', profile.year ? `Year ${profile.year} · Semester ${profile.semester ?? '-'}` : ''),
    '',
    '--- Device (the code will work on this phone only) ---',
    line('Device', [Device.manufacturer, Device.modelName].filter(Boolean).join(' ')),
    line('OS', `${Platform.OS} ${Device.osVersion ?? ''}`.trim()),
    line('Device ID', deviceId),
    line('App version', Application.nativeApplicationVersion),
    line('Requested on', new Date().toISOString().slice(0, 10)),
    '',
    'Thank you!',
  ].join('\n');

  return { subject: 'EduSync AI – Exam Mode Premium request', body };
}

/** Opens Gmail (or the default mail app) with the purchase request ready to send. */
export async function openSupportEmail(): Promise<void> {
  const { subject, body } = await buildSupportEmail();
  const to = encodeURIComponent(SUPPORT_EMAIL);
  const su = encodeURIComponent(subject);
  const bo = encodeURIComponent(body);

  if (Platform.OS === 'web') {
    await Linking.openURL(
      `https://mail.google.com/mail/?view=cm&fs=1&to=${to}&su=${su}&body=${bo}`
    );
    return;
  }

  if (Platform.OS === 'ios') {
    const gmailUrl = `googlegmail://co?to=${to}&subject=${su}&body=${bo}`;
    const hasGmail = await Linking.canOpenURL(gmailUrl).catch(() => false);
    if (hasGmail) {
      await Linking.openURL(gmailUrl);
      return;
    }
  }

  // Android opens Gmail (the default mail app on most phones) for mailto links.
  await Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=${su}&body=${bo}`);
}
