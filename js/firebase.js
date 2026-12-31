/*
 * File: js/firebase.js
 * Fungsi: Inisialisasi Firebase Auth & Firestore (myifgfpalmy) untuk sinkronisasi DailyGlow
 * Terhubung ke: index.html, js/config.js, js/auth.js, js/habits.js, js/reflection.js
 */

DG.FIREBASE_CONFIG = {
  apiKey: "AIzaSyDw5SzfnC2aE7e3cvFjbPT4OtxE_-Pw_Fs",
  authDomain: "myifgfpalmy.firebaseapp.com",
  projectId: "myifgfpalmy",
  storageBucket: "myifgfpalmy.firebasestorage.app",
  messagingSenderId: "848090209235",
  appId: "1:848090209235:web:9fd2266a9f08a9e13d6d26",
  measurementId: "G-JK9DNP3KXD"
};

DG.db = null;
DG.auth = null;

DG.initFirebase = function () {
  if (!window.firebase) {
    console.warn('DailyGlow: Firebase SDK belum termuat, berjalan dalam mode lokal.');
    return false;
  }
  if (!firebase.apps.length) {
    firebase.initializeApp(DG.FIREBASE_CONFIG);
  }
  DG.auth = firebase.auth();
  DG.db = firebase.firestore();
  return true;
};

// Simpan habits ke Firestore per user (dailyglow_users/{uid})
DG.syncHabitsToCloud = function () {
  if (!DG.db || !DG.auth || !DG.auth.currentUser) return;
  const uid = DG.auth.currentUser.uid;
  DG.db.collection('dailyglow_users').doc(uid).set({
    habits: DG.state.habits,
    shiftIdx: DG.state.shiftIdx,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true }).catch((e) => console.warn('Sync habits gagal:', e));
};

// Tarik habits dari Firestore saat login
DG.loadHabitsFromCloud = async function () {
  if (!DG.db || !DG.auth || !DG.auth.currentUser) return;
  try {
    const uid = DG.auth.currentUser.uid;
    const snap = await DG.db.collection('dailyglow_users').doc(uid).get();
    if (snap.exists && Array.isArray(snap.data().habits)) {
      DG.state.habits = snap.data().habits;
      if (typeof snap.data().shiftIdx === 'number') {
        DG.state.shiftIdx = snap.data().shiftIdx;
      }
      DG.save();
    }
  } catch (e) {
    console.warn('Load habits dari cloud gagal:', e);
  }
};

// Jalankan inisialisasi otomatis saat file dimuat
DG.initFirebase();
