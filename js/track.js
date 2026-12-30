/*
 * File: js/track.js
 * Fungsi: Modal + Track (SVG Growing Tree & grid 365 hari per habit) DailyGlow
 * Terhubung ke: index.html, css/track.css, js/config.js
 */

DG.renderTracker = function () {
  const active = DG.state.habits.filter((h) => !h.hidden);
  const completed = active.filter((h) => h.count >= h.target).length;
  const leafCount = completed * 12 + active.reduce((s, h) => s + h.streak, 0);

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
  document.getElementById('treeCounter').textContent = `Day 1 / 365 • ${leafCount} Leaves Grown`;

  document.getElementById('yearGrid').innerHTML = active.map((h) => {
    const cells = Array.from({ length: 365 }, (_, i) => {
      const filled = i < h.streak || (i === 364 && h.count >= h.target);
      return `<div class="hg-cell" style="${filled ? `background:${h.color};border-color:${h.color};` : ''}"></div>`;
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
