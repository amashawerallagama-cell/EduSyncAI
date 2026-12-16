import { StyleSheet, Text, View } from 'react-native';

export default function Greeting() {
  return (
    <View style={styles.greetingSection}>
      <Text style={styles.greetingTitle}>Hi, Student! 👋</Text>
      <Text style={styles.greetingSubtitle}>
        Keep learning. You’re doing great!
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  greetingSection: {
    marginTop: 18,
    marginBottom: 4,
  },
  greetingTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  greetingSubtitle: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.85)',
    marginTop: 4,
  },
});