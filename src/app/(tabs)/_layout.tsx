import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Tabs } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { ComponentProps, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, Gradients } from '@/constants/theme';
import { auth } from '../../firebaseConfig';
import {
  getExamPremiumStatus,
  isExamModeUnlockedCached,
  subscribeExamModeUnlocked,
} from '../../services/examPremiumService';

type IconName = ComponentProps<typeof Ionicons>['name'];

function TabIcon({
  focused,
  active,
  inactive,
}: {
  focused: boolean;
  active: IconName;
  inactive: IconName;
}) {
  if (focused) {
    return (
      <LinearGradient
        colors={Gradients.button}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.activeBubble}
      >
        <Ionicons name={active} size={21} color="#FFFFFF" />
      </LinearGradient>
    );
  }
  return (
    <View style={styles.inactiveBubble}>
      <Ionicons name={inactive} size={22} color="#A3A1BF" />
    </View>
  );
}

/** Exam Mode tab icon: shows a lock badge until the premium code is redeemed. */
function ExamTabIcon({ focused, unlocked }: { focused: boolean; unlocked: boolean }) {
  return (
    <View>
      <TabIcon focused={focused} active="trophy" inactive="trophy-outline" />
      {!unlocked ? (
        <View style={styles.lockBadge}>
          <Ionicons name="lock-closed" size={9} color="#FFFFFF" />
        </View>
      ) : null}
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const [examUnlocked, setExamUnlocked] = useState(isExamModeUnlockedCached);

  useEffect(() => subscribeExamModeUnlocked(setExamUnlocked), []);
  useEffect(
    () =>
      onAuthStateChanged(auth, (user) => {
        if (!user || user.isAnonymous) {
          setExamUnlocked(false);
          return;
        }
        getExamPremiumStatus(user.uid).catch(() => undefined);
      }),
    []
  );
  const bottomGap = Math.max(insets.bottom, 10);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Brand.primary,
        tabBarInactiveTintColor: '#A3A1BF',
        tabBarStyle: {
          position: 'absolute',
          marginHorizontal: 16,
          bottom: bottomGap,
          height: 72,
          paddingTop: 8,
          paddingBottom: 8,
          borderRadius: 28,
          backgroundColor: '#FFFFFF',
          borderTopWidth: 0,
          shadowColor: '#6D28D9',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.18,
          shadowRadius: 24,
          elevation: 14,
        },
        tabBarItemStyle: {
          paddingTop: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '800',
          marginTop: 4,
        },
        sceneStyle: {
          backgroundColor: Brand.background,
          paddingBottom: 72 + bottomGap,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="home" inactive="home-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="materials"
        options={{
          title: 'Materials',
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="folder-open" inactive="folder-open-outline" />
          ),
        }}
      />

      <Tabs.Screen
        name="exam"
        options={{
          title: examUnlocked ? 'Exam Mode' : 'Locked',
          tabBarIcon: ({ focused }) => <ExamTabIcon focused={focused} unlocked={examUnlocked} />,
        }}
      />

      <Tabs.Screen
        name="progress"
        options={{
          title: 'Progress',
          tabBarIcon: ({ focused }) => (
            <TabIcon focused={focused} active="stats-chart" inactive="stats-chart-outline" />
          ),
        }}
      />

      <Tabs.Screen name="practice" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
      <Tabs.Screen name="semester" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  activeBubble: {
    width: 44,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockBadge: {
    position: 'absolute',
    top: -3,
    right: 2,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#DB2777',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inactiveBubble: {
    width: 44,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
