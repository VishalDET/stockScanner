// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDAPa-YXzRZVdi2P-zSiXm92Mg7dVIlalI",
    authDomain: "inventory-fc763.firebaseapp.com",
    projectId: "inventory-fc763",
    storageBucket: "inventory-fc763.firebasestorage.app",
    messagingSenderId: "260141642846",
    appId: "1:260141642846:web:cc73bdeba66771b562f0cf"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);

export default app;
