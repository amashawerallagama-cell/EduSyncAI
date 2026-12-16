import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth, db } from '../firebaseConfig';

export interface ActivityItem {
  id: string;
  type: 'upload' | 'quiz' | 'summary' | 'flashcards';
  title: string;
  subtitle: string;
  timeLabel: string;
  route?: '/(tabs)/materials' | '/summary' | '/quizzes' | '/flashcards';
}

const DEFAULT_ACTIVITIES: ActivityItem[] = [
  {
    id: 'default-1',
    type: 'upload',
    title: 'Uploaded lecture notes',
    subtitle: 'Database Management Systems',
    timeLabel: '2 hours ago',
    route: '/(tabs)/materials',
  },
  {
    id: 'default-2',
    type: 'quiz',
    title: 'Completed practice quiz',
    subtitle: 'Database Management Systems',
    timeLabel: '5 hours ago',
    route: '/quizzes',
  },
];

function formatRelativeTime(value: unknown): string {
  if (!value) return 'Recently';

  let date: Date | null = null;
  if (typeof (value as any)?.toDate === 'function') {
    date = (value as any).toDate();
  } else if (typeof value === 'string' || typeof value === 'number') {
    const parsed = new Date(value);
    if (!Number.isNaN(parsed.getTime())) {
      date = parsed;
    }
  }

  if (!date) return 'Recently';

  const diffMs = Math.max(0, Date.now() - date.getTime());
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

function mapActivityType(rawType: unknown): ActivityItem['type'] {
  const t = String(rawType || '').toLowerCase();
  if (t.includes('quiz')) return 'quiz';
  if (t.includes('flash')) return 'flashcards';
  if (t.includes('sum')) return 'summary';
  return 'upload';
}

export default function RecentActivity() {
  const router = useRouter();
  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const [activities, setActivities] =
    useState<ActivityItem[]>(DEFAULT_ACTIVITIES);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setUid(user?.uid ?? null);
    });
    return unsub;
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadActivities() {
      if (!uid) {
        if (!cancelled) {
          setActivities(DEFAULT_ACTIVITIES);
        }
        return;
      }

      try {
        setLoading(true);
        const collected: ActivityItem[] = [];

        // 1. Try explicit `users/{uid}/activities` collection if present
        try {
          const actSnap = await getDocs(
            query(
              collection(db, 'users', uid, 'activities'),
              orderBy('createdAt', 'desc'),
              limit(6)
            )
          );
          actSnap.docs.forEach((docSnap) => {
            const data = docSnap.data() as any;
            const actType = mapActivityType(data.type);
            collected.push({
              id: docSnap.id,
              type: actType,
              title: String(data.title || 'Study activity'),
              subtitle: String(data.moduleName || data.subtitle || 'Module'),
              timeLabel: formatRelativeTime(data.createdAt || data.updatedAt),
              route:
                actType === 'quiz'
                  ? '/quizzes'
                  : actType === 'flashcards'
                    ? '/flashcards'
                    : actType === 'summary'
                      ? '/summary'
                      : '/(tabs)/materials',
            });
          });
        } catch {
          // Fallback to deriving recent items from modules/lessons below
        }

        // 2. If no explicit activities doc exists yet, derive from modules & lessons
        if (collected.length === 0) {
          const modSnap = await getDocs(collection(db, 'users', uid, 'modules'));
          for (const modDoc of modSnap.docs) {
            const modData = modDoc.data() as any;
            const modLabel = String(modData.name || modData.code || 'Module');

            const lessonSnap = await getDocs(
              collection(db, 'users', uid, 'modules', modDoc.id, 'lessons')
            );
            lessonSnap.docs.forEach((lDoc) => {
              const lData = lDoc.data() as any;
              const mats = Array.isArray(lData.materials) ? lData.materials : [];
              if (mats.length > 0) {
                const latestMat = mats[mats.length - 1];
                collected.push({
                  id: `mat-${modDoc.id}-${lDoc.id}-${latestMat.id || mats.length}`,
                  type: 'upload',
                  title: `Uploaded ${latestMat.name || 'material'}`,
                  subtitle: `${modLabel} • ${lData.title || 'Lesson'}`,
                  timeLabel: formatRelativeTime(
                    latestMat.uploadedAt || lData.updatedAt
                  ),
                  route: '/(tabs)/materials',
                });
              }

              if (lData.generated?.updatedAt) {
                collected.push({
                  id: `gen-${modDoc.id}-${lDoc.id}`,
                  type: 'summary',
                  title: 'Generated AI study pack',
                  subtitle: `${modLabel} • ${lData.title || 'Lesson'}`,
                  timeLabel: formatRelativeTime(lData.generated.updatedAt),
                  route: '/summary',
                });
              }
            });
          }
        }

        if (!cancelled) {
          setActivities(
            collected.length > 0 ? collected : DEFAULT_ACTIVITIES
          );
        }
      } catch {
        if (!cancelled) {
          setActivities(DEFAULT_ACTIVITIES);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadActivities();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const visibleItems = expanded ? activities : activities.slice(0, 2);

  const renderIcon = (type: ActivityItem['type']) => {
    if (type === 'quiz') {
      return (
        <View style={[styles.activityIconBg, { backgroundColor: '#7C3AED' }]}>
          <FontAwesome5 name="question-circle" size={18} color="#FFF" />
        </View>
      );
    }
    if (type === 'flashcards') {
      return (
        <View style={[styles.activityIconBg, { backgroundColor: '#4F46E5' }]}>
          <Ionicons name="layers" size={19} color="#FFF" />
        </View>
      );
    }
    if (type === 'summary') {
      return (
        <View style={[styles.activityIconBg, { backgroundColor: '#16A34A' }]}>
          <Ionicons name="sparkles" size={19} color="#FFF" />
        </View>
      );
    }
    return (
      <View style={[styles.activityIconBg, { backgroundColor: '#A29BFE' }]}>
        <Ionicons name="document-text" size={20} color="#FFF" />
      </View>
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>Recent Activity</Text>
        {activities.length > 2 && (
          <TouchableOpacity
            onPress={() => setExpanded((prev) => !prev)}
            activeOpacity={0.75}
          >
            <Text style={styles.seeAllText}>
              {expanded ? 'Show Less' : 'See All'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator
          color="#7C3AED"
          size="small"
          style={{ paddingVertical: 14 }}
        />
      ) : (
        visibleItems.map((item, index) => {
          const isLast = index === visibleItems.length - 1;
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.activityRow, !isLast && styles.borderBottom]}
              activeOpacity={0.75}
              disabled={!item.route}
              onPress={() => {
                if (item.route) {
                  router.push(item.route);
                }
              }}
            >
              {renderIcon(item.type)}
              <View style={styles.activityTextContainer}>
                <Text style={styles.activityTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.activitySubtitle} numberOfLines={1}>
                  {item.subtitle}
                </Text>
              </View>
              <Text style={styles.timeText}>{item.timeLabel}</Text>
            </TouchableOpacity>
          );
        })
      )}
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
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3436',
  },
  seeAllText: {
    fontSize: 14,
    color: '#7C3AED',
    fontWeight: '600',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  activityIconBg: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityTextContainer: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  activityTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D3436',
  },
  activitySubtitle: {
    fontSize: 12,
    color: '#636E72',
    marginTop: 2,
  },
  timeText: {
    fontSize: 12,
    color: '#B2BEC3',
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F2F6',
  },
});