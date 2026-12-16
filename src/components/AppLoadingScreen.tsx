import { FontAwesome5, Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gradients } from '@/constants/theme';

/** The intro always plays at least this long, so it never just flashes by. */
const MIN_VISIBLE_MS = 2600;

const STATUS_LINES = [
  'Waking up your study buddy…',
  'Syncing your modules…',
  'Preparing your study plan…',
];

const ORBIT_ICONS = ['book', 'bulb', 'sparkles', 'school'] as const;

type Props = {
  /** True once the app has finished loading (auth checked, screens mounted). */
  ready: boolean;
  /** Called after the closing fade-out, when the overlay can be removed. */
  onFinish: () => void;
};

/**
 * Animated launch screen. Shown over the app at start-up and faded out once
 * the app is ready and the intro has played for at least MIN_VISIBLE_MS.
 */
export default function AppLoadingScreen({ ready, onFinish }: Props) {
  const insets = useSafeAreaInsets();

  const [logoScale] = useState(() => new Animated.Value(0.3));
  const [logoOpacity] = useState(() => new Animated.Value(0));
  const [pulseA] = useState(() => new Animated.Value(0));
  const [pulseB] = useState(() => new Animated.Value(0));
  const [orbit] = useState(() => new Animated.Value(0));
  const [titleIn] = useState(() => new Animated.Value(0));
  const [taglineIn] = useState(() => new Animated.Value(0));
  const [progress] = useState(() => new Animated.Value(0));
  const [dots] = useState(() => [0, 1, 2].map(() => new Animated.Value(0)));
  const [screenOpacity] = useState(() => new Animated.Value(1));
  const [minTimePassed, setMinTimePassed] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);

  // Intro: logo pops in, then the title and tagline rise in.
  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 5,
          tension: 70,
          useNativeDriver: true,
        }),
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 350,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(titleIn, {
        toValue: 1,
        duration: 450,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(taglineIn, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    // Progress bar fills over the minimum visible time.
    Animated.timing(progress, {
      toValue: 1,
      duration: MIN_VISIBLE_MS,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: false,
    }).start();

    const pulse = (value: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(value, {
            toValue: 1,
            duration: 1800,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(value, { toValue: 0, duration: 0, useNativeDriver: true }),
        ])
      );

    const orbitLoop = Animated.loop(
      Animated.timing(orbit, {
        toValue: 1,
        duration: 6000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    const dotLoops = dots.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(dot, {
            toValue: 1,
            duration: 300,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(dot, {
            toValue: 0,
            duration: 300,
            easing: Easing.in(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.delay((2 - i) * 160 + 200),
        ])
      )
    );

    const loops = [pulse(pulseA, 0), pulse(pulseB, 900), orbitLoop, ...dotLoops];
    loops.forEach((l) => l.start());

    const minTimer = setTimeout(() => setMinTimePassed(true), MIN_VISIBLE_MS);
    const statusTimer = setInterval(
      () => setStatusIndex((i) => Math.min(i + 1, STATUS_LINES.length - 1)),
      MIN_VISIBLE_MS / STATUS_LINES.length
    );

    return () => {
      loops.forEach((l) => l.stop());
      clearTimeout(minTimer);
      clearInterval(statusTimer);
    };
  }, [logoScale, logoOpacity, titleIn, taglineIn, progress, pulseA, pulseB, orbit, dots]);

  // Outro: fade the whole overlay away once the app is ready.
  useEffect(() => {
    if (!ready || !minTimePassed) return;
    Animated.timing(screenOpacity, {
      toValue: 0,
      duration: 450,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) onFinish();
    });
  }, [ready, minTimePassed, screenOpacity, onFinish]);

  const ringStyle = (value: Animated.Value) => ({
    opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
    transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [1, 2.1] }) }],
  });

  const orbitRotate = orbit.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const counterRotate = orbit.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-360deg'] });

  const riseIn = (value: Animated.Value) => ({
    opacity: value,
    transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }],
  });

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { opacity: screenOpacity }]}>
      <StatusBar style="light" />
      <LinearGradient
        colors={Gradients.hero}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Soft background glows */}
      <View style={[styles.glow, styles.glowTop]} />
      <View style={[styles.glow, styles.glowBottom]} />

      <View style={[styles.center, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
        <View style={styles.logoStage}>
          <Animated.View style={[styles.pulseRing, ringStyle(pulseA)]} />
          <Animated.View style={[styles.pulseRing, ringStyle(pulseB)]} />

          {/* Study icons orbiting the logo */}
          <Animated.View style={[styles.orbit, { transform: [{ rotate: orbitRotate }] }]}>
            {ORBIT_ICONS.map((name, i) => (
              <View key={name} style={[styles.orbitSlot, ORBIT_POSITIONS[i]]}>
                <Animated.View
                  style={[styles.orbitBadge, { transform: [{ rotate: counterRotate }] }]}
                >
                  <Ionicons name={name} size={14} color="#FFFFFF" />
                </Animated.View>
              </View>
            ))}
          </Animated.View>

          <Animated.View
            style={[styles.logoRing, { opacity: logoOpacity, transform: [{ scale: logoScale }] }]}
          >
            <View style={styles.logo}>
              <FontAwesome5 name="graduation-cap" size={40} color="#7C3AED" />
            </View>
          </Animated.View>
        </View>

        <Animated.Text style={[styles.appName, riseIn(titleIn)]}>
          EduSync<Text style={styles.appNameHighlight}> AI</Text>
        </Animated.Text>
        <Animated.Text style={[styles.tagline, riseIn(taglineIn)]}>
          Learn smarter. Remember longer.
        </Animated.Text>
      </View>

      <Animated.View
        style={[styles.footer, { paddingBottom: insets.bottom + 36 }, riseIn(taglineIn)]}
      >
        <View style={styles.dotRow}>
          {dots.map((dot, i) => (
            <Animated.View
              key={i}
              style={[
                styles.dot,
                {
                  opacity: dot.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }),
                  transform: [
                    { translateY: dot.interpolate({ inputRange: [0, 1], outputRange: [0, -8] }) },
                  ],
                },
              ]}
            />
          ))}
        </View>
        <Text style={styles.status}>{STATUS_LINES[statusIndex]}</Text>
        <View style={styles.track}>
          <Animated.View
            style={[
              styles.fill,
              {
                width: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0%', '100%'],
                }),
              },
            ]}
          />
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const ORBIT_SIZE = 190;
const BADGE = 30;
const ORBIT_POSITIONS = [
  { top: -BADGE / 2, left: ORBIT_SIZE / 2 - BADGE / 2 },
  { top: ORBIT_SIZE / 2 - BADGE / 2, right: -BADGE / 2 },
  { bottom: -BADGE / 2, left: ORBIT_SIZE / 2 - BADGE / 2 },
  { top: ORBIT_SIZE / 2 - BADGE / 2, left: -BADGE / 2 },
];

