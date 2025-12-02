// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDg9LdBKNdgQsllJmdtmoUVI0rh3kVikv8",
  authDomain: "snowdrop-anonymous.firebaseapp.com",
  projectId: "snowdrop-anonymous",
  storageBucket: "snowdrop-anonymous.firebasestorage.app",
  messagingSenderId: "337846550286",
  appId: "1:337846550286:web:02f75ba9192fed9ed7215f",
  measurementId: "G-FT12GMGP8Y"
};
// Initialize Firebase
let app, db, auth;

try {
  app = firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
  auth = firebase.auth();
  
  console.log("Firebase initialized successfully");
} catch (error) {
  console.error("Firebase initialization error:", error);
}

// Create timestamp function
const getTimestamp = () => {
  if (firebase && firebase.firestore && firebase.firestore.FieldValue) {
    return firebase.firestore.FieldValue.serverTimestamp();
  }
  return new Date(); // Fallback
};

// Enable offline persistence with error handling
if (db) {
  db.enablePersistence()
    .catch((err) => {
      console.log("Firebase persistence error:", err.code);
    });
}

// Export Firebase services
window.firebase = firebase;
window.db = db;
window.auth = auth;
window.getTimestamp = getTimestamp;