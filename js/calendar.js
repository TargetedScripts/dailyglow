/*
 * File: js/calendar.js
 * Fungsi: Render blok Google Calendar (tarik data live dari Google Apps Script)
 * Terhubung ke: index.html, css/calendar.css, js/config.js
 */

DG.CALENDAR_API_URL = 'https://script.google.com/macros/s/AKfycbw9EvdoA7lsfpAGTx-Rh_5KjpF0RykbXILd3Lwx6EbnjEVp3nJZ62eZiPZJkfy2-_15Cg/exec';

DG.SAMPLE_EVENTS = [
  { title: 'Morning Walk', date: '31 Dec 2026', time: '10:30 AM – 11:30 AM', tag: 'Today', color: '#F5A962' },
  { title: "New Year's Eve Dinner", date: '31 Dec 2026', time: '07:00 PM – 10:00 PM', tag: 'Tonight', color: '#F37348' },
  { title: 'Rest Day / Family', date: '01 Jan 2027', time: 'All Day', tag: 'Tomorrow', color: '#007D92' }
];

DG.renderCalendar = function (events) {
  const list = events || DG.SAMPLE_EVENTS;
  if (DG.state.user) {
    document.getElementById('calSubtitle').textContent = `${DG.state.user.name}'s agenda • dd mmm yyyy`;
  }
  if (!list.length) {
    document.getElementById('calendarList').innerHTML = `<div class="cal-row"><div class="cal-time">Tidak ada agenda dalam 3 hari ke depan.</div></div>`;
    return;
  }
  document.getElementById('calendarList').innerHTML = list.map((e) => `
    <div class="cal-row">
      <div class="cal-left">
        <span class="cal-bar" style="background:${e.color};"></span>
        <div>
          <div class="cal-title">${e.title}</div>
          <div class="cal-time">${e.date} • ${e.time}</div>
        </div>
      </div>
      <span class="cal-tag">${e.tag}</span>
    </div>`).join('');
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
