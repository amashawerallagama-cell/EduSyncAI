import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '../firebaseConfig';

// ==========================================
// 1. TYPES / INTERFACES
// ==========================================

export interface UserProfile {
  uid: string;
  name: string;
  streak: number;
  lastStudyDate: string; // YYYY-MM-DD format
}

export interface Task {
  id?: string;
  userId: string;
  title: string;
  subtitle: string;
  completed: boolean;
  createdAt?: any;
}

// ==========================================
// 2. USER PROFILE & STREAK FUNCTIONS
// ==========================================

// Fetch or Initialize User Profile
export const getUserProfile = async (userId: string, defaultName = 'Student') => {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return userSnap.data() as UserProfile;
  } else {
    // Create initial profile if it doesn't exist
    const newProfile: UserProfile = {
      uid: userId,
      name: defaultName,
      streak: 1,
      lastStudyDate: new Date().toISOString().split('T')[0],
    };
    await setDoc(userRef, newProfile);
    return newProfile;
  }
};

// Update Study Streak & Last Study Date
export const updateStudyActivity = async (userId: string) => {
  const userRef = doc(db, 'users', userId);
  const today = new Date().toISOString().split('T')[0];
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    const data = userSnap.data() as UserProfile;
    if (data.lastStudyDate !== today) {
      // Check if last study date was yesterday to increment streak
      const lastDate = new Date(data.lastStudyDate);
      const currentDate = new Date(today);
      const diffDays = Math.round(
        (currentDate.getTime() - lastDate.getTime()) / (1000 * 3600 * 24)
      );

      const newStreak = diffDays === 1 ? data.streak + 1 : 1;

      await updateDoc(userRef, {
        streak: newStreak,
        lastStudyDate: today,
      });
    }
  }
};

// ==========================================
// 3. TASK MANAGEMENT FUNCTIONS (FOR TODAYS PLAN)
// ==========================================

// Fetch Tasks for Logged In User
export const getUserTasks = async (userId: string) => {
  try {
    const q = query(collection(db, 'tasks'), where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    const tasks: Task[] = [];
    querySnapshot.forEach((docSnap) => {
      tasks.push({ id: docSnap.id, ...docSnap.data() } as Task);
    });
    return tasks;
  } catch (error) {
    console.error('Error fetching tasks: ', error);
    throw error;
  }
};

// Add a New Task
export const addTask = async (task: Omit<Task, 'id'>) => {
  try {
    const docRef = await addDoc(collection(db, 'tasks'), {
      ...task,
      title: task.title.trim(),
      subtitle: (task.subtitle || '').trim(),
      completed: task.completed ?? false,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    console.error('Error adding task: ', error);
    throw error;
  }
};

// Toggle Task Completion Status & Sync Study Activity
export const toggleTaskCompletion = async (
  taskId: string,
  currentStatus: boolean,
  userId?: string
) => {
  try {
    const nextStatus = !currentStatus;
    const taskRef = doc(db, 'tasks', taskId);
    await updateDoc(taskRef, {
      completed: nextStatus,
    });

    if (nextStatus && userId) {
      await updateStudyActivity(userId);
    }
  } catch (error) {
    console.error('Error updating task status: ', error);
    throw error;
  }
};