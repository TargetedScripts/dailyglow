/*
 * File: js/main.js
 * Fungsi: Entry point penghubung seluruh modul, auto-rollover tengah malam 24/7
 *         (archive habits ke Track, refresh Reflection & Calendar), serta PWA Service Worker
 * Terhubung ke: index.html dan semua modul js/
 */

DG.getTodayAucklandKey = function () {
  if (typeof DG.getAucklandTodayIso === 'function') {
    return DG.getAucklandTodayIso();
  }
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: DG.TZ || 'Pacific/Auckland',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(new Date());
    const y = parts.find((p) => p.type === 'year')?.value || '';
    const m = parts.find((p) => p.type === 'month')?.value || '';
    const d = parts.find((p) => p.type === 'day')?.value || '';
    return y && m && d ? `${y}-${m}-${d}` : '';
  } catch (e) {
    return new Date().toISOString().slice(0, 10);
  }
};

DG.rolloverToNewDay = function (prevDate, newDate) {
  if (!Array.isArray(DG.state.habits)) return;

  DG.state.habits = DG.state.habits.map((h) => {
    const history = (h.history && typeof h.history === 'object') ? { ...h.history } : {};
    const reachedTarget = Number(h.count || 0) >= Number(h.target || 1);

    if (prevDate) {
      history[prevDate] = {
        count: Number(h.count || 0),
        target: Number(h.target || 1),
        done: reachedTarget
      };
    }

    return {
      ...h,
      history,
      streak: reachedTarget ? Number(h.streak || 0) + 1 : 0,
      count: 0
    };
  });

  DG.state.lastActiveDate = newDate;
  DG.save();
  if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();

  if (typeof DG.renderHabits === 'function') DG.renderHabits();
  if (typeof DG.renderTracker === 'function') DG.renderTracker();
  if (typeof DG.renderReflection === 'function') DG.renderReflection();
  if (typeof DG.initWeather === 'function') DG.initWeather();

  if (typeof DG.fetchCalendarEvents === 'function') {
    DG.fetchCalendarEvents();
  } else if (typeof DG.renderCalendar === 'function') {
    DG.renderCalendar();
  }

  if (typeof DG.updateGreeting === 'function') DG.updateGreeting();
};

DG.checkDateRollover = function () {
  const today = DG.getTodayAucklandKey();
  if (!today) return;

  if (!DG.state.lastActiveDate) {
    DG.state.lastActiveDate = today;
    DG.save();
    return;
  }

  if (DG.state.lastActiveDate !== today) {
    const prevDate = DG.state.lastActiveDate;
    DG.rolloverToNewDay(prevDate, today);
  }
};

DG.enterApp = function () {
  document.getElementById('loginScreen').classList.add('hidden');
  document.getElementById('appScreen').classList.remove('hidden');

  DG.checkDateRollover();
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
    if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();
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
      DG.checkDateRollover();
    }
  }, 1000);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
});
