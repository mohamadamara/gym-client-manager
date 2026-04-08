import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyBWLjKaAKw2rWQT-R5VYONWExxQ51D8YMs",
  authDomain: "client-tracker-app-18285.firebaseapp.com",
  projectId: "client-tracker-app-18285",
  storageBucket: "client-tracker-app-18285.firebasestorage.app",
  messagingSenderId: "198263588399",
  appId: "1:198263588399:web:840f2ad98f8110fff168da",
  measurementId: "G-Y8GQ71X0DZ"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);