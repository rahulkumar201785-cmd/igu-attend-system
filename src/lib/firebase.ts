import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDuDkZgR1v-fwId-o0nQlDOytkqCC7BqPo",
  authDomain: "igu-attendance.firebaseapp.com",
  projectId: "igu-attendance",
  storageBucket: "igu-attendance.firebasestorage.app",
  messagingSenderId: "83700642308",
  appId: "1:83700642308:web:e75a0ae213be78f285fb51",
};

let _app: FirebaseApp | null = null;
let _auth: Auth | null = null;
let _db: Firestore | null = null;

export function getFirebase() {
  if (!_app) {
    _app = getApps().length ? getApps()[0]! : initializeApp(firebaseConfig);
    _auth = getAuth(_app);
    _db = getFirestore(_app);
    // Analytics is browser-only and optional
    if (typeof window !== "undefined") {
      import("firebase/analytics")
        .then(({ getAnalytics, isSupported }) =>
          isSupported().then((ok) => {
            if (ok) getAnalytics(_app!);
          }),
        )
        .catch(() => {});
    }
  }
  return { app: _app!, auth: _auth!, db: _db! };
}

export const auth = (): Auth => getFirebase().auth;
export const db = (): Firestore => getFirebase().db;