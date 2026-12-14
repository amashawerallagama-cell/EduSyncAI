import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { auth } from '../firebaseConfig';
import { scheduleDailyStudyNotifications } from '../services/notificationService';

export default function RootLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [stackReady, setStackReady] = useState(false);
  const didInitRef = useRef(false);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!didInitRef.current) {
        didInitRef.current = true;
        setInitializing(false);
      }
    });
    return unsubscribe;
  }, []);

  // User login වූ විට personalized daily reminders schedule කිරීම
  useEffect(() => {
    if (!initializing && user) {
      scheduleDailyStudyNotifications({ uid: user.uid }).catch((err) => {
        console.warn('Notification schedule skipped:', err);
      });
    }
  }, [initializing, user]);

  // Notification tap කළ විට අදාළ screen එකට navigate කිරීම
  useEffect(() => {
    if (!stackReady) return;

    const subscription =
      Notifications.addNotificationResponseReceivedListener((response) => {
        const data = response.notification.request.content.data as
          | { targetTab?: string; moduleId?: string }
          | undefined;
        const targetTab = data?.targetTab;
        const moduleId = data?.moduleId;

        if (targetTab === 'practice' || targetTab === 'quizzes') {
          router.push(
            moduleId
              ? ({ pathname: '/quizzes/[moduleId]', params: { moduleId } } as any)
              : ('/quizzes' as any)
          );
        } else if (targetTab === 'materials') {
          router.push('/(tabs)/materials');
        } else if (targetTab === 'summary') {
          router.push(
            moduleId
              ? ({ pathname: '/summary/[moduleId]', params: { moduleId } } as any)
              : ('/summary' as any)
          );
        } else if (targetTab === 'flashcards') {
          router.push(
            moduleId
              ? ({
                  pathname: '/flashcards/[moduleId]',
                  params: { moduleId },
                } as any)
              : ('/(tabs)' as any)
          );
        }
      });

    return () => subscription.remove();
  }, [router, stackReady]);

  // Auth state අනුව route redirection
  useEffect(() => {
    if (initializing || !stackReady) return;

    const currentSegment = segments[0];
    const isProtectedAppRoute =
      currentSegment === '(tabs)' ||
      currentSegment === 'profile' ||
      currentSegment === 'settings' ||
      currentSegment === 'module' ||
      currentSegment === 'summary' ||
      currentSegment === 'quizzes' ||
      currentSegment === 'flashcards';

    if (user && currentSegment === 'auth') {
      router.replace('/(tabs)');
    } else if (!user && isProtectedAppRoute) {
      router.replace('/auth');
    }
  }, [user, initializing, stackReady, segments, router]);

  if (initializing) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{ headerShown: false }}
      screenListeners={{
        focus: () => {
          if (!stackReady) {
            setStackReady(true);
          }
        },
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="summary" />
      <Stack.Screen name="quizzes" />
      <Stack.Screen name="flashcards" />
    </Stack>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});