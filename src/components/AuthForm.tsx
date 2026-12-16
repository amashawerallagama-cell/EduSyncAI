import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DecorBlobs } from '@/components/ui/DecorBlobs';
import { GradientButton } from '@/components/ui/GradientButton';
import { Brand, Gradients } from '@/constants/theme';

interface AuthFormProps {
  email: string;
  setEmail: (text: string) => void;
  password: string;
  setPassword: (text: string) => void;
  isRegistering: boolean;
  setIsRegistering: (value: boolean) => void;
  onAuth: () => void;
  onGuestLogin: () => void;
  onForgotPassword?: () => void;
}

const FEATURE_CHIPS: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string }[] = [
  { icon: 'sparkles', label: 'AI Summaries' },
  { icon: 'flash', label: 'Smart Quizzes' },
  { icon: 'layers', label: 'Flashcards' },
];

export const AuthForm: React.FC<AuthFormProps> = ({
  email,
  setEmail,
  password,
  setPassword,
  isRegistering,
  setIsRegistering,
  onAuth,
  onGuestLogin,
  onForgotPassword,
}) => {
  const insets = useSafeAreaInsets();
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [focused, setFocused] = useState<'email' | 'password' | null>(null);

  const handleForgotPassword = () => {
    if (onForgotPassword) {
      onForgotPassword();
    } else {
      if (!email) {
        Alert.alert('Reset Password', 'Please enter your email address first.');
        return;
      }
      Alert.alert('Reset Password', `A password reset link has been sent to ${email}.`);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={Gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <DecorBlobs />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 28 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero */}
          <View style={styles.header}>
            <View style={styles.logoRing}>
              <View style={styles.logoContainer}>
                <FontAwesome5 name="graduation-cap" size={34} color={Brand.primary} />
              </View>
            </View>
            <Text style={styles.appName}>
              EduSync<Text style={styles.appNameHighlight}> AI</Text>
            </Text>
            <Text style={styles.tagline}>Learn smarter. Remember longer.</Text>

            <View style={styles.chipRow}>
              {FEATURE_CHIPS.map((chip) => (
                <View key={chip.label} style={styles.chip}>
                  <Ionicons name={chip.icon} size={12} color="#FFFFFF" />
                  <Text style={styles.chipText}>{chip.label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Form sheet */}
          <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) + 16 }]}>
            <Text style={styles.sheetTitle}>
              {isRegistering ? 'Create your account' : 'Welcome back 👋'}
            </Text>
            <Text style={styles.sheetSub}>
              {isRegistering
                ? 'Start your smarter study journey today.'
                : 'Sign in to continue your study streak.'}
            </Text>

            <View style={[styles.inputContainer, focused === 'email' && styles.inputFocused]}>
              <View style={styles.inputIconWrap}>
                <Ionicons name="mail" size={17} color={Brand.primary} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Email address"
                placeholderTextColor="#A3A1BF"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                onFocus={() => setFocused('email')}
                onBlur={() => setFocused(null)}
              />
            </View>

            <View style={[styles.inputContainer, focused === 'password' && styles.inputFocused]}>
              <View style={styles.inputIconWrap}>
                <Ionicons name="lock-closed" size={17} color={Brand.primary} />
              </View>
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#A3A1BF"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                onFocus={() => setFocused('password')}
                onBlur={() => setFocused(null)}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} hitSlop={8}>
                <Ionicons
                  name={showPassword ? 'eye-outline' : 'eye-off-outline'}
                  size={20}
                  color={Brand.muted}
                />
              </TouchableOpacity>
            </View>

            {!isRegistering && (
              <View style={styles.rowBetween}>
                <Pressable style={styles.rememberMeRow} onPress={() => setRememberMe(!rememberMe)}>
                  <Ionicons
                    name={rememberMe ? 'checkbox' : 'square-outline'}
                    size={20}
                    color={rememberMe ? Brand.primary : '#A3A1BF'}
                  />
                  <Text style={styles.rememberText}>Remember me</Text>
                </Pressable>

                <TouchableOpacity onPress={handleForgotPassword}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </TouchableOpacity>
              </View>
            )}

            <GradientButton
              title={isRegistering ? 'Sign Up' : 'Sign In'}
              onPress={onAuth}
              right={<Ionicons name="arrow-forward" size={18} color="#FFFFFF" />}
            />

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity style={styles.guestButton} onPress={onGuestLogin} activeOpacity={0.85}>
              <LinearGradient
                colors={['#ECFDF5', '#D1FAE5']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.guestInner}
              >
                <Ionicons name="rocket-outline" size={19} color="#059669" />
                <Text style={styles.guestText}>Explore as Guest</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>
                {isRegistering ? 'Already have an account? ' : "Don't have an account? "}
              </Text>
              <TouchableOpacity onPress={() => setIsRegistering(!isRegistering)}>
                <Text style={styles.footerLink}>{isRegistering ? 'Sign In' : 'Sign Up'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

export default AuthForm;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#3730A3' },
  scrollContent: { flexGrow: 1 },
  header: { alignItems: 'center', paddingHorizontal: 24, paddingBottom: 32 },
  logoRing: {
    width: 104,
    height: 104,
    borderRadius: 52,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#1E1B4B',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 18,
    elevation: 10,
  },
  appName: { fontSize: 34, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  appNameHighlight: { color: '#FBCFE8' },
  tagline: { fontSize: 15, color: 'rgba(255,255,255,0.85)', marginTop: 6, fontWeight: '500' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginTop: 18 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  chipText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  sheet: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 34,
    borderTopRightRadius: 34,
    paddingHorizontal: 24,
    paddingTop: 30,
  },
  sheetTitle: { fontSize: 24, fontWeight: '900', color: Brand.ink },
  sheetSub: { fontSize: 14, color: Brand.muted, marginTop: 4, marginBottom: 22 },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Brand.border,
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginBottom: 14,
    backgroundColor: '#FAF9FF',
  },
  inputFocused: { borderColor: Brand.primary, backgroundColor: '#FFFFFF' },
  inputIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: Brand.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  input: { flex: 1, fontSize: 16, color: Brand.ink, paddingVertical: 6 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
    marginTop: 2,
  },
  rememberMeRow: { flexDirection: 'row', alignItems: 'center' },
  rememberText: { marginLeft: 8, fontSize: 14, color: Brand.inkSoft },
  forgotText: { fontSize: 14, color: Brand.primary, fontWeight: '700' },
  dividerContainer: { flexDirection: 'row', alignItems: 'center', marginVertical: 22 },
  dividerLine: { flex: 1, height: 1, backgroundColor: Brand.border },
  dividerText: { marginHorizontal: 12, fontSize: 13, color: '#A3A1BF', fontWeight: '600' },
  guestButton: { borderRadius: 16, overflow: 'hidden' },
  guestInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
  },
  guestText: { fontSize: 15, fontWeight: '800', color: '#047857' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 },
  footerText: { fontSize: 14, color: Brand.muted },
  footerLink: { fontSize: 14, color: Brand.primary, fontWeight: '800' },
});
