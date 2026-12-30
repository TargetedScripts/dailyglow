/*
 * File: js/main.js
 * Fungsi: Entry point penghubung seluruh modul & registrasi PWA Service Worker DailyGlow
 * Terhubung ke: index.html dan semua modul js/
 */

DG.enterApp = function () {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appScreen').classList.remove('hidden');
  DG.updateGreeting();
  DG.initWeather();
  DG.renderReflection();
  DG.initHabits();
  DG.initTracker();

  if (typeof DG.fetchCalendarEvents === 'function') {
    DG.fetchCalendarEvents();
  } else {
    DG.renderCalendar();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  if (typeof DG.initFirebase === 'function') {
    DG.initFirebase();
  }

  const shiftBtn = document.getElementById('shiftBadge');
  shiftBtn.textContent = `● ${DG.SHIFTS[DG.state.shiftIdx]}`;
  shiftBtn.onclick = () => {
    DG.state.shiftIdx = (DG.state.shiftIdx + 1) % DG.SHIFTS.length;
    shiftBtn.textContent = `● ${DG.SHIFTS[DG.state.shiftIdx]}`;
    DG.save();
  };

  document.querySelectorAll('.modal-close').forEach((btn) => {
    btn.onclick = () => document.getElementById(btn.dataset.close).classList.remove('open');
  });

  DG.initAuth(DG.enterApp);
  if (DG.state.user) DG.enterApp();

  setInterval(() => {
    if (DG.state.user) {
      DG.updateClock();
      DG.updateGreeting();
    }
  }, 1000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
});
