import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

import {
  isExamModeUnlockedCached,
  openSupportEmail,
  subscribeExamModeUnlocked,
} from '../services/examPremiumService';

/**
 * "Need to cover up the whole module for the exams? Buy the premium today"
 * Opens Gmail with the premium request already written (same as the Exam Mode tab).
 * Hidden once Exam Mode is unlocked on this phone.
 */
export function PremiumPromoCard({ style }: { style?: StyleProp<ViewStyle> }) {
  const [unlocked, setUnlocked] = useState(isExamModeUnlockedCached);
  const [opening, setOpening] = useState(false);

  useEffect(() => subscribeExamModeUnlocked(setUnlocked), []);

  if (unlocked) return null;

  const handlePress = async () => {
    setOpening(true);
    try {
      await openSupportEmail();
    } catch {
      Alert.alert(
        'Could not open Gmail',
        'Please make sure Gmail (or another mail app) is installed and signed in, then try again.'
      );
    } finally {
      setOpening(false);
    }
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={opening}
      accessibilityRole="button"
      accessibilityLabel="Need to cover up the whole module for the exams? Buy the premium today"
      style={({ pressed }) => [styles.wrap, pressed && { opacity: 0.9 }, style]}
    >
      <LinearGradient
        colors={['#1E1B4B', '#6D28D9', '#DB2777']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.card}
      >
        <View style={styles.iconWrap}>
          <Ionicons name="trophy" size={22} color="#FDE68A" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Need to cover up the whole module for the exams?</Text>
          <View style={styles.ctaRow}>
            <Text style={styles.cta}>Buy the premium today</Text>
            {opening ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="mail" size={15} color="#FFFFFF" />
            )}
          </View>
        </View>
        <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.8)" />
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 8,
    marginBottom: 12,
    borderRadius: 20,
    shadowColor: '#6D28D9',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 20,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '900', lineHeight: 20 },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  cta: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' },
});
