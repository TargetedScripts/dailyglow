/*
 * File: js/habits.js
 * Fungsi: Render Daily Habits (dengan dukungan Cover Buku 1/2 kanan), animasi gelombang air SVG,
 *         modal Manage/Delete/Add Habit + Upload Cover (auto-compress), sinkron Cloud Firestore,
 *         dan tombol Reset 2027 satu kali pakai
 * Terhubung ke: index.html, css/habits.css, js/config.js, js/firebase.js, js/track.js
 */

DG.RESET_2027_KEY = 'dg_reset_2027_done';

DG.applyReset2027ButtonState = function () {
  const btn = document.getElementById('reset2027Btn');
  if (!btn) return;
  const done = Boolean(localStorage.getItem(DG.RESET_2027_KEY) === '1' || DG.state.reset2027Done);
  if (done) {
    btn.disabled = true;
    btn.classList.add('hidden');
    btn.style.display = 'none';
  }
};

DG.resetHabitsFor2027 = function () {
  const btn = document.getElementById('reset2027Btn');
  if (localStorage.getItem(DG.RESET_2027_KEY) === '1' || DG.state.reset2027Done) {
    DG.applyReset2027ButtonState();
    return;
  }

  const ok = window.confirm(
    'Reset all habit counts, streaks, and 1-year history to start fresh from Day 1 (01/01/2027)? Your habit list will remain intact. This button will disappear after reset.'
  );
  if (!ok) return;

  if (btn) btn.disabled = true;

  DG.state.habits = DG.state.habits.map((h) => ({
    ...h,
    count: 0,
    done: 0,
    streak: 0,
    history: {}
  }));
  DG.state.yearLog = {};
  DG.state.reset2027Done = true;
  localStorage.setItem(DG.RESET_2027_KEY, '1');

  DG.save();
  if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();
  DG.renderHabits();
  if (typeof DG.renderTracker === 'function') DG.renderTracker();
  DG.applyReset2027ButtonState();
};

// Kompres gambar cover agar ringan di localStorage & aman untuk batas dokumen Firestore
DG.compressCoverImage = function (file, callback) {
  const reader = new FileReader();
  reader.onload = (ev) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 280;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
      callback(dataUrl);
    };
    img.src = ev.target.result;
  };
  reader.readAsDataURL(file);
};

DG.triggerCoverUpload = function (id) {
  let input = document.getElementById('dgCoverFileInput');
  if (!input) {
    input = document.createElement('input');
    input.id = 'dgCoverFileInput';
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    document.body.appendChild(input);
  }
  input.value = '';
  input.onchange = () => {
    const file = input.files && input.files[0];
    if (!file) return;
    DG.compressCoverImage(file, (dataUrl) => {
      const h = DG.state.habits.find((x) => x.id === id);
      if (!h) return;
      h.coverUrl = dataUrl;
      DG.save();
      if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();
      DG.renderHabits();
      DG.renderManageList();
    });
  };
  input.click();
};

DG.removeHabitCover = function (id) {
  const h = DG.state.habits.find((x) => x.id === id);
  if (!h) return;
  delete h.coverUrl;
  DG.save();
  if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();
  DG.renderHabits();
  DG.renderManageList();
};

