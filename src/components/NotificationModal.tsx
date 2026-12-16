import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Modal,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import {
    getSavedReminderSettings,
    ReminderScheduleSettings,
    scheduleDailyStudyNotifications,
    sendTestStudyNotification,
} from '../services/notificationService';

interface NotificationModalProps {
  visible: boolean;
  onClose: () => void;
}

function formatTime12Hour(hour: number, minute: number): string {
  const period = hour >= 12 ? 'PM' : 'AM';
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const minStr = String(minute).padStart(2, '0');
  return `${hour12}:${minStr} ${period}`;
}

export default function NotificationModal({
  visible,
  onClose,
}: NotificationModalProps) {
  const router = useRouter();
  const [settings, setSettings] = useState<ReminderScheduleSettings | null>(null);
  const [scheduledList, setScheduledList] = useState<
    Notifications.NotificationRequest[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [testingType, setTestingType] = useState<'morning' | 'quiz' | null>(
    null
  );
  const [rescheduling, setRescheduling] = useState(false);

  const loadNotificationData = useCallback(async () => {
    try {
      setLoading(true);
      const [saved, allScheduled] = await Promise.all([
        getSavedReminderSettings(),
        Notifications.getAllScheduledNotificationsAsync(),
      ]);
      setSettings(saved);
      setScheduledList(allScheduled);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      loadNotificationData();
    }
  }, [visible, loadNotificationData]);

  const handleTest = async (type: 'morning' | 'quiz') => {
    try {
      setTestingType(type);
      const granted = await sendTestStudyNotification(type);
      if (!granted) {
        Alert.alert(
          'Permission Needed',
          'Please enable notification permissions in your device settings.'
        );
        return;
      }
      Alert.alert(
        'Test Sent',
        'A sample notification will appear in about 2 seconds.'
      );
      await loadNotificationData();
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Could not send test notification.');
    } finally {
      setTestingType(null);
    }
  };

  const handleRescheduleNow = async () => {
    try {
      setRescheduling(true);
      const granted = await scheduleDailyStudyNotifications();
      if (!granted) {
        Alert.alert(
          'Permission Needed',
          'Please enable notification permissions to schedule reminders.'
        );
        return;
      }
      await loadNotificationData();
      Alert.alert('Updated', 'Your daily study reminders are synced and active.');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Could not reschedule reminders.');
    } finally {
      setRescheduling(false);
    }
  };

  const handleGoToProfileSettings = () => {
    onClose();
    router.push('/(tabs)/profile');
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          {/* Header */}
          <View style={styles.sheetHeader}>
            <View style={styles.titleRow}>
              <View style={styles.iconBadge}>
                <Ionicons name="notifications" size={20} color="#7C3AED" />
              </View>
              <View>
                <Text style={styles.sheetTitle}>Study Notifications</Text>
                <Text style={styles.sheetSub}>
                  Daily reminders & quick test alerts
                </Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.closeBtn}
              onPress={onClose}
              activeOpacity={0.75}
            >
              <Ionicons name="close" size={22} color="#3F3D68" />
            </TouchableOpacity>
          </View>

          {loading ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="large" color="#7C3AED" />
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.scrollBody}
            >
              {/* Active Schedule Summary */}
              {settings && (
                <View style={styles.scheduleSummaryCard}>
                  <Text style={styles.sectionLabel}>ACTIVE DAILY SCHEDULE</Text>
                  <View style={styles.timeRow}>
                    <View style={styles.timeBox}>
                      <Ionicons name="sunny-outline" size={18} color="#F59E0B" />
                      <Text style={styles.timeBoxTitle}>Morning Boost</Text>
                      <Text style={styles.timeBoxValue}>
                        {formatTime12Hour(
                          settings.morningHour,
                          settings.morningMinute
                        )}
                      </Text>
                    </View>

                    <View style={styles.timeBox}>
                      <Ionicons name="help-circle-outline" size={18} color="#6C5CE7" />
                      <Text style={styles.timeBoxTitle}>Evening Quiz</Text>
                      <Text style={styles.timeBoxValue}>
                        {formatTime12Hour(
                          settings.eveningHour,
                          settings.eveningMinute
                        )}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.actionLinksRow}>
                    <TouchableOpacity
                      style={styles.secondaryBtn}
                      onPress={handleRescheduleNow}
                      disabled={rescheduling}
                    >
                      {rescheduling ? (
                        <ActivityIndicator size="small" color="#7C3AED" />
                      ) : (
                        <>
                          <Ionicons name="refresh" size={15} color="#7C3AED" />
                          <Text style={styles.secondaryBtnText}>Sync Now</Text>
                        </>
                      )}
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.secondaryBtn}
                      onPress={handleGoToProfileSettings}
                    >
                      <Ionicons name="time-outline" size={15} color="#7C3AED" />
                      <Text style={styles.secondaryBtnText}>Change Times</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Quick Test Buttons */}
              <Text style={styles.sectionLabel}>SEND TEST NOTIFICATION</Text>
              <View style={styles.testRow}>
                <TouchableOpacity
                  style={styles.testCardBtn}
                  onPress={() => handleTest('morning')}
                  disabled={testingType !== null}
                >
                  {testingType === 'morning' ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="sparkles" size={18} color="#FFFFFF" />
                      <Text style={styles.testCardText}>Test Morning</Text>
                    </>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.testCardBtn, styles.quizTestBtn]}
                  onPress={() => handleTest('quiz')}
                  disabled={testingType !== null}
                >
                  {testingType === 'quiz' ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="school" size={18} color="#FFFFFF" />
                      <Text style={styles.testCardText}>Test Quiz Alert</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>

              {/* Upcoming Scheduled Queue */}
              <Text style={styles.sectionLabel}>
                UPCOMING SCHEDULED ({scheduledList.length})
              </Text>

              {scheduledList.length === 0 ? (
                <View style={styles.emptyQueueBox}>
                  <Ionicons
                    name="calendar-clear-outline"
                    size={28}
                    color="#A3A1BF"
                  />
                  <Text style={styles.emptyQueueTitle}>
                    No upcoming reminders queued
                  </Text>
                  <Text style={styles.emptyQueueSub}>
                    Tap &quot;Sync Now&quot; or send a test notification above.
                  </Text>
                </View>
              ) : (
                <View style={styles.queueList}>
                  {scheduledList.slice(0, 6).map((item, idx) => (
                    <View
                      key={item.identifier || idx.toString()}
                      style={[
                        styles.queueItem,
                        idx < Math.min(scheduledList.length, 6) - 1 &&
                          styles.queueDivider,
                      ]}
                    >
                      <Ionicons
                        name="alarm-outline"
                        size={18}
                        color="#7C3AED"
                        style={{ marginTop: 2 }}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.queueTitle} numberOfLines={1}>
                          {item.content.title || 'Study Reminder'}
                        </Text>
                        <Text style={styles.queueBody} numberOfLines={2}>
                          {item.content.body || ''}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '86%',
    paddingTop: 18,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F0FB',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F3EEFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  sheetSub: {
    fontSize: 12,
    color: '#6B6A8A',
    marginTop: 1,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F3F0FB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderBox: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  scrollBody: {
    padding: 20,
    paddingBottom: 34,
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#6B6A8A',
    letterSpacing: 0.7,
    marginBottom: 10,
  },
  scheduleSummaryCard: {
    backgroundColor: '#FAF9FF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    marginBottom: 18,
  },
  timeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  timeBox: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E9E4F7',
    gap: 4,
  },
  timeBoxTitle: {
    fontSize: 12,
    color: '#6B6A8A',
    fontWeight: '600',
  },
  timeBoxValue: {
    fontSize: 15,
    fontWeight: '800',
    color: '#1E1B4B',
  },
  actionLinksRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F3EEFF',
    paddingVertical: 9,
    borderRadius: 10,
  },
  secondaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#7C3AED',
  },
  testRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 18,
  },
  testCardBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#7C3AED',
    paddingVertical: 12,
    borderRadius: 12,
  },
  quizTestBtn: {
    backgroundColor: '#6C5CE7',
  },
  testCardText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  emptyQueueBox: {
    backgroundColor: '#FAF9FF',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E9E4F7',
  },
  emptyQueueTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3F3D68',
    marginTop: 8,
  },
  emptyQueueSub: {
    fontSize: 12,
    color: '#6B6A8A',
    marginTop: 3,
    textAlign: 'center',
  },
  queueList: {
    backgroundColor: '#FAF9FF',
    borderRadius: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#E9E4F7',
  },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    paddingVertical: 12,
  },
  queueDivider: {
    borderBottomWidth: 1,
    borderBottomColor: '#E9E4F7',
  },
  queueTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  queueBody: {
    fontSize: 12,
    color: '#4B4870',
    marginTop: 2,
    lineHeight: 17,
  },
});