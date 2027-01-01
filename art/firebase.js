export { initializeApp } from 'firebase/app';
export { getAuth, signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
export { getFirestore, doc, collection, getDoc, getDocs, setDoc, updateDoc, deleteDoc, onSnapshot, query, where, runTransaction, serverTimestamp } from 'firebase/firestore';
export { default as qrcode } from 'qrcode-generator';