DG.renderHabits = function () {
  const visible = DG.state.habits.filter((h) => !h.hidden);
  const doneCount = visible.filter((h) => h.count >= h.target).length;
  document.getElementById('progressPill').textContent = `● ${doneCount}/${visible.length} Done`;

  document.getElementById('habitsGrid').innerHTML = visible.map((h) => {
    const done = h.count >= h.target;
    const pct = Math.min(100, Math.round((h.count / h.target) * 100));

    if (h.isWave) {
      const darkText = pct >= 48;
      const textCol = darkText ? '#FFFFFF' : 'var(--teal-dark)';
      const badgeBg = darkText ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.75)';
      return `
        <div class="wave-tile" onclick="DG.updateHabit('${h.id}', 1, event)">
          <div class="wave-fill" style="height:${pct}%;">
            <svg class="wave-svg" viewBox="0 0 1200 40" preserveAspectRatio="none">
              <path d="M0,20 Q150,0 300,20 T600,20 T900,20 T1200,20 L1200,40 L0,40 Z" fill="#0E9BB3"/>
            </svg>
          </div>
          <div class="habit-top wave-z">
            <div class="habit-icon" style="background:${badgeBg};">${h.icon}</div>
            <span class="streak" style="background:${badgeBg};color:${textCol};">🔥 ${h.streak}d</span>
          </div>
          <div class="habit-name wave-z" style="color:${textCol};">${h.name}</div>
          <div class="habit-ctrl wave-z">
            <button class="c-btn" style="background:${badgeBg};color:${textCol};" onclick="DG.updateHabit('${h.id}', -1, event)">−</button>
            <span class="habit-count" style="color:${textCol};">${done ? '✓ ' : ''}${h.count}/${h.target}</span>
            <button class="c-btn" style="background:${done ? '#FFFFFF' : '#007D92'};color:${done ? '#007D92' : '#FFFFFF'};" onclick="DG.updateHabit('${h.id}', 1, event)">+</button>
          </div>
        </div>`;
    }

    // Jika habit memiliki coverUrl (misal "Read 20 Pages"), tampilkan split 1/2 kiri kontrol + 1/2 kanan cover buku
    if (h.coverUrl) {
      return `
        <div class="habit-tile" style="background:${done ? h.color : 'var(--surface)'};border-color:${done ? h.color : 'var(--border)'};color:${done ? '#FFFFFF' : 'var(--teal-dark)'};display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:stretch;padding:10px;">
          <div style="display:flex;flex-direction:column;justify-content:space-between;min-width:0;">
            <div class="habit-top" style="margin-bottom:4px;">
              <div class="habit-icon" style="background:${done ? 'rgba(255,255,255,0.22)' : h.soft};">${h.icon}</div>
              <span class="streak" style="background:${done ? 'rgba(255,255,255,0.22)' : 'var(--cream-soft)'};color:${done ? '#FFFFFF' : 'var(--teal-dark)'};">🔥 ${h.streak}d</span>
            </div>
            <div class="habit-name" style="margin:4px 0;font-size:13px;line-height:1.2;">${h.name}</div>
            <div class="habit-ctrl" style="gap:4px;">
              <button class="c-btn" style="background:${done ? 'rgba(255,255,255,0.25)' : 'var(--cream-soft)'};color:${done ? '#FFFFFF' : 'var(--teal-dark)'};" onclick="DG.updateHabit('${h.id}', -1, event)">−</button>
              <span class="habit-count" style="font-size:12px;">${done ? '✓ ' : ''}${h.count}/${h.target}</span>
              <button class="c-btn" style="background:${done ? '#FFFFFF' : h.color};color:${done ? h.color : '#FFFFFF'};" onclick="DG.updateHabit('${h.id}', 1, event)">+</button>
            </div>
          </div>
          <div style="border-radius:10px;overflow:hidden;background:rgba(0,0,0,0.06);display:flex;align-items:center;justify-content:center;min-height:96px;box-shadow:0 4px 10px rgba(0,0,0,0.14);">
            <img src="${h.coverUrl}" alt="${h.name}" style="width:100%;height:100%;object-fit:cover;display:block;" />
          </div>
        </div>`;
    }

    return `
      <div class="habit-tile" style="background:${done ? h.color : 'var(--surface)'};border-color:${done ? h.color : 'var(--border)'};color:${done ? '#FFFFFF' : 'var(--teal-dark)'};">
        <div class="habit-top">
          <div class="habit-icon" style="background:${done ? 'rgba(255,255,255,0.22)' : h.soft};">${h.icon}</div>
          <span class="streak" style="background:${done ? 'rgba(255,255,255,0.22)' : 'var(--cream-soft)'};color:${done ? '#FFFFFF' : 'var(--teal-dark)'};">🔥 ${h.streak}d</span>
        </div>
        <div class="habit-name">${h.name}</div>
        <div class="habit-ctrl">
          <button class="c-btn" style="background:${done ? 'rgba(255,255,255,0.25)' : 'var(--cream-soft)'};color:${done ? '#FFFFFF' : 'var(--teal-dark)'};" onclick="DG.updateHabit('${h.id}', -1, event)">−</button>
          <span class="habit-count">${done ? '✓ ' : ''}${h.count}/${h.target}</span>
          <button class="c-btn" style="background:${done ? '#FFFFFF' : h.color};color:${done ? h.color : '#FFFFFF'};" onclick="DG.updateHabit('${h.id}', 1, event)">+</button>
        </div>
      </div>`;
  }).join('');
};

DG.updateHabit = function (id, delta, ev) {
  if (ev) ev.stopPropagation();
  const h = DG.state.habits.find((x) => x.id === id);
  if (!h) return;
  h.count = Math.max(0, Math.min(h.target, h.count + delta));
  DG.save();
  if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();
  DG.renderHabits();
  if (typeof DG.renderTracker === 'function') DG.renderTracker();
};

