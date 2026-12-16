import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { DecorBlobs } from '@/components/ui/DecorBlobs';
import { Gradients } from '@/constants/theme';
import NotificationModal from './NotificationModal';

interface Props {
  title: string;
  subtitle?: string;
  onPressBell?: () => void;
  onPressProfile?: () => void;
  onPressSettings?: () => void;
  hasUnreadBell?: boolean;
  /** Shows a back button inside the banner. */
  onBack?: () => void;
  backLabel?: string;
  /** Gradient colors for the banner. Defaults to the brand hero gradient. */
  colors?: readonly [string, string, ...string[]];
  /** Extra content rendered inside the gradient banner, below the title row. */
  children?: ReactNode;
}

export function EduSyncHeader({
  title,
  subtitle,
  onPressBell,
  onPressProfile,
  onPressSettings,
  hasUnreadBell = true,
  onBack,
  backLabel = 'Back',
  colors = Gradients.hero,
  children,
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
      <View style={styles.shadowWrap}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.banner}
        >
          <DecorBlobs />

          <View style={styles.topRow}>
            {onBack ? (
              <Pressable
                style={styles.backBtn}
                onPress={onBack}
                accessibilityRole="button"
                accessibilityLabel={backLabel}
                hitSlop={8}
              >
                <Ionicons name="chevron-back" size={18} color="#FFFFFF" />
                <Text style={styles.backText}>{backLabel}</Text>
              </Pressable>
            ) : (
              <View style={styles.logoBadge}>
                <Ionicons name="school" size={18} color="#7C3AED" />
              </View>
            )}

            <View style={styles.iconGroup}>
              <Pressable
                style={styles.iconBtn}
                onPress={handleBellPress}
                accessibilityRole="button"
                accessibilityLabel="Notifications"
                hitSlop={8}
              >
                <Ionicons name="notifications-outline" size={19} color="#FFFFFF" />
                {hasUnreadBell && <View pointerEvents="none" style={styles.redDot} />}
              </Pressable>

              {onPressProfile && (
                <Pressable
                  style={styles.iconBtn}
                  onPress={onPressProfile}
                  accessibilityRole="button"
                  accessibilityLabel="Profile"
                  hitSlop={8}
                >
                  <Ionicons name="person-outline" size={19} color="#FFFFFF" />
                </Pressable>
              )}

              {onPressSettings && (
                <Pressable
                  style={styles.iconBtn}
                  onPress={onPressSettings}
                  accessibilityRole="button"
                  accessibilityLabel="Settings"
                  hitSlop={8}
                >
                  <Ionicons name="settings-outline" size={19} color="#FFFFFF" />
                </Pressable>
              )}
            </View>
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          {!!subtitle && (
            <Text style={styles.subtitle} numberOfLines={2}>
              {subtitle}
            </Text>
          )}

          {children}
        </LinearGradient>
      </View>

      <NotificationModal
        visible={notificationsVisible}
        onClose={() => setNotificationsVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: 28,
    marginBottom: 18,
    shadowColor: '#6D28D9',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.28,
    shadowRadius: 22,
    elevation: 8,
    zIndex: 20,
  },
  banner: {
    borderRadius: 28,
    padding: 18,
    paddingBottom: 20,
    overflow: 'hidden',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingLeft: 8,
    paddingRight: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  backText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  iconGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  redDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#FB7185',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
    fontWeight: '500',
  },
});
