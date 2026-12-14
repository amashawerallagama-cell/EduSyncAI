import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import NotificationModal from './NotificationModal';

export default function Header() {
  const [notifVisible, setNotifVisible] = useState(false);

  return (
    <>
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <View style={styles.logoBadge}>
            <Ionicons name="school" size={22} color="#6C5CE7" />
          </View>
          <Text style={styles.logoText}>
            EduSync<Text style={styles.logoAi}>AI</Text>
          </Text>
        </View>
        <TouchableOpacity
          style={styles.notificationBtn}
          onPress={() => setNotifVisible(true)}
          activeOpacity={0.75}
        >
          <Ionicons name="notifications-outline" size={24} color="#2D3436" />
          <View style={styles.redDot} />
        </TouchableOpacity>
      </View>

      <NotificationModal
        visible={notifVisible}
        onClose={() => setNotifVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#EFEFFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  logoText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#2D3436',
  },
  logoAi: {
    color: '#6C5CE7',
  },
  notificationBtn: {
    padding: 8,
    position: 'relative',
  },
  redDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF7675',
  },
});