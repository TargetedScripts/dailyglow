/*
 * File: js/track.js
 * Fungsi: Render Pohon Habit di Dashboard Utama & Modal + Track (SVG Growing Tree + Daun Rontok)
 *         serta grid 365 hari per habit berdasarkan tanggal asli Pacific/Auckland
 * Terhubung ke: index.html, css/track.css, js/config.js, js/habits.js, js/main.js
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

DG.buildTreeSvgContent = function (grownColors, fallenColors) {
  const ground = `
    <ellipse cx="120" cy="196" rx="92" ry="10" fill="rgba(139,90,43,0.16)" />
  `;
  const trunk = `
    <rect x="110" y="118" width="20" height="78" rx="8" fill="#8B5A2B" />
    <path d="M114 134 L86 104 M126 128 L156 98 M120 120 L120 82" stroke="#8B5A2B" stroke-width="6" stroke-linecap="round" fill="none" />
  `;

  let leaves = '';
  const maxShownGrown = Math.min(grownColors.length, 160);
  const stepGrown = grownColors.length > maxShownGrown ? grownColors.length / maxShownGrown : 1;
  for (let i = 0; i < maxShownGrown; i++) {
    const color = grownColors[Math.floor(i * stepGrown)];
    const angle = (i * 137.508) * Math.PI / 180;
    const rad = Math.sqrt(i + 1) * 6.4;
    const cx = 120 + Math.cos(angle) * rad;
    const cy = 86 + Math.sin(angle) * rad * 0.68;
    leaves += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="6.8" fill="${color}" opacity="0.9" />`;
  }

  let fallen = '';
  const maxShownFallen = Math.min(fallenColors.length, 48);
  const stepFallen = fallenColors.length > maxShownFallen ? fallenColors.length / maxShownFallen : 1;
  for (let i = 0; i < maxShownFallen; i++) {
    const color = fallenColors[Math.floor(i * stepFallen)];
    const spread = ((i * 53) % 156) - 78;
    const fx = 120 + spread;
    const fy = 191 + ((i * 17) % 11);
    const rot = ((i * 37) % 160) - 80;
    fallen += `<ellipse cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" rx="5.5" ry="2.8" transform="rotate(${rot} ${fx.toFixed(1)} ${fy.toFixed(1)})" fill="${color}" opacity="0.82" />`;
  }

  return ground + trunk + leaves + fallen;
};

DG.renderTracker = function () {
  const active = DG.state.habits.filter((h) => !h.hidden);
  const todayIso = (typeof DG.getTodayAucklandKey === 'function')
    ? DG.getTodayAucklandKey()
    : new Date().toISOString().slice(0, 10);
  const { year, dayOfYear } = DG.getDayOfYearInfo(todayIso);

  const grownColors = [];
  const fallenColors = [];

  active.forEach((h) => {
    const hist = h.history || {};
    Object.keys(hist).forEach((dateKey) => {
      if (hist[dateKey] && hist[dateKey].done) {
        grownColors.push(h.color || '#007D92');
      } else {
        fallenColors.push(h.color || '#F37950');
      }
    });
    if (Number(h.count || 0) >= Number(h.target || 1)) {
      grownColors.push(h.color || '#007D92');
    }
  });

  const treeMarkup = DG.buildTreeSvgContent(grownColors, fallenColors);
  const mainSvg = document.getElementById('mainTreeSvg');
  const modalSvg = document.getElementById('treeSvg');
  if (mainSvg) mainSvg.innerHTML = treeMarkup;
  if (modalSvg) modalSvg.innerHTML = treeMarkup;

  const mainCounter = document.getElementById('mainTreeCounter');
  const modalCounter = document.getElementById('treeCounter');
  const legend = document.getElementById('mainTreeLegend');
  const summaryText = `Day ${dayOfYear} / 365 • ${grownColors.length} Grown`;
  if (mainCounter) mainCounter.textContent = summaryText;
  if (modalCounter) modalCounter.textContent = `${summaryText} • ${fallenColors.length} Fallen`;
  if (legend) {
    legend.textContent = fallenColors.length > 0
      ? `${fallenColors.length} missed habit leaf${fallenColors.length > 1 ? 's' : ''} on the ground`
      : 'No missed leaves — keep going!';
  }

  const gridEl = document.getElementById('yearGrid');
  if (gridEl) {
    gridEl.innerHTML = active.map((h) => {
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
  }
};

DG.initTracker = function () {
  const openTrack = () => {
    DG.renderTracker();
    document.getElementById('trackModal').classList.add('open');
  };

  const trackBtn = document.getElementById('trackBtn');
  const mainTreeCard = document.getElementById('mainTreeCard');
  if (trackBtn) trackBtn.onclick = openTrack;
  if (mainTreeCard) mainTreeCard.onclick = openTrack;

  DG.renderTracker();
};
