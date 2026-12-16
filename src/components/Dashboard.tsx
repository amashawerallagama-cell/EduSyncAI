import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth } from '../firebaseConfig';
import { getUserTasks, Task, toggleTaskCompletion } from '../services/firestoreService';

interface TodaysPlanProps {
  examModeActive?: boolean;
  onPressTask?: (task: Task) => void;
}

export function TodaysPlan({ examModeActive = false, onPressTask }: TodaysPlanProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeUid, setActiveUid] = useState<string | null>(auth.currentUser?.uid ?? null);
  const router = useRouter();

  const loadTasks = async (userId: string) => {
    try {
      setLoading(true);
      const fetchedTasks = await getUserTasks(userId);
      setTasks(fetchedTasks);
    } catch (error) {
      console.error('Failed to load tasks:', error);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      const nextUid = user?.uid ?? null;
      // Clear previous account's tasks immediately when user switches or signs out
      setTasks([]);
      setActiveUid(nextUid);

      if (nextUid) {
        loadTasks(nextUid);
      } else {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const orderedTasks = useMemo(() => {
    if (!examModeActive) return tasks;
    // In Exam Mode, surface incomplete items first so high-priority revision is clear
    return [...tasks].sort((a, b) => Number(Boolean(a.completed)) - Number(Boolean(b.completed)));
  }, [tasks, examModeActive]);

  const handleToggle = async (item: Task) => {
    if (!item.id || !activeUid) return;
    const prevCompleted = Boolean(item.completed);
    try {
      setTasks((prev) =>
        prev.map((task) =>
          task.id === item.id ? { ...task, completed: !prevCompleted } : task
        )
      );
      await toggleTaskCompletion(item.id, prevCompleted);
      onPressTask?.(item);
    } catch (error) {
      console.error('Failed to update task status:', error);
      loadTasks(activeUid);
    }
  };

  const completedCount = orderedTasks.filter((t) => t.completed).length;
  const progressPercent =
    orderedTasks.length > 0 ? Math.round((completedCount / orderedTasks.length) * 100) : 0;

  if (loading) {
    return (
      <View style={[styles.card, styles.center]}>
        <ActivityIndicator size="small" color="#7C3AED" />
      </View>
    );
  }

  return (
    <View style={[styles.card, examModeActive && styles.examCardBorder]}>
      {/* Header */}
      <View style={styles.cardHeader}>
        <View style={styles.titleRow}>
          <Text style={styles.cardTitle}>Today’s Plan</Text>
          {examModeActive && (
            <View style={styles.examTag}>
              <Text style={styles.examTagText}>EXAM FOCUS</Text>
            </View>
          )}
        </View>
        <Text style={styles.cardBadge}>
          {completedCount}/{orderedTasks.length} ({progressPercent}%)
        </Text>
      </View>

      {/* Task List */}
      {!activeUid ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>Sign in to view your personal study plan.</Text>
        </View>
      ) : orderedTasks.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>No tasks found. Add your first study task!</Text>
        </View>
      ) : (
        orderedTasks.map((item, index) => (
          <TouchableOpacity
            key={item.id || index.toString()}
            style={[
              styles.taskRow,
              index < orderedTasks.length - 1 && styles.borderBottom,
            ]}
            onPress={() => handleToggle(item)}
            activeOpacity={0.75}
          >
            <View style={styles.taskLeft}>
              <Ionicons
                name={item.completed ? 'checkmark-circle' : 'ellipse-outline'}
                size={25}
                color={item.completed ? '#10B981' : examModeActive ? '#DC2626' : '#A3A1BF'}
              />
              <View style={styles.taskTextContainer}>
                <Text
                  style={[
                    styles.taskTitle,
                    item.completed && styles.completedText,
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
                {!!item.subtitle && (
                  <Text style={styles.taskSubtitle} numberOfLines={1}>
                    {item.subtitle}
                  </Text>
                )}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#D6D1EC" />
          </TouchableOpacity>
        ))
      )}

      {/* Navigation Button to Study Materials */}
      <TouchableOpacity
        style={styles.materialsBtn}
        onPress={() => router.push('/materials')}
        activeOpacity={0.8}
      >
        <Ionicons
          name="folder-open-outline"
          size={20}
          color="#7C3AED"
          style={{ marginRight: 8 }}
        />
        <Text style={styles.materialsBtnText}>View Study Materials</Text>
        <Ionicons
          name="arrow-forward"
          size={16}
          color="#7C3AED"
          style={{ marginLeft: 'auto' }}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  examCardBorder: {
    borderColor: '#FECACA',
    backgroundColor: '#FFFDFD',
  },
  center: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 30,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexShrink: 1,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  examTag: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  examTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#DC2626',
  },
  cardBadge: {
    fontSize: 13,
    color: '#7C3AED',
    fontWeight: '700',
  },
  taskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  taskLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 8,
  },
  taskTextContainer: {
    marginLeft: 12,
    flex: 1,
  },
  taskTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#A3A1BF',
  },
  taskSubtitle: {
    fontSize: 13,
    color: '#6B6A8A',
    marginTop: 2,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F0FB',
  },
  emptyContainer: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B6A8A',
    textAlign: 'center',
  },
  materialsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3EEFF',
    borderWidth: 1,
    borderColor: '#EDE4FF',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginTop: 14,
  },
  materialsBtnText: {
    color: '#7C3AED',
    fontSize: 14,
    fontWeight: '700',
  },
});