/// <reference types="vite/client" />
import { initializeApp, type FirebaseOptions } from "firebase/app";

const env = import.meta.env;

const firebaseConfig: FirebaseOptions = {
  apiKey: env.VITE_FIREBASE_API_KEY || "AIzaSyCAKaNQO-WMFMVa4rkjUvyQmSDGTJm48vI",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || "tryagain-5d7c2.firebaseapp.com",
  projectId: env.VITE_FIREBASE_PROJECT_ID || "tryagain-5d7c2",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || "tryagain-5d7c2.firebasestorage.app",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || "243117999813",
  appId: env.VITE_FIREBASE_APP_ID || "1:243117999813:web:dcf0b197eb38c5a01352ac",
};

export const firebaseApp = initializeApp(firebaseConfig);
