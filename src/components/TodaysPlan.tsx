import { Ionicons } from '@expo/vector-icons';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { auth } from '../firebaseConfig';
import {
  addTask,
  getUserTasks,
  Task,
  toggleTaskCompletion,
} from '../services/firestoreService';
import { syncStudyStreak } from '../services/streakService';

export default function TodaysPlan() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newSubtitle, setNewSubtitle] = useState<string>('');
  const [adding, setAdding] = useState<boolean>(false);

  const [uid, setUid] = useState<string | null>(auth.currentUser?.uid ?? null);

  const loadTasks = async (userId: string) => {
    try {
      setLoading(true);
      const fetchedTasks = await getUserTasks(userId);
      setTasks(fetchedTasks);
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      setUid(user?.uid ?? null);
      setTasks([]);
      setNewTitle('');
      setNewSubtitle('');
      setShowAddForm(false);
      if (user?.uid) {
        loadTasks(user.uid);
      } else {
        setLoading(false);
      }
    });
  }, []);

  const handleAddTask = async () => {
    if (!uid) {
      Alert.alert('Sign In Required', 'Please sign in to save study tasks.');
      return;
    }
    if (!newTitle.trim()) {
      Alert.alert('Task Title Needed', 'Enter what you plan to study today.');
      return;
    }

    try {
      setAdding(true);
      await addTask({
        userId: uid,
        title: newTitle,
        subtitle: newSubtitle,
        completed: false,
      });

      setNewTitle('');
      setNewSubtitle('');
      setShowAddForm(false);
      await loadTasks(uid);
    } catch (error: any) {
      console.error('Error adding task:', error);
      Alert.alert('Error', error.message || 'Could not add task.');
    } finally {
      setAdding(false);
    }
  };

  const handleToggleTask = async (id?: string, currentStatus?: boolean) => {
    if (!id) return;
    const nextCompleted = !(currentStatus ?? false);

    try {
      setTasks((prev) =>
        prev.map((t) => (t.id === id ? { ...t, completed: nextCompleted } : t))
      );

      await toggleTaskCompletion(id, currentStatus ?? false, uid || undefined);

      if (nextCompleted) {
        await syncStudyStreak();
      }
    } catch (error) {
      console.error('Error toggling task status:', error);
      if (uid) {
        loadTasks(uid);
      }
    }
  };

  const completedCount = tasks.filter((t) => t.completed).length;

  if (loading) {
    return (
      <View style={[styles.card, styles.center]}>
        <ActivityIndicator size="small" color="#7C3AED" />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.cardTitle}>Today’s Plan</Text>
          <Text style={styles.cardBadge}>
            {completedCount} of {tasks.length} completed
          </Text>
        </View>

        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setShowAddForm((prev) => !prev)}
          activeOpacity={0.8}
        >
          <Ionicons
            name={showAddForm ? 'close' : 'add'}
            size={18}
            color="#FFFFFF"
          />
          <Text style={styles.addBtnText}>{showAddForm ? 'Cancel' : 'Add'}</Text>
        </TouchableOpacity>
      </View>

      {showAddForm && (
        <View style={styles.formBox}>
          <TextInput
            style={styles.input}
            placeholder="Task title (e.g., Revise Chapter 3 flashcards)"
            placeholderTextColor="#A3A1BF"
            value={newTitle}
            onChangeText={setNewTitle}
          />
          <TextInput
            style={styles.input}
            placeholder="Note / subject (optional, e.g., Info Systems)"
            placeholderTextColor="#A3A1BF"
            value={newSubtitle}
            onChangeText={setNewSubtitle}
          />
          <TouchableOpacity
            style={styles.saveTaskBtn}
            onPress={handleAddTask}
            disabled={adding}
            activeOpacity={0.85}
          >
            {adding ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.saveTaskText}>Save to Today’s Plan</Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      {tasks.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>
            No tasks planned for today. Tap &quot;+ Add&quot; to create one!
          </Text>
        </View>
      ) : (
        tasks.map((item, index) => (
          <TouchableOpacity
            key={item.id || index.toString()}
            style={[
              styles.taskRow,
              index < tasks.length - 1 && styles.borderBottom,
            ]}
            onPress={() => handleToggleTask(item.id, item.completed)}
            activeOpacity={0.75}
          >
            <View style={styles.taskLeft}>
              <Ionicons
                name={item.completed ? 'checkmark-circle' : 'ellipse-outline'}
                size={26}
                color={item.completed ? '#00B894' : '#B2BEC3'}
              />
              <View style={styles.taskTextContainer}>
                <Text
                  style={[
                    styles.taskTitle,
                    item.completed && styles.completedText,
                  ]}
                >
                  {item.title}
                </Text>
                {!!item.subtitle && (
                  <Text style={styles.taskSubtitle}>{item.subtitle}</Text>
                )}
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#B2BEC3" />
          </TouchableOpacity>
        ))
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
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2D3436',
  },
  cardBadge: {
    fontSize: 12,
    color: '#7C3AED',
    fontWeight: '600',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  formBox: {
    backgroundColor: '#FAF9FF',
    borderRadius: 14,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    gap: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6D1EC',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: '#1E1B4B',
  },
  saveTaskBtn: {
    backgroundColor: '#00B894',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 2,
  },
  saveTaskText: {
    color: '#FFFFFF',
    fontSize: 13,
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
    color: '#2D3436',
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#B2BEC3',
  },
  taskSubtitle: {
    fontSize: 13,
    color: '#636E72',
    marginTop: 2,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F2F6',
  },
  emptyContainer: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#A3A1BF',
    textAlign: 'center',
  },
});