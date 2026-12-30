/*
 * File: js/calendar.js
 * Fungsi: Render blok Google Calendar (format tanggal dd mmm yyyy) DailyGlow
 * Terhubung ke: index.html, css/calendar.css, js/config.js
 */

DG.SAMPLE_EVENTS = [
  { title: 'Morning Walk', date: '31 Dec 2026', time: '10:30 AM – 11:30 AM', tag: 'Soon', color: '#F5A962' },
  { title: "New Year's Eve Dinner", date: '31 Dec 2026', time: '07:00 PM – 10:00 PM', tag: 'Tonight', color: '#F37348' },
  { title: 'Rest Day / Family', date: '01 Jan 2027', time: 'All Day', tag: 'Tomorrow', color: '#007D92' }
];

DG.renderCalendar = function (events) {
  const list = events || DG.SAMPLE_EVENTS;
  if (DG.state.user) {
    document.getElementById('calSubtitle').textContent = `${DG.state.user.name}'s agenda • dd mmm yyyy`;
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
