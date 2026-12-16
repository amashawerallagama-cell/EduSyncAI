import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import AppLoadingScreen from '../components/AppLoadingScreen';
import { attachStudyProgressUser } from '../services/studyProgressSync';
import NotificationPermissionPrompt from '../components/NotificationPermissionPrompt';
import { auth } from '../firebaseConfig';
import {
  disableStudyNotifications,
  scheduleDailyStudyNotifications,
  shouldAskNotificationConsent,
} from '../services/notificationService';

export default function RootLayout() {
  const [user, setUser] = useState<User | null>(null);
  const [initializing, setInitializing] = useState(true);
  const [stackReady, setStackReady] = useState(false);
  const [askNotifications, setAskNotifications] = useState(false);
  const [showLoader, setShowLoader] = useState(true);
  const hideLoader = useCallback(() => setShowLoader(false), []);
  const didInitRef = useRef(false);
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      // Load this account's saved flashcard / quiz / summary progress.
      attachStudyProgressUser(currentUser?.uid ?? null);
      if (!didInitRef.current) {
        didInitRef.current = true;
        setInitializing(false);
      }
    });
    return unsubscribe;
  }, []);

  // පළමු වතාවට: notifications යැවීමට අවසර ඉල්ලන popup එක පෙන්වීම.
  // User accept කළොත් පමණක් daily reminders schedule කරයි (OS prompt එක නැවත නොපෙන්වයි).
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (initializing || !stackReady || !uid) return;
    let cancelled = false;
    (async () => {
      try {
        if (await shouldAskNotificationConsent()) {
          if (!cancelled) setAskNotifications(true);
          return;
        }
        await scheduleDailyStudyNotifications({ uid, promptIfNeeded: false });
      } catch (err) {
        console.warn('Notification schedule skipped:', err);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [initializing, stackReady, uid]);

  const handleAllowNotifications = async () => {
    try {
      const granted = await scheduleDailyStudyNotifications({
        uid: uid ?? undefined,
        promptIfNeeded: true,
      });
      setAskNotifications(false);
      if (!granted) {
        await disableStudyNotifications();
        Alert.alert(
          'Notifications Off',
          'Notification permission was not granted, so EduSyncAI will not send reminders. You can enable them later from your Profile.',
        );
      }
    } catch (err) {
      setAskNotifications(false);
      console.warn('Notification permission request failed:', err);
    }
  };

  const handleDeclineNotifications = () => {
    setAskNotifications(false);
    disableStudyNotifications().catch((err) => {
      console.warn('Could not save notification preference:', err);
    });
  };

  // Notification tap කළ විට අදාළ screen එකට navigate කිරීම
  useEffect(() => {
    if (!stackReady) return;

    const subscription = Notifications.addNotificationResponseReceivedListener(
      (response) => {
        const data = response.notification.request.content.data as
          { targetTab?: string; moduleId?: string } | undefined;
        const targetTab = data?.targetTab;
        const moduleId = data?.moduleId;

        if (targetTab === 'practice' || targetTab === 'quizzes') {
          router.push(
            moduleId
              ? ({
                  pathname: '/quizzes/[moduleId]',
                  params: { moduleId },
                } as any)
              : ('/quizzes' as any),
          );
        } else if (targetTab === 'materials') {
          router.push('/(tabs)/materials');
        } else if (targetTab === 'summary') {
          router.push(
            moduleId
              ? ({
                  pathname: '/summary/[moduleId]',
                  params: { moduleId },
                } as any)
              : ('/summary' as any),
          );
        } else if (targetTab === 'flashcards') {
          router.push(
            moduleId
              ? ({
                  pathname: '/flashcards/[moduleId]',
                  params: { moduleId },
                } as any)
              : ('/(tabs)' as any),
          );
        }
      },
    );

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
      currentSegment === 'flashcards' ||
      currentSegment === 'mock-exam';

    if (user && currentSegment === 'auth') {
      router.replace('/(tabs)');
    } else if (!user && isProtectedAppRoute) {
      router.replace('/auth');
    }
  }, [user, initializing, stackReady, segments, router]);

  // The launch screen keeps the same position in the tree for the whole start-up,
  // so its animation plays through without restarting when auth finishes loading.
  return (
    <>
      {initializing ? null : (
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
      )}
      <NotificationPermissionPrompt
        visible={askNotifications && !!user && !showLoader}
        onAllow={handleAllowNotifications}
        onDecline={handleDeclineNotifications}
      />
      {/* Launch screen stays on top until auth is checked and the first screen is ready */}
      {showLoader ? (
        <AppLoadingScreen
          ready={!initializing && stackReady}
          onFinish={hideLoader}
        />
      ) : null}
    </>
  );
}
