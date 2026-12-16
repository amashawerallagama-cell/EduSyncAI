import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {
  AndroidImportance,
  IosAuthorizationStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';
import { auth } from '../firebaseConfig';

const REMINDER_SETTINGS_KEY = '@edusync_reminder_settings_v1';
const NOTIFICATION_CONSENT_KEY = '@edusync_notification_consent_v1';

/** The user's answer to the in-app "allow notifications?" popup (per device). */
export type NotificationConsent = 'granted' | 'denied';

export interface ReminderScheduleSettings {
  morningHour: number;
  morningMinute: number;
  eveningHour: number;
  eveningMinute: number;
}

export const DEFAULT_REMINDER_SETTINGS: ReminderScheduleSettings = {
  morningHour: 8,
  morningMinute: 0,
  eveningHour: 19,
  eveningMinute: 30,
};

// App එක foreground එකේ තියෙද්දිත් notification banner පෙන්වීමට
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

function getStudentFirstName(): string {
  const user = auth.currentUser;
  if (user?.displayName?.trim()) {
    return user.displayName.trim().split(/\s+/)[0];
  }
  if (user?.email) {
    const rawName = user.email.split('@')[0];
    return rawName.charAt(0).toUpperCase() + rawName.slice(1);
  }
  return 'there';
}

const MORNING_MOTIVATIONS = [
  (name: string, topic?: string) =>
    `Good morning, ${name}! ☀️ Small daily steps build big exam wins${
      topic ? ` — ready to tackle ${topic}?` : '.'
    }`,
  (name: string, topic?: string) =>
    `Rise and shine, ${name}! ✨ Your future self will thank you for 15 focused minutes today${
      topic ? ` on ${topic}` : ''
    }.`,
  (name: string, topic?: string) =>
    `Happy morning, ${name}! 🌷 You don't need to be perfect today — just keep the momentum going${
      topic ? ` with ${topic}` : ''
    }!`,
  (name: string, topic?: string) =>
    `Hey ${name}! 🌟 Fresh morning, fresh focus. Open EduSyncAI and turn today's notes into mastery${
      topic ? ` (${topic})` : ''
    }.`,
  (name: string, topic?: string) =>
    `Good morning, ${name}! 🚀 Consistency beats cramming every single time. Let's make today count${
      topic ? ` for ${topic}` : ''
    }!`,
];

const EVENING_QUIZ_PROMPTS = [
  (name: string) =>
    `What did you learn today, ${name}? 🧠 Come and let's do a quick quiz on EduSyncAI!`,
  (name: string) =>
    `Quick check-in, ${name}! 📝 What stuck with you today? Jump into a flashcard or quiz round!`,
  (name: string) =>
    `Hey ${name}! 🎯 Lock in what you learned today before calling it a day — ready for a mini quiz?`,
  (name: string) =>
    `Evening study boost, ${name}! 💡 Test your memory with a quick quiz and see how much you remember!`,
];

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('edusync-daily-reminders', {
      name: 'Daily Study Reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#007AFF',
    });
  }
}

export async function getSavedReminderSettings(
  uid: string = auth.currentUser?.uid || 'guest'
): Promise<ReminderScheduleSettings> {
  try {
    const raw = await AsyncStorage.getItem(`${REMINDER_SETTINGS_KEY}:${uid}`);
    if (!raw) return DEFAULT_REMINDER_SETTINGS;
    const parsed = JSON.parse(raw);
    return {
      morningHour:
        typeof parsed.morningHour === 'number'
          ? parsed.morningHour
          : DEFAULT_REMINDER_SETTINGS.morningHour,
      morningMinute:
        typeof parsed.morningMinute === 'number'
          ? parsed.morningMinute
          : DEFAULT_REMINDER_SETTINGS.morningMinute,
      eveningHour:
        typeof parsed.eveningHour === 'number'
          ? parsed.eveningHour
          : DEFAULT_REMINDER_SETTINGS.eveningHour,
      eveningMinute:
        typeof parsed.eveningMinute === 'number'
          ? parsed.eveningMinute
          : DEFAULT_REMINDER_SETTINGS.eveningMinute,
    };
  } catch {
    return DEFAULT_REMINDER_SETTINGS;
  }
}

export async function saveReminderSettings(
  settings: ReminderScheduleSettings,
  uid: string = auth.currentUser?.uid || 'guest'
): Promise<void> {
  await AsyncStorage.setItem(`${REMINDER_SETTINGS_KEY}:${uid}`, JSON.stringify(settings));
}

export async function getNotificationConsent(): Promise<NotificationConsent | null> {
  try {
    const raw = await AsyncStorage.getItem(NOTIFICATION_CONSENT_KEY);
    return raw === 'granted' || raw === 'denied' ? raw : null;
  } catch {
    return null;
  }
}

export async function setNotificationConsent(consent: NotificationConsent): Promise<void> {
  await AsyncStorage.setItem(NOTIFICATION_CONSENT_KEY, consent);
}

/** Checks the OS permission without showing any prompt. */
export async function hasNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const settings = await Notifications.getPermissionsAsync();
  return (
    settings.granted ||
    settings.ios?.status === IosAuthorizationStatus.PROVISIONAL
  );
}

/**
 * Whether the app should show its own "allow notifications?" popup.
 * Users who already granted the OS permission before this popup existed are
 * migrated to 'granted' silently so they are not asked again.
 */
