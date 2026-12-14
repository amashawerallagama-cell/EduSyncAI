import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import {
    Animated,
    Easing,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { auth } from '../firebaseConfig';

function getFirstName(): string {
  const user = auth.currentUser;
  if (user?.displayName?.trim()) {
    return user.displayName.trim().split(/\s+/)[0];
  }
  if (user?.email && !user.isAnonymous) {
    const raw = user.email.split('@')[0];
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  }
  return 'friend';
}

function buildGreetings(name: string): { tag: string; message: string }[] {
  const hour = new Date().getHours();
  const timeGreeting =
    hour < 12
      ? `Good morning, ${name}!`
      : hour < 17
        ? `Good afternoon, ${name}!`
        : `Good evening, ${name}!`;

  return [
    {
      tag: 'Hi there!',
      message: `${timeGreeting} Ready to turn today's notes into mastery?`,
    },
    {
      tag: 'Quick Check',
      message: `What did you learn today, ${name}? Let's test it with a quiz!`,
    },
    {
      tag: 'Streak Boost',
      message: `Small daily steps win big, ${name}! Even 10 minutes of flashcards counts.`,
    },
    {
      tag: 'Tap Me!',
      message: `Hey ${name}! Tap my bubble for another study tip or jump into Practice.`,
    },
  ];
}

export default function RoboGreeter() {
  const firstName = getFirstName();
  const greetings = useMemo(() => buildGreetings(firstName), [firstName]);

  const [index, setIndex] = useState(0);
  const [waveAnim] = useState(() => new Animated.Value(0));
  const [floatAnim] = useState(() => new Animated.Value(0));
  const [bubbleAnim] = useState(() => new Animated.Value(1));

  // Continuous Hi wave + gentle float animations
  useEffect(() => {
    const waveLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 320,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: -1,
          duration: 320,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: 0.7,
          duration: 260,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: 0,
          duration: 280,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.delay(1400),
      ])
    );

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, {
          toValue: -4,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(floatAnim, {
          toValue: 0,
          duration: 1300,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    );

    waveLoop.start();
    floatLoop.start();

    return () => {
      waveLoop.stop();
      floatLoop.stop();
    };
  }, [waveAnim, floatAnim]);

  // Auto-cycle greeting message every 5.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      Animated.sequence([
        Animated.timing(bubbleAnim, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(bubbleAnim, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();

      setIndex((prev) => (prev + 1) % greetings.length);
    }, 5500);

    return () => clearInterval(timer);
  }, [greetings.length, bubbleAnim]);

  const handleCycleGreeting = () => {
    Animated.sequence([
      Animated.timing(bubbleAnim, {
        toValue: 0.2,
        duration: 120,
        useNativeDriver: true,
      }),
      Animated.timing(bubbleAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    setIndex((prev) => (prev + 1) % greetings.length);
  };

  const waveRotate = waveAnim.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ['-28deg', '0deg', '32deg'],
  });

  const activeGreeting = greetings[index] ?? greetings[0];

  return (
    <TouchableOpacity
      style={styles.wrapper}
      onPress={handleCycleGreeting}
      activeOpacity={0.9}
    >
      {/* Animated Robo Mascot */}
      <Animated.View
        style={[
          styles.roboContainer,
          { transform: [{ translateY: floatAnim }] },
        ]}
      >
        {/* Antenna */}
        <View style={styles.antennaStem} />
        <View style={styles.antennaBulb} />

        {/* Robo Head */}
        <View style={styles.roboHead}>
          <View style={styles.eyeRow}>
            <View style={styles.eyeDot} />
            <View style={styles.eyeDot} />
          </View>
          <View style={styles.smileLine} />
        </View>

        {/* Robo Torso + Waving Arm */}
        <View style={styles.bodyRow}>
          <View style={styles.roboBody}>
            <Ionicons name="sparkles" size={13} color="#38BDF8" />
          </View>

          <Animated.View
            style={[
              styles.wavingArm,
              { transform: [{ rotate: waveRotate }] },
            ]}
          >
            <Ionicons name="hand-left" size={16} color="#FBBF24" />
          </Animated.View>
        </View>
      </Animated.View>

      {/* Changing Greetings Speech Bubble */}
      <Animated.View style={[styles.bubble, { opacity: bubbleAnim }]}>
        <View style={styles.bubblePointer} />
        <View style={styles.bubbleTopRow}>
          <Text style={styles.bubbleTag}>{activeGreeting.tag}</Text>
          <Text style={styles.tapHint}>Tap to change</Text>
        </View>
        <Text style={styles.bubbleText}>{activeGreeting.message}</Text>
      </Animated.View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  roboContainer: {
    width: 68,
    alignItems: 'center',
    paddingTop: 4,
  },
  antennaStem: {
    width: 2.5,
    height: 7,
    backgroundColor: '#64748B',
  },
  antennaBulb: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#0984E3',
    marginBottom: -1,
  },
  roboHead: {
    width: 48,
    height: 36,
    borderRadius: 14,
    backgroundColor: '#0F172A',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#38BDF8',
  },
  eyeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 4,
  },
  eyeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#38BDF8',
  },
  smileLine: {
    width: 12,
    height: 4,
    borderBottomLeftRadius: 6,
    borderBottomRightRadius: 6,
    borderBottomWidth: 2,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: '#A5F3FC',
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 3,
    position: 'relative',
  },
  roboBody: {
    width: 38,
    height: 24,
    borderRadius: 10,
    backgroundColor: '#1E293B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  wavingArm: {
    position: 'absolute',
    right: -16,
    top: -4,
  },
  bubble: {
    flex: 1,
    backgroundColor: '#F0F9FF',
    borderRadius: 16,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: '#BAE6FD',
    position: 'relative',
  },
  bubblePointer: {
    position: 'absolute',
    left: -7,
    top: 22,
    width: 12,
    height: 12,
    backgroundColor: '#F0F9FF',
    borderLeftWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#BAE6FD',
    transform: [{ rotate: '45deg' }],
  },
  bubbleTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 3,
  },
  bubbleTag: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0284C7',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tapHint: {
    fontSize: 10,
    color: '#64748B',
  },
  bubbleText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    lineHeight: 18,
  },
});