DG.renderManageList = function () {
  document.getElementById('manageList').innerHTML = DG.state.habits.map((h) => `
    <div class="manage-row">
      <div class="manage-left">
        ${h.coverUrl
          ? `<img src="${h.coverUrl}" alt="" style="width:28px;height:38px;border-radius:5px;object-fit:cover;box-shadow:0 2px 5px rgba(0,0,0,0.15);" />`
          : `<span style="font-size:20px;">${h.icon}</span>`}
        <div>
          <div style="font-size:13px;font-weight:800;">${h.name}</div>
          <div style="font-size:11px;color:var(--teal);">Target: ${h.target}/day • ${h.hidden ? 'Hidden' : 'Visible'}</div>
        </div>
      </div>
      <div class="manage-actions">
        <button type="button" class="pill" onclick="DG.triggerCoverUpload('${h.id}')" title="Upload book/habit cover">${h.coverUrl ? 'Change Cover' : '📷 Cover'}</button>
        ${h.coverUrl ? `<button type="button" class="pill" onclick="DG.removeHabitCover('${h.id}')" title="Remove cover">✕</button>` : ''}
        <button type="button" class="pill" onclick="DG.toggleHabit('${h.id}')">${h.hidden ? 'Show' : 'Hide'}</button>
        <button type="button" class="del-btn" onclick="DG.deleteHabit('${h.id}')">Delete</button>
      </div>
    </div>`).join('');
};

DG.toggleHabit = function (id) {
  const h = DG.state.habits.find((x) => x.id === id);
  if (!h) return;
  h.hidden = !h.hidden;
  DG.save();
  if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();
  DG.renderHabits();
  DG.renderManageList();
};

DG.deleteHabit = function (id) {
  DG.state.habits = DG.state.habits.filter((x) => x.id !== id);
  DG.save();
  if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();
  DG.renderHabits();
  DG.renderManageList();
};

DG.initHabits = function () {
  document.getElementById('iconPicker').innerHTML = DG.ICONS.map((ic, i) =>
    `<button type="button" class="pick-icon ${i === 0 ? 'pick-active' : ''}" data-ic="${ic}">${ic}</button>`
  ).join('');
  document.getElementById('colorPicker').innerHTML = DG.RETRO.map((c, i) =>
    `<button type="button" class="pick-color ${i === 0 ? 'pick-active' : ''}" style="background:${c.hex};" data-hex="${c.hex}" data-soft="${c.soft}"></button>`
  ).join('');

  document.querySelectorAll('.pick-icon').forEach((btn) => {
    btn.onclick = () => {
      DG.state.selectedIcon = btn.dataset.ic;
      document.querySelectorAll('.pick-icon').forEach((b) => b.classList.remove('pick-active'));
      btn.classList.add('pick-active');
    };
  });
  document.querySelectorAll('.pick-color').forEach((btn) => {
    btn.onclick = () => {
      DG.state.selectedColor = { hex: btn.dataset.hex, soft: btn.dataset.soft };
      document.querySelectorAll('.pick-color').forEach((b) => b.classList.remove('pick-active'));
      btn.classList.add('pick-active');
    };
  });

  document.getElementById('addHabitBtn').onclick = () => {
    DG.renderManageList();
    document.getElementById('habitsModal').classList.add('open');
  };

  const resetBtn = document.getElementById('reset2027Btn');
  if (resetBtn) {
    resetBtn.onclick = () => DG.resetHabitsFor2027();
  }
  DG.applyReset2027ButtonState();

  document.querySelectorAll('#habitsModal .tab-btn').forEach((btn) => {
    btn.onclick = () => {
      document.querySelectorAll('#habitsModal .tab-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const isAdd = btn.dataset.tab === 'add';
      document.getElementById('tabManage').classList.toggle('hidden', isAdd);
      document.getElementById('tabAdd').classList.toggle('hidden', !isAdd);
    };
  });

  document.getElementById('addHabitForm').onsubmit = (e) => {
    e.preventDefault();
    DG.state.habits.push({
      id: 'h_' + Date.now(),
      name: document.getElementById('habitNameInput').value.trim(),
      icon: DG.state.selectedIcon,
      count: 0,
      target: Math.max(1, Number(document.getElementById('habitTargetInput').value || 1)),
      streak: 0,
      color: DG.state.selectedColor.hex,
      soft: DG.state.selectedColor.soft,
      isWave: false,
      hidden: false
    });
    DG.save();
    if (typeof DG.syncHabitsToCloud === 'function') DG.syncHabitsToCloud();
    DG.renderHabits();
    DG.renderManageList();
    e.target.reset();
    document.querySelector('#habitsModal .tab-btn[data-tab="manage"]').click();
  };

  DG.renderHabits();
};
