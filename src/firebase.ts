import { initializeApp, getApp, getApps, FirebaseApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyAEqCsW-NL2_hXgNs2FuA8DdbzqSXI7p_g",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "mylov-93f17.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "mylov-93f17",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "mylov-93f17.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "215222211669",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:215222211669:web:4df2c2771808a56ac5b0dc",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-518ED6G9S3",
};

// Check if all required config values are present
export const isFirebaseConfigured = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId
);

let app: FirebaseApp | undefined;
let auth: Auth | undefined;
let db: Firestore | undefined;
const googleProvider = new GoogleAuthProvider();

if (isFirebaseConfigured) {
  try {
    app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
  } catch (error) {
    console.error("Firebase initialization error:", error);
  }
}

export { auth, db, googleProvider };
