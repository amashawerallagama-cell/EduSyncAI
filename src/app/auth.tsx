import { router } from 'expo-router';
import {
  signInAnonymously,
  signInWithEmailAndPassword,
} from 'firebase/auth';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AuthForm } from '../components/AuthForm';
import OnboardingFlow from '../components/OnboardingFlow';
import { auth } from '../firebaseConfig';

export default function AuthScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Error', 'Please enter email and password.');
      return;
    }
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  const handleGuestLogin = async () => {
    try {
      await signInAnonymously(auth);
      router.replace('/(tabs)');
    } catch (error: any) {
      Alert.alert('Error', error.message);
    }
  };

  if (isRegistering) {
    return (
      <View style={styles.container}>
        <OnboardingFlow
          onComplete={() => {
            setIsRegistering(false);
            router.replace('/(tabs)');
          }}
          onSwitchToLogin={() => setIsRegistering(false)}
        />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <AuthForm
        email={email}
        setEmail={setEmail}
        password={password}
        setPassword={setPassword}
        isRegistering={isRegistering}
        setIsRegistering={setIsRegistering}
        onAuth={handleLogin}
        onGuestLogin={handleGuestLogin}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
});