import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface Props {
  visible: boolean;
  /** Called when the user taps Allow. Resolve once the OS prompt is answered. */
  onAllow: () => Promise<void>;
  onDecline: () => void;
}

const BENEFITS: { icon: keyof typeof Ionicons.glyphMap; text: string }[] = [
  { icon: 'sunny-outline', text: 'Morning study boosts to start your day' },
  { icon: 'help-circle-outline', text: 'Evening quiz check-ins to lock in learning' },
  { icon: 'alarm-outline', text: 'Reminders as your exams get closer' },
];

export default function NotificationPermissionPrompt({
  visible,
  onAllow,
  onDecline,
}: Props) {
  const [busy, setBusy] = useState(false);

  const handleAllow = async () => {
    setBusy(true);
    try {
      await onAllow();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconBadge}>
            <Ionicons name="notifications" size={30} color="#7C3AED" />
          </View>
          <Text style={styles.title}>Stay on track with reminders?</Text>
          <Text style={styles.subtitle}>
            EduSyncAI can send you study reminders. We&apos;ll only send
            notifications if you allow them.
          </Text>

          <View style={styles.benefits}>
            {BENEFITS.map((b) => (
              <View key={b.text} style={styles.benefitRow}>
                <Ionicons name={b.icon} size={18} color="#7C3AED" />
                <Text style={styles.benefitText}>{b.text}</Text>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={styles.allowBtn}
            onPress={handleAllow}
            disabled={busy}
            activeOpacity={0.85}
          >
            {busy ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={styles.allowText}>Allow Notifications</Text>
            )}
          </TouchableOpacity>
          <TouchableOpacity onPress={onDecline} disabled={busy} style={styles.declineBtn}>
            <Text style={styles.declineText}>Not now</Text>
          </TouchableOpacity>
          <Text style={styles.footnote}>
            You can change this later from your Profile.
          </Text>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,12,41,0.55)',
    justifyContent: 'center',
    padding: 22,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    maxWidth: 400,
    width: '100%',
    alignSelf: 'center',
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3EEFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: '#1E1B4B',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: '#6B6A8A',
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  benefits: { alignSelf: 'stretch', marginVertical: 16, gap: 10 },
  benefitRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  benefitText: { fontSize: 13, color: '#3F3D68', flex: 1 },
  allowBtn: {
    alignSelf: 'stretch',
    backgroundColor: '#7C3AED',
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },
  allowText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  declineBtn: { paddingVertical: 12 },
  declineText: { color: '#6B6A8A', fontWeight: '700', fontSize: 14 },
  footnote: { fontSize: 11, color: '#A3A1BF' },
});
