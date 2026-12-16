import AsyncStorage from '@react-native-async-storage/async-storage';
import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  getReactNativePersistence,
  initializeAuth,
} from 'firebase/auth';
import { Platform } from 'react-native';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAxsSEaL4_TYJlaHtH5_A9XtwUtjqg9Iaw",
  authDomain: "edusyncai-b594b.firebaseapp.com",
  projectId: "edusyncai-b594b",
  storageBucket: "edusyncai-b594b.firebasestorage.app",
  messagingSenderId: "866952755222",
  appId: "1:866952755222:web:d56a13e0979d71a43a9d37"
};

// Initialize Firebase App
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth with persistence.
// getReactNativePersistence only exists in Firebase's React Native build, so the
// web version uses the browser's local storage instead.
export const auth = initializeAuth(app, {
  persistence:
    Platform.OS === 'web'
      ? browserLocalPersistence
      : getReactNativePersistence(AsyncStorage),
});

// Initialize Firestore
export const db = getFirestore(app);