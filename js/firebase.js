/*
 * File: js/firebase.js
 * Fungsi: Inisialisasi Firebase Auth & Firestore untuk sinkronisasi DailyGlow
 * Terhubung ke: index.html, js/config.js, js/auth.js, js/habits.js, js/reflection.js
 */

DG.FIREBASE_CONFIG = {
  apiKey: "GANTI_DENGAN_API_KEY",
  authDomain: "GANTI_DENGAN_PROJECT_ID.firebaseapp.com",
  projectId: "GANTI_DENGAN_PROJECT_ID",
  storageBucket: "GANTI_DENGAN_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "GANTI_DENGAN_SENDER_ID",
  appId: "GANTI_DENGAN_APP_ID"
};

DG.db = null;
DG.auth = null;

DG.initFirebase = function () {
  if (!window.firebase || DG.FIREBASE_CONFIG.apiKey.startsWith('GANTI_')) {
    console.warn('DailyGlow: Firebase config belum diisi, berjalan dalam mode lokal.');
    return false;
  }
  if (!firebase.apps.length) {
    firebase.initializeApp(DG.FIREBASE_CONFIG);
  }
  DG.auth = firebase.auth();
  DG.db = firebase.firestore();
  return true;
};

// Simpan habits ke Firestore per user (users/{uid}/data/habits)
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
