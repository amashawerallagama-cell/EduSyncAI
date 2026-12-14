import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth } from '../firebaseConfig';

export const STREAK_STORAGE_KEY = '@edusync_study_streak_v1';

export interface StreakData {
  count: number;
  lastActiveDate: string | null;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

export async function syncStudyStreak(uid: string = auth.currentUser?.uid || 'guest'): Promise<StreakData> {
  const storageKey = `${STREAK_STORAGE_KEY}:${uid}`;
  const today = getLocalDateKey();
  const yesterday = getYesterdayKey();

  try {
    const raw = await AsyncStorage.getItem(storageKey);
    const current: StreakData = raw
      ? JSON.parse(raw)
      : { count: 0, lastActiveDate: null };

    if (current.lastActiveDate === today) {
      return current;
    }

    const nextCount =
      current.lastActiveDate === yesterday
        ? Math.max(1, (current.count || 0) + 1)
        : 1;

    const updated: StreakData = {
      count: nextCount,
      lastActiveDate: today,
    };

    await AsyncStorage.setItem(storageKey, JSON.stringify(updated));
    return updated;
  } catch {
    return { count: 1, lastActiveDate: today };
  }
}