/*
 * File: js/reflection.js
 * Fungsi: Tarik & tampilkan Daily Reflection hari ini dari Firestore myifgfpalmy (Pacific/Auckland)
 * Terhubung ke: index.html, js/config.js, js/firebase.js
 */

DG.SAMPLE_REFLECTION = {
  dateKey: '2026-12-31',
  title: 'Finish with Thanksgiving',
  scripture: 'Genesis 50:24',
  reflection: 'Finish the year with thanksgiving and steady faith for the season ahead.',
  pertanyaanRefleksi: 'What is one blessing from this year you are most grateful for today?',
  prayer: 'Lord, thank You for Your faithfulness. Guide my steps into the new year. Amen.'
};

DG.getAucklandTodayIso = function () {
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

DG.formatReflectionDate = function (isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return isoDate || '';
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString('en-NZ', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC'
  });
};

DG.escHtml = function (s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
};

DG.applyReflectionToUI = function (data, sourceLabel) {
  const item = data || DG.SAMPLE_REFLECTION;
  const iso = item.dateKey || item.reflection_date || item.devotion_date || DG.getAucklandTodayIso();

  const titleEl = document.getElementById('refTitle');
  const verseEl = document.getElementById('refVerse') || document.getElementById('refScripture');
  const questionEl = document.getElementById('refQuestion');
  const bodyEl = document.getElementById('refBody');
  const dateEl = document.getElementById('refDate');

  if (dateEl) {
    dateEl.textContent = `${DG.formatReflectionDate(iso)}${sourceLabel ? ` • ${sourceLabel}` : ''}`;
  }
  if (titleEl) {
    titleEl.textContent = item.title || 'Daily Reflection';
  }

  const vRef = String(item.scripture || item.verse || item.verse1Ref || item.ayat1Ref || '').trim();
  const v1Text = String(item.verse1Text || item.ayat1Teks || '').trim();
  const v2Ref = String(item.verse2Ref || item.ayat2Ref || '').trim();
  const v2Text = String(item.verse2Text || item.ayat2Teks || '').trim();
  const yearReading = String(item.annualReading || item.bacaanAlkitab1Tahun || '').trim();
  const reflection = String(item.reflection || '').trim();
  const question = String(item.pertanyaanRefleksi || item.reflectionQuestion || item.reflection_question || '').trim();
  const prayer = String(item.prayer || '').trim();

  if (verseEl) {
    verseEl.textContent = vRef || '—';
  }
  if (questionEl) {
    questionEl.textContent = question || '—';
  }

  if (bodyEl) {
    const parts = [];
    if (!verseEl && vRef) parts.push(`<p><strong>${DG.escHtml(vRef)}</strong></p>`);
    if (v1Text) parts.push(`<p><em>"${DG.escHtml(v1Text)}"</em></p>`);
    if (v2Ref || v2Text) parts.push(`<p><strong>${DG.escHtml(v2Ref)}</strong> ${DG.escHtml(v2Text)}</p>`);
    if (yearReading) parts.push(`<p style="font-size:12px;opacity:0.8;"><strong>1-Year Bible Reading:</strong> ${DG.escHtml(yearReading)}</p>`);
    if (reflection) parts.push(`<p style="white-space:pre-line;">${DG.escHtml(reflection)}</p>`);
    if (!questionEl && question) parts.push(`<p><strong>💭 Reflection:</strong> ${DG.escHtml(question)}</p>`);
    if (prayer) parts.push(`<p><em>🙏 ${DG.escHtml(prayer)}</em></p>`);
    bodyEl.innerHTML = parts.join('');
  }
};

DG.renderReflection = async function () {
  // Tampilkan fallback dulu agar UI tidak kosong saat loading
  DG.applyReflectionToUI(DG.SAMPLE_REFLECTION, '');

  if (!DG.db) return;

  const todayIso = DG.getAucklandTodayIso();
  const collections = ['daily_reflections', 'daily_devotions'];

  for (const colName of collections) {
    try {
      const snap = await DG.db.collection(colName).doc(todayIso).get();
      if (snap.exists) {
        DG.applyReflectionToUI({ id: snap.id, ...snap.data() }, 'Live');
        return;
      }
    } catch (e) {
      console.warn(`DailyGlow: gagal membaca ${colName}/${todayIso}:`, e.message);
    }
  }
};
