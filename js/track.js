/*
 * File: js/track.js
 * Fungsi: Modal + Track (SVG Growing Tree & grid 365 hari per habit berdasarkan tanggal asli)
 * Terhubung ke: index.html, css/track.css, js/config.js, js/main.js
 */

DG.getDayOfYearInfo = function (isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  const now = m
    ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
    : new Date();
  const year = now.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const current = Date.UTC(year, now.getUTCMonth(), now.getUTCDate());
  const dayOfYear = Math.floor((current - start) / 86400000) + 1;
  return { year, dayOfYear };
};

DG.dateIsoFromDayIndex = function (year, dayIndex) {
  const d = new Date(Date.UTC(year, 0, 1 + dayIndex));
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

DG.renderTracker = function () {
  const active = DG.state.habits.filter((h) => !h.hidden);
  const todayIso = (typeof DG.getTodayAucklandKey === 'function')
    ? DG.getTodayAucklandKey()
    : new Date().toISOString().slice(0, 10);
  const { year, dayOfYear } = DG.getDayOfYearInfo(todayIso);

  const completedToday = active.filter((h) => h.count >= h.target).length;
  const totalHistoryDone = active.reduce((sum, h) => {
    const hist = h.history || {};
    return sum + Object.values(hist).filter((v) => v && v.done).length;
  }, 0);
  const leafCount = completedToday * 12 + totalHistoryDone * 4 + active.reduce((s, h) => s + Number(h.streak || 0), 0);

  const svg = document.getElementById('treeSvg');
  let leaves = '';
  for (let i = 0; i < Math.min(leafCount, 95); i++) {
    const angle = (i * 137.5) * Math.PI / 180;
    const rad = Math.sqrt(i) * 7.6;
    const cx = 120 + Math.cos(angle) * rad;
    const cy = 96 + Math.sin(angle) * rad * 0.72;
    const fill = DG.RETRO[i % DG.RETRO.length].hex;
    leaves += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="8" fill="${fill}" opacity="0.88" />`;
  }
  svg.innerHTML = `<rect x="108" y="130" width="24" height="86" rx="8" fill="#8B5A2B" />${leaves}`;
  document.getElementById('treeCounter').textContent = `Day ${dayOfYear} / 365 • ${leafCount} Leaves Grown`;

  document.getElementById('yearGrid').innerHTML = active.map((h) => {
    const hist = h.history || {};
    const cells = Array.from({ length: 365 }, (_, i) => {
      const cellDate = DG.dateIsoFromDayIndex(year, i);
      const isToday = cellDate === todayIso;
      const doneInHistory = Boolean(hist[cellDate] && hist[cellDate].done);
      const doneToday = isToday && Number(h.count || 0) >= Number(h.target || 1);
      const filled = doneInHistory || doneToday;
      return `<div class="hg-cell" title="${cellDate}" style="${filled ? `background:${h.color};border-color:${h.color};` : ''}"></div>`;
    }).join('');
    return `<div class="hg-row"><div class="hg-label">${h.icon} ${h.name}</div><div class="hg-cells">${cells}</div></div>`;
  }).join('');
};

DG.initTracker = function () {
  document.getElementById('trackBtn').onclick = () => {
    DG.renderTracker();
    document.getElementById('trackModal').classList.add('open');
  };
};
