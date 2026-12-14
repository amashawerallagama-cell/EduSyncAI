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
    marginVertical: 18,
  },
  greetingTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1E272C',
  },
  greetingSubtitle: {
    fontSize: 15,
    color: '#636E72',
    marginTop: 4,
  },
});