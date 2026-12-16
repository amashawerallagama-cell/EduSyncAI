import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

interface Props {
  /** e.g. "Flashcards" or "Quiz" */
  label: string;
  done: number;
  total: number;
  /** Extra line under the bar, e.g. "8 correct". */
  detail?: string;
  colors: readonly [string, string, ...string[]];
  /** What the reset clears, used in the confirmation message. */
  resetWhat: string;
  onReset: () => void;
}

/**
 * Progress for one flashcard deck / quiz set: fills as the student completes
 * items, shows that progress is auto-saved, and offers a confirmed reset.
 */
export function StudySetProgressBar({
  label,
  done,
  total,
  detail,
  colors,
  resetWhat,
  onReset,
}: Props) {
  const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
  const complete = total > 0 && done >= total;

  const confirmReset = () => {
    Alert.alert(
      `Reset ${label.toLowerCase()}?`,
      `This clears your ${resetWhat} for this lesson so you can start again from the beginning.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Reset', style: 'destructive', onPress: onReset },
      ]
    );
  };

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            {complete ? `${label} complete 🎉` : `${label} progress`}
          </Text>
          <Text style={styles.count}>
            {done} / {total} done · {pct}%
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.resetBtn, done === 0 && styles.resetBtnDisabled]}
          onPress={confirmReset}
          disabled={done === 0}
          accessibilityRole="button"
          accessibilityLabel={`Reset ${label}`}
        >
          <Ionicons name="refresh" size={14} color={done === 0 ? '#A3A1BF' : '#7C3AED'} />
          <Text style={[styles.resetText, done === 0 && { color: '#A3A1BF' }]}>Reset</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.track}>
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.fill, { width: `${pct}%` }]}
        />
      </View>

      <View style={styles.footerRow}>
        <View style={styles.savedRow}>
          <Ionicons name="cloud-done-outline" size={13} color="#059669" />
          <Text style={styles.savedText}>Auto-saved · continue anytime</Text>
        </View>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#ECE7FB',
    gap: 10,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { fontSize: 14, fontWeight: '900', color: '#1E1B4B' },
  count: { fontSize: 12, color: '#6B6A8A', marginTop: 2, fontWeight: '600' },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#F3EEFF',
  },
  resetBtnDisabled: { backgroundColor: '#F4F3F8' },
  resetText: { fontSize: 12, fontWeight: '800', color: '#7C3AED' },
  track: { height: 10, borderRadius: 5, backgroundColor: '#F1EEFA', overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 5 },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  savedText: { fontSize: 11, color: '#059669', fontWeight: '700' },
  detail: { fontSize: 11.5, color: '#6B6A8A', fontWeight: '700' },
});
