import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAxj-0Hu-SaS13MwhDhxknviQxcgAxLTSk",
  authDomain: "quan-ly-tro-8cb03.firebaseapp.com",
  projectId: "quan-ly-tro-8cb03",
  storageBucket: "quan-ly-tro-8cb03.firebasestorage.app",
  messagingSenderId: "58323843271",
  appId: "1:58323843271:web:c9489d5c0f16d82a3c26e2",
  measurementId: "G-S5QBWVCWHS"
};

// Initialize Firebase
export const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
export const db = getFirestore(app);