const styles = StyleSheet.create({
  glow: {
    position: 'absolute',
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  glowTop: { width: 320, height: 320, top: -110, right: -120 },
  glowBottom: {
    width: 280,
    height: 280,
    bottom: -90,
    left: -110,
    backgroundColor: 'rgba(251,207,232,0.12)',
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  logoStage: {
    width: ORBIT_SIZE + BADGE,
    height: ORBIT_SIZE + BADGE,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  pulseRing: {
    position: 'absolute',
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  orbit: {
    position: 'absolute',
    width: ORBIT_SIZE,
    height: ORBIT_SIZE,
    borderRadius: ORBIT_SIZE / 2,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    borderStyle: 'dashed',
  },
  orbitSlot: { position: 'absolute', width: BADGE, height: BADGE },
  orbitBadge: {
    width: BADGE,
    height: BADGE,
    borderRadius: BADGE / 2,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoRing: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logo: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#1E1B4B',
    shadowOpacity: 0.3,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  appName: { fontSize: 36, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5 },
  appNameHighlight: { color: '#FBCFE8' },
  tagline: {
    marginTop: 8,
    fontSize: 15,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
  },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  dotRow: { flexDirection: 'row', gap: 8, height: 18, alignItems: 'flex-end' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#FFFFFF' },
  status: {
    marginTop: 10,
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
  },
  track: {
    marginTop: 14,
    width: 180,
    height: 5,
    borderRadius: 3,
    backgroundColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: 3, backgroundColor: '#FBCFE8' },
});
