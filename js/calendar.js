/*
 * File: js/calendar.js
 * Fungsi: Render blok Google Calendar (My Calendar, DHB, Family dengan warna asli)
 *         HANYA menampilkan agenda hari ini (Today) dari Google Apps Script
 * Terhubung ke: index.html, css/calendar.css, js/config.js
 */

DG.CALENDAR_API_URL = 'https://script.google.com/macros/s/AKfycbw9EvdoA7lsfpAGTx-Rh_5KjpF0RykbXILd3Lwx6EbnjEVp3nJZ62eZiPZJkfy2-_15Cg/exec';

DG.SAMPLE_EVENTS = [
  { title: 'Morning Walk', date: '01 Jan 2027', time: '10:30 AM – 11:30 AM', tag: 'Today', calendarName: 'My Calendar', color: '#F5A962' },
  { title: 'Rest Day / Family', date: '01 Jan 2027', time: 'All Day', tag: 'Today', calendarName: 'Family', color: '#007D92' }
];

DG.renderCalendar = function (events) {
  const rawList = events || DG.SAMPLE_EVENTS;
  // Filter: HANYA tampilkan agenda untuk hari ini (Today)
  const list = rawList.filter((e) => e.tag === 'Today');

  const sub = document.getElementById('calSubtitle');
  if (sub && DG.state.user) {
    sub.textContent = `${DG.state.user.name}'s agenda • Today`;
  }

  const container = document.getElementById('calendarList');
  if (!container) return;

  if (!list.length) {
    container.innerHTML = `<div class="cal-row"><div class="cal-time">Tidak ada agenda hari ini.</div></div>`;
    return;
  }

  container.innerHTML = list.map((e) => {
    const color = e.color || '#007D92';
    const calLabel = e.calendarName
      ? `<span style="font-size:9.5px;font-weight:800;color:${color};border:1px solid ${color};padding:1px 6px;border-radius:999px;margin-left:6px;">${e.calendarName}</span>`
      : '';
    return `
      <div class="cal-row">
        <div class="cal-left">
          <span class="cal-bar" style="background:${color};"></span>
          <div>
            <div class="cal-title">${e.title}${calLabel}</div>
            <div class="cal-time">${e.date} • ${e.time}</div>
          </div>
        </div>
        <span class="cal-tag">${e.tag}</span>
      </div>`;
  }).join('');
};

DG.fetchCalendarEvents = function () {
  if (!DG.CALENDAR_API_URL || DG.CALENDAR_API_URL.startsWith('GANTI_')) {
    DG.renderCalendar(DG.SAMPLE_EVENTS);
    return;
  }
  fetch(DG.CALENDAR_API_URL)
    .then((r) => r.json())
    .then((data) => {
      if (data && data.ok && Array.isArray(data.events)) {
        DG.renderCalendar(data.events);
        const badge = document.querySelector('.sync-badge');
        if (badge) badge.textContent = '● SYNCED LIVE';
      } else {
        DG.renderCalendar(DG.SAMPLE_EVENTS);
      }
    })
    .catch(() => DG.renderCalendar(DG.SAMPLE_EVENTS));
};
