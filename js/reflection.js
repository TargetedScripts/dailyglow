/*
 * File: js/reflection.js
 * Fungsi: Tarik Daily Reflection hari ini dari Firestore myifgfpalmy (Pacific/Auckland)
 *         dan ambil teks ayat lengkap (Scripture) dari internet via bible-api.com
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

// Ubah nama kitab Indonesia yang umum -> Inggris agar cocok dengan bible-api.com
DG.normalizeBibleRefForApi = function (ref) {
  let clean = String(ref || '').trim();
  const map = {
    'kejadian': 'Genesis', 'kej': 'Genesis',
    'keluaran': 'Exodus', 'kel': 'Exodus',
    'imamat': 'Leviticus', 'bilangan': 'Numbers', 'ulangan': 'Deuteronomy',
    'yosua': 'Joshua', 'hakim-hakim': 'Judges', 'rut': 'Ruth',
    '1 samuel': '1 Samuel', '2 samuel': '2 Samuel',
    '1 raja-raja': '1 Kings', '2 raja-raja': '2 Kings',
    '1 tawarikh': '1 Chronicles', '2 tawarikh': '2 Chronicles',
    'ezra': 'Ezra', 'nehemia': 'Nehemiah', 'ester': 'Esther', 'ayub': 'Job',
    'mazmur': 'Psalms', 'mzm': 'Psalms',
    'amsal': 'Proverbs', 'pengkhotbah': 'Ecclesiastes', 'kidung agung': 'Song of Solomon',
    'yesaya': 'Isaiah', 'yeremia': 'Jeremiah', 'ratapan': 'Lamentations',
    'yehezkiel': 'Ezekiel', 'daniel': 'Daniel',
    'matius': 'Matthew', 'mat': 'Matthew',
    'markus': 'Mark', 'lukas': 'Luke', 'yohanes': 'John', 'yoh': 'John',
    'kisah para rasul': 'Acts', 'kis': 'Acts',
    'roma': 'Romans', '1 korintus': '1 Corinthians', '2 korintus': '2 Corinthians',
    'galatia': 'Galatians', 'efesus': 'Ephesians', 'filipi': 'Philippians', 'kolose': 'Colossians',
    '1 tesalonika': '1 Thessalonians', '2 tesalonika': '2 Thessalonians',
    '1 timotius': '1 Timothy', '2 timotius': '2 Timothy', 'titus': 'Titus', 'filemon': 'Philemon',
    'ibrani': 'Hebrews', 'yakobus': 'James', '1 petrus': '1 Peter', '2 petrus': '2 Peter',
    '1 yohanes': '1 John', '2 yohanes': '2 John', '3 yohanes': '3 John',
    'yudas': 'Jude', 'wahyu': 'Revelation'
  };
  const lower = clean.toLowerCase();
  for (const idName of Object.keys(map)) {
    if (lower.startsWith(idName + ' ')) {
      clean = map[idName] + clean.slice(idName.length);
      break;
    }
  }
  return clean.replace(/\s+/g, ' ').replace(/[–—]/g, '-');
};

DG.fetchVerseFromInternet = async function (verseRef) {
  const normalized = DG.normalizeBibleRefForApi(verseRef);
  if (!normalized) return '';
  try {
    const res = await fetch(`https://bible-api.com/${encodeURIComponent(normalized)}`);
    if (!res.ok) return '';
    const json = await res.json();
    return String(json.text || '').replace(/\s+/g, ' ').trim();
  } catch (e) {
    console.warn('DailyGlow: gagal ambil teks ayat dari bible-api.com:', e.message);
    return '';
  }
};

DG.applyReflectionToUI = function (data, sourceLabel, fetchedVerseText) {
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
  const v1Text = String(fetchedVerseText || item.verse1Text || item.ayat1Teks || '').trim();
  const v2Ref = String(item.verse2Ref || item.ayat2Ref || '').trim();
  const v2Text = String(item.verse2Text || item.ayat2Teks || '').trim();
  const yearReading = String(item.annualReading || item.bacaanAlkitab1Tahun || '').trim();
  const reflection = String(item.reflection || '').trim();
  const question = String(item.pertanyaanRefleksi || item.reflectionQuestion || item.reflection_question || '').trim();
  const prayer = String(item.prayer || '').trim();

  if (verseEl) {
    verseEl.textContent = v1Text ? `${vRef} — "${v1Text}"` : (vRef || '—');
  }
  if (questionEl) {
    questionEl.textContent = question || '—';
  }

  if (bodyEl) {
    const parts = [];
    if (!verseEl && vRef) {
      parts.push(`<p><strong>${DG.escHtml(vRef)}</strong>${v1Text ? ` — <em>"${DG.escHtml(v1Text)}"</em>` : ''}</p>`);
    }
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
  let activeItem = DG.SAMPLE_REFLECTION;
  let sourceLabel = '';
  DG.applyReflectionToUI(activeItem, sourceLabel, '');

  if (DG.db) {
    const todayIso = DG.getAucklandTodayIso();
    const collections = ['daily_reflections', 'daily_devotions'];

    for (const colName of collections) {
      try {
        const snap = await DG.db.collection(colName).doc(todayIso).get();
        if (snap.exists) {
          activeItem = { id: snap.id, ...snap.data() };
          sourceLabel = 'Live';
          break;
        }
      } catch (e) {
        console.warn(`DailyGlow: gagal membaca ${colName}/${todayIso}:`, e.message);
      }
    }
  }

  // Render data teks dari Firestore dulu
  DG.applyReflectionToUI(activeItem, sourceLabel, '');

  // Lalu ambil teks ayat lengkap dari internet (bible-api.com)
  const vRef = String(activeItem.scripture || activeItem.verse || activeItem.verse1Ref || activeItem.ayat1Ref || '').trim();
  const hasStoredText = Boolean(String(activeItem.verse1Text || activeItem.ayat1Teks || '').trim());
  if (vRef && !hasStoredText) {
    const fetchedText = await DG.fetchVerseFrom