export async function shouldAskNotificationConsent(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if ((await getNotificationConsent()) !== null) return false;
  if (await hasNotificationPermission()) {
    await setNotificationConsent('granted');
    return false;
  }
  return true;
}

/** User declined: remember it and remove every scheduled reminder. */
export async function disableStudyNotifications(): Promise<void> {
  await setNotificationConsent('denied');
  if (Platform.OS !== 'web') {
    await Notifications.cancelAllScheduledNotificationsAsync();
  }
}

export async function requestNotificationPermissions(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  await ensureAndroidChannel();

  const settings = await Notifications.getPermissionsAsync();
  if (
    settings.granted ||
    settings.ios?.status === IosAuthorizationStatus.PROVISIONAL
  ) {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  return (
    requested.granted ||
    requested.ios?.status === IosAuthorizationStatus.PROVISIONAL
  );
}

/**
 * ඉදිරි දින 7 සඳහා දිනපතා වෙනස් වන Morning Motivation සහ
 * Evening Quiz reminders schedule කර, තෝරාගත් වේලාවන් save කරයි.
 */
export async function scheduleDailyStudyNotifications(options?: {
  morningHour?: number;
  morningMinute?: number;
  eveningHour?: number;
  eveningMinute?: number;
  featuredTopic?: string;
  uid?: string;
  /**
   * true (default): an explicit user action — may show the OS permission prompt.
   * false: background sync — only schedules if the user already accepted the
   * in-app popup and the OS permission is granted; never prompts.
   */
  promptIfNeeded?: boolean;
}): Promise<boolean> {
  const uid = options?.uid || auth.currentUser?.uid || 'guest';
  const saved = await getSavedReminderSettings(uid);

  const resolvedSettings: ReminderScheduleSettings = {
    morningHour: options?.morningHour ?? saved.morningHour,
    morningMinute: options?.morningMinute ?? saved.morningMinute,
    eveningHour: options?.eveningHour ?? saved.eveningHour,
    eveningMinute: options?.eveningMinute ?? saved.eveningMinute,
  };

  await saveReminderSettings(resolvedSettings, uid);

  const promptIfNeeded = options?.promptIfNeeded ?? true;
  if (!promptIfNeeded) {
    const consent = await getNotificationConsent();
    if (consent !== 'granted' || !(await hasNotificationPermission())) {
      return false;
    }
  } else {
    const hasPermission = await requestNotificationPermissions();
    if (!hasPermission) {
      return false;
    }
    await setNotificationConsent('granted');
  }

  await Notifications.cancelAllScheduledNotificationsAsync();

  const studentName = getStudentFirstName();
  const topic = options?.featuredTopic;
  const now = new Date();
  const daysToSchedule = 7;

  for (let dayOffset = 0; dayOffset < daysToSchedule; dayOffset++) {
    const morningDate = new Date(now);
    morningDate.setDate(now.getDate() + dayOffset);
    morningDate.setHours(
      resolvedSettings.morningHour,
      resolvedSettings.morningMinute,
      0,
      0
    );

    if (morningDate.getTime() > Date.now() + 5000) {
      const morningMsg =
        MORNING_MOTIVATIONS[dayOffset % MORNING_MOTIVATIONS.length](
          studentName,
          topic
        );

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'EduSyncAI • Morning Boost',
          body: morningMsg,
          data: { targetTab: 'materials' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: morningDate,
          ...(Platform.OS === 'android'
            ? { channelId: 'edusync-daily-reminders' }
            : {}),
        },
      });
    }

    const eveningDate = new Date(now);
    eveningDate.setDate(now.getDate() + dayOffset);
    eveningDate.setHours(
      resolvedSettings.eveningHour,
      resolvedSettings.eveningMinute,
      0,
      0
    );

    if (eveningDate.getTime() > Date.now() + 5000) {
      const eveningMsg =
        EVENING_QUIZ_PROMPTS[dayOffset % EVENING_QUIZ_PROMPTS.length](
          studentName
        );

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'EduSyncAI • Daily Quiz Check',
          body: eveningMsg,
          data: { targetTab: 'quizzes' },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DATE,
          date: eveningDate,
          ...(Platform.OS === 'android'
            ? { channelId: 'edusync-daily-reminders' }
            : {}),
        },
      });
    }
  }

  return true;
}

/**
 * Testing සඳහා වහාම sample notification එකක් පෙන්වීමට
 */
export async function sendTestStudyNotification(
  type: 'morning' | 'quiz' = 'quiz',
  featuredTopic?: string
): Promise<boolean> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return false;
  await setNotificationConsent('granted');

  const studentName = getStudentFirstName();
  const body =
    type === 'morning'
      ? MORNING_MOTIVATIONS[0](studentName, featuredTopic)
      : EVENING_QUIZ_PROMPTS[0](studentName);

  await Notifications.scheduleNotificationAsync({
    content: {
      title:
        type === 'morning'
          ? 'EduSyncAI • Morning Boost'
          : 'EduSyncAI • Daily Quiz Check',
      body,
      data: { targetTab: type === 'morning' ? 'materials' : 'quizzes' },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 2,
      ...(Platform.OS === 'android'
        ? { channelId: 'edusync-daily-reminders' }
        : {}),
    },
  });

  return true;
}