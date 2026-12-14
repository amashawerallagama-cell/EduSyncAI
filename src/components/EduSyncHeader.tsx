import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import NotificationModal from './NotificationModal';

interface Props {
  title: string;
  subtitle?: string;
  onPressBell?: () => void;
  onPressProfile?: () => void;
  onPressSettings?: () => void;
  hasUnreadBell?: boolean;
}

export function EduSyncHeader({
  title,
  subtitle,
  onPressBell,
  onPressProfile,
  onPressSettings,
  hasUnreadBell = true,
}: Props) {
  const [notificationsVisible, setNotificationsVisible] = useState(false);

  const handleBellPress = () => {
    if (onPressBell) {
      onPressBell();
    } else {
      setNotificationsVisible(true);
    }
  };

  return (
    <>
      <View style={styles.headerWrap}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Ionicons name="school" size={18} color="#2563EB" />
          </View>
          <View style={styles.brandText}>
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
            {!!subtitle && (
              <Text style={styles.subtitle} numberOfLines={1}>
                {subtitle}
              </Text>
            )}
          </View>
        </View>

        <View style={styles.iconGroup}>
          <Pressable
            style={styles.iconBtn}
            onPress={handleBellPress}
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            hitSlop={8}
          >
            <Ionicons name="notifications-outline" size={20} color="#0F172A" />
            {hasUnreadBell && <View pointerEvents="none" style={styles.redDot} />}
          </Pressable>

          <Pressable
            style={styles.iconBtn}
            onPress={onPressProfile}
            accessibilityRole="button"
            accessibilityLabel="Profile"
            hitSlop={8}
          >
            <Ionicons name="person-outline" size={20} color="#0F172A" />
          </Pressable>

          <Pressable
            style={styles.iconBtn}
            onPress={onPressSettings}
            accessibilityRole="button"
            accessibilityLabel="Settings"
            hitSlop={8}
          >
            <Ionicons name="settings-outline" size={20} color="#0F172A" />
          </Pressable>
        </View>
      </View>

      <NotificationModal
        visible={notificationsVisible}
        onClose={() => setNotificationsVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  headerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    paddingTop: 4,
    position: 'relative',
    zIndex: 20,
    elevation: 5,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
    minWidth: 0,
  },
  brandText: {
    flex: 1,
    minWidth: 0,
    paddingRight: 8,
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  iconGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 8,
    zIndex: 21,
    elevation: 6,
  },
  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    zIndex: 22,
  },
  redDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
});