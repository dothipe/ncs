import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  connectAuthEmulator,
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  User
} from "firebase/auth";
import { 
  initializeFirestore, 
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  doc, 
  getDoc, 
  setDoc, 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch,
  setLogLevel,
  connectFirestoreEmulator
} from "firebase/firestore";

import firebaseConfig from "../firebase-applet-config.json";

// Initialize App
const app = initializeApp(firebaseConfig);

// Set log level to silent to prevent SDK logging future timestamp warning on clock skew
setLogLevel("silent");

// Initialize Authentication
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

// Initialize Firestore targeting the custom Database ID with modern multi-tab cache and auto-detect long polling
let localCacheSetting;
try {
  localCacheSetting = persistentLocalCache({
    tabManager: persistentMultipleTabManager()
  });
} catch (e) {
  console.warn("Falling back to memory cache for Firestore:", e);
  localCacheSetting = memoryLocalCache();
}

export const db = initializeFirestore(
  app,
  {
    localCache: localCacheSetting,
    experimentalAutoDetectLongPolling: true,
  },
  firebaseConfig.firestoreDatabaseId
);

// --- Firebase Emulator (chỉ dùng khi phát triển / kiểm thử) ---
// Bật bằng VITE_USE_FIREBASE_EMULATOR=true khi chạy `npm run dev`, hoặc VSC_EMULATOR=1 khi chạy script Node.
const useEmulator =
  (import.meta as any).env?.VITE_USE_FIREBASE_EMULATOR === "true" ||
  (typeof process !== "undefined" && (process as any).env?.VSC_EMULATOR === "1");

if (useEmulator) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
  console.info("[VSC] Đang dùng Firebase Emulator (Auth :9099, Firestore :8080)");
}

export {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  doc,
  getDoc,
  setDoc,
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch
};
export type { User };
