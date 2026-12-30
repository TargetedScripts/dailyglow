/*
 * File: js/auth.js
 * Fungsi: Login Gate (Firebase Google Sign-In + fallback lokal), Sign Out & greeting dinamis DailyGlow
 * Terhubung ke: index.html, css/login.css, css/header.css, js/config.js, js/firebase.js
 */

DG.COMPLIMENTS = {
  gentleman: ['handsome', 'superstar', 'champion', 'sharp-looking'],
  lady: ['beautiful', 'radiant', 'lovely', 'wonderful'],
  neutral: ['awesome', 'rockstar', 'sunshine', 'brilliant']
};

DG.QUOTES = {
  morning: ['Hope you have a wonderful morning.', 'Fresh start, steady pace today.'],
  afternoon: ['Keep the momentum going smoothly.', 'Small steps still move you forward.'],
  evening: ['Time to wind down and appreciate your progress.', 'Peaceful evening to you.'],
  night: ['Rest well. Tomorrow is a new canvas.']
};

DG.getPeriod = function (hr) {
  if (hr >= 5 && hr < 12) return 'morning';
  if (hr >= 12 && hr < 17) return 'afternoon';
  if (hr >= 17 && hr < 21) return 'evening';
  return 'night';
};

DG.updateGreeting = function () {
  if (!DG.state.user) return;
  const hr = Number(new Intl.DateTimeFormat('en-GB', {
    timeZone: DG.TZ,
    hour: '2-digit',
    hour12: false
  }).format(new Date()));

  const period = DG.getPeriod(hr);
  const label = {
    morning: 'Good morning',
    afternoon: 'Good afternoon',
    evening: 'Good evening',
    night: 'Good night'
  }[period];

  const compList = DG.COMPLIMENTS[DG.state.user.style || 'neutral'];
  const comp = compList[DG.state.complimentIdx % compList.length];
  const qList = DG.QUOTES[period];

  document.getElementById('greetingText').textContent = `${label}, ${comp} ${DG.state.user.name}`;
  document.getElementById('motivationText').textContent = qList[DG.state.quoteIdx % qList.length];
};

DG.initAuth = function (onLoginSuccess) {
  document.querySelectorAll('#stylePicker .style-btn').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#stylePicker .style-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      DG.state.selectedStyle = btn.dataset.style;
    };
  });

  document.getElementById('googleLoginBtn').onclick = async () => {
    const fallbackName = document.getElementById('loginName').value.trim() || 'Tedy';
    const style = DG.state.selectedStyle || 'gentleman';

    // Gunakan Firebase Google Sign-In jika sudah dikonfigurasi
    if (DG.auth && window.firebase && firebase.auth.GoogleAuthProvider) {
      try {
        const provider = new firebase.auth.GoogleAuthProvider();
        const result = await DG.auth.signInWithPopup(provider);
        const u = result.user;
        const firstName = (u.displayName || fallbackName).split(' ')[0];

        DG.state.user = {
          uid: u.uid,
          email: u.email,
          name: document.getElementById('loginName').value.trim() || firstName,
          style
        };
        if (typeof DG.loadHabitsFromCloud === 'function') {
          await DG.loadHabitsFromCloud();
        }
        DG.save();
        onLoginSuccess();
        return;
      } catch (e) {
        console.warn('Google Sign-In dibatalkan/gagal, fallback lokal:', e.message);
      }
    }

    // Fallback mode lokal (jika Firebase belum diisi atau popup ditutup)
    DG.state.user = { name: fallbackName, style };
    DG.save();
    onLoginSuccess();
  };

  document.getElementById('logoutBtn').onclick = async () => {
    if (DG.auth && DG.auth.currentUser) {
      try {
        await DG.auth.signOut();
      } catch (e) {
        console.warn('Sign out Firebase gagal:', e);
      }
    }
    DG.state.user = null;
    localStorage.removeItem('dg_user');
    document.getElementById('appScreen').classList.add('hidden');
    document.getElementById('loginScreen').classList.remove('hidden');
  };

  document.getElementById('refreshQuoteBtn').onclick = () => {
    DG.state.complimentIdx++;
    DG.state.quoteIdx++;
    DG.updateGreeting();
  };
};
