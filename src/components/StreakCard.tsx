import { Ionicons } from '@expo/vector-icons';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { auth, db } from '../firebaseConfig';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function getCurrentWeekActiveFlags(
  lastStudyDate?: unknown,
  streakCount = 0
): boolean[] {
  const flags = [false, false, false, false, false, false, false];
  if (streakCount <= 0) return flags;

  let refDate = new Date();
  if (typeof (lastStudyDate as any)?.toDate === 'function') {
    refDate = (lastStudyDate as any).toDate();
  } else if (typeof lastStudyDate === 'string' || typeof lastStudyDate === 'number') {
    const parsed = new Date(lastStudyDate);
    if (!Number.isNaN(parsed.getTime())) {
      refDate = parsed;
    }
  }

  // Convert JS Sunday (0) -> index 6, Monday (1) -> index 0
  const jsDay = refDate.getDay();
  const endIdx = jsDay === 0 ? 6 : jsDay - 1;
  const activeCount = Math.min(streakCount, endIdx + 1);

  for (let i = endIdx; i > endIdx - activeCount; i--) {
    if (i >= 0 && i < 7) {
      flags[i] = true;
    }
  }

  return flags;
}

export default function StreakCard() {
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [streakCount, setStreakCount] = useState<number>(0);
  const [activeDays, setActiveDays] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
    false,
    false,
  ]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setUid(user?.uid ?? null);
    });
    return unsub;
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadStreak() {
      if (!uid) {
        if (!cancelled) {
          setStreakCount(0);
          setActiveDays([false, false, false, false, false, false, false]);
        }
        return;
      }

      try {
        setLoading(true);
        const snap = await getDoc(doc(db, 'users', uid));
        if (!cancelled && snap.exists()) {
          const data = snap.data() as any;
          const count = Number(
            data.streakCount ??
              data.currentStreak ??
              data.studyStreak?.count ??
              0
          );
          const safeCount = Number.isFinite(count) && count > 0 ? count : 0;

          let flags: boolean[];
          if (Array.isArray(data.weekActiveDays) && data.weekActiveDays.length === 7) {
            flags = data.weekActiveDays.map(Boolean);
          } else {
            flags = getCurrentWeekActiveFlags(
              data.lastStudyDate ?? data.studyStreak?.lastStudyDate,
              safeCount
            );
          }

          setStreakCount(safeCount);
          setActiveDays(flags);
        }
      } catch {
        // Keep current state safely on transient read error
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadStreak();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const subtitle =
    streakCount >= 7
      ? 'Awesome consistency!'
      : streakCount > 0
        ? 'Keep going!'
        : 'Start studying today to build your streak';

  return (
    <View style={styles.card}>
      <View style={styles.streakHeader}>
        <View style={styles.fireIconBg}>
          <Text style={{ fontSize: 26 }}>🔥</Text>
        </View>
        <View style={{ marginLeft: 12, flex: 1 }}>
          <Text style={styles.streakTitle}>
            {streakCount} {streakCount === 1 ? 'Day Streak' : 'Day Streak'}
          </Text>
          <Text style={styles.streakSubtitle}>{subtitle}</Text>
        </View>
        {loading && <ActivityIndicator size="small" color="#0984E3" />}
      </View>

      <View style={styles.daysRow}>
        {DAYS.map((day, index) => {
          const isActive = Boolean(activeDays[index]);
          return (
            <View key={day} style={styles.dayCol}>
              <View
                style={[
                  styles.dayCircle,
                  isActive
                    ? styles.dayCircleActive
                    : styles.dayCircleInactive,
                ]}
              >
                {isActive && (
                  <Ionicons name="checkmark" size={16} color="#FFF" />
                )}
              </View>
              <Text style={styles.dayText}>{day}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 10,
    elevation: 2,
  },
  streakHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  fireIconBg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFEAA7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2D3436',
  },
  streakSubtitle: {
    fontSize: 13,
    color: '#636E72',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dayCol: {
    alignItems: 'center',
  },
  dayCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  dayCircleActive: {
    backgroundColor: '#0984E3',
  },
  dayCircleInactive: {
    borderWidth: 1.5,
    borderColor: '#DFE6E9',
  },
  dayText: {
    fontSize: 12,
    color: '#636E72',
    fontWeight: '500',
  },
});