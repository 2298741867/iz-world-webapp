import { initializeApp } from "firebase/app";

const firebaseConfig = {
  apiKey: "AIzaSyCAKaNQO-WMFMVa4rkjUvyQmSDGTJm48vI",
  authDomain: "gen-lang-client-0883918808.firebaseapp.com",
  projectId: "gen-lang-client-0883918808",
  storageBucket: "gen-lang-client-0883918808.firebasestorage.app",
  messagingSenderId: "243117999813",
  appId: "1:243117999813:web:dcf0b197eb38c5a01352ac",
};

export const firebaseApp = initializeApp(firebaseConfig);

const planningWithAiFirebaseConfig = {
  apiKey: "AIzaSyAAIoqY1xOAD64T4gFPu6syTrSEAnWyTuo",
  authDomain: "planning-with-ai-71c8c.firebaseapp.com",
  projectId: "planning-with-ai-71c8c",
  storageBucket: "planning-with-ai-71c8c.firebasestorage.app",
  messagingSenderId: "454915469271",
  appId: "1:454915469271:web:e6790a6585d8eef222a592",
};

export const planningWithAiApp = initializeApp(
  planningWithAiFirebaseConfig,
  "planning-with-ai"
);
