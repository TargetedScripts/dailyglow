/*
 * File: js/reflection.js
 * Fungsi: Tarik Daily Reflection hari ini dari Firestore myifgfpalmy (Pacific/Auckland),
 *         tampilkan preview ringkas di kartu 1/2 size, dan buka pop-up modal saat di-tap
 * Terhubung ke: index.html, css/reflection.css, js/config.js, js/firebase.js
 */

DG.SAMPLE_REFLECTION = {
  dateKey: '2026-12-31',
  title: 'Finish with Thanksgiving',
  scripture: 'Genesis 50:24',
  reflection: 'Finish the year with thanksgiving and steady faith for the season ahead.',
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

DG.normalizeBibleRefForApi = function (ref) {
  let clean = String(ref || '').replace(/\(TB\)|\(NIV\)|\(ESV\)|\(KJV\)|\(WEB\)/gi, '').trim();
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
  const raw = String(verseRef || '').trim();
  if (!raw || raw.includes('&')) return '';
  const normalized = DG.normalizeBibleRefForApi(raw);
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

DG.splitLeadingScripture = function (text) {
  const raw = String(text || '').trim();
  if (!raw) return { scriptureText: '', bodyText: '' };

  const blocks = raw.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  const scriptureBlocks = [];
  let idx = 0;

  while (idx < blocks.length) {
    const b = blocks[idx];
    const looksLikeVerse = /\((TB|NIV|ESV|KJV|WEB)\)/i.test(b) || (/^["“]/.test(b) && /["”]$/.test(b));
    if (looksLikeVerse) {
      scriptureBlocks.push(b);
      idx++;
    } else {
      break;
    }
  }

  if (scriptureBlocks.length > 0) {
    return {
      scriptureText: scriptureBlocks.join('\n\n'),
      bodyText: blocks.slice(idx).join('\n\n')
    };
  }

  return { scriptureText: '', bodyText: raw };
};

DG.applyReflectionToUI = function (data, sourceLabel, fetchedVerseText) {
  const item = data || DG.SAMPLE_REFLECTION;
  const iso = item.dateKey || item.date || item.reflection_date || item.devotion_date || DG.getAucklandTodayIso();
  const dateText = `${DG.formatReflectionDate(iso)}${sourceLabel ? ` • ${sourceLabel}` : ''}`;
  const titleText = item.title || item.judul || 'Daily Reflection';

  const vRef = String(item.scripture || item.verse || item.verse1Ref || item.ayat1Ref || item.ayat1 || '').trim();
  const rawReflection = String(item.reflection || item.refleksi || item.content || item.body || '').trim();
  const split = DG.splitLeadingScripture(rawReflection);

  const storedV1 = String(item.verse1Text || item.ayat1Teks || '').trim();
  const v2Ref = String(item.verse2Ref || item.ayat2Ref || item.ayat2 || '').trim();
  const v2Text = String(item.verse2Text || item.ayat2Teks || '').trim();
  const yearReading = String(item.annualReading || item.bacaanAlkitab1Tahun || item.bacaan1Tahun || '').trim();
  const prayer = String(item.prayer || item.doa || '').trim();

  const scriptureParts = [];
  if (storedV1) scriptureParts.push(`"${storedV1}"`);
  if (v2Ref || v2Text) scriptureParts.push(`${v2Ref}\n"${v2Text}"`.trim());
  if (!storedV1 && split.scriptureText) scriptureParts.push(split.scriptureText);
  if (!storedV1 && !split.scriptureText && fetchedVerseText) scriptureParts.push(`"${fetchedVerseText}"`);
  const fullScripture = scriptureParts.join('\n\n');

  const dateEl = document.getElementById('reflectionDateBadge');
  const titleEl = document.getElementById('refTitle');
  const verseRefEl = document.getElementById('refVerseRef');
  const versePreviewEl = document.getElementById('refVersePreview');

  if (dateEl) dateEl.textContent = dateText;
  if (titleEl) titleEl.textContent = titleText;
  if (verseRefEl) verseRefEl.textContent = vRef || '—';
  if (versePreviewEl) versePreviewEl.textContent = fullScripture || split.bodyText || '';

  const mDate = document.getElementById('refModalDate');
  const mTitle = document.getElementById('refModalTitle');
  const mVerseRef = document.getElementById('refModalVerseRef');
  const mVerseText = document.getElementById('refModalVerseText');
  const mBody = document.getElementById('refModalBody');

  if (mDate) mDate.textContent = dateText;
  if (mTitle) mTitle.textContent = titleText;
  if (mVerseRef) mVerseRef.textContent = vRef || '—';
  if (mVerseText) {
    mVerseText.style.whiteSpace = 'pre-line';
    mVerseText.textContent = fullScripture;
  }

  if (mBody) {
    const parts = [];
    if (split.bodyText) {
      parts.push(`<p style="white-space:pre-line;">${DG.escHtml(split.bodyText)}</p>`);
    }
    if (yearReading) {
      parts.push(`<p style="font-size:12.5px;opacity:0.85;"><strong>📖 Bacaan Alkitab 1 Tahun:</strong> ${DG.escHtml(yearReading)}</p>`);
    }
    if (prayer) {
      parts.push(`<p><em>🙏 ${DG.escHtml(prayer)}</em></p>`);
    }
    mBody.innerHTML = parts.join('');
  }
};

DG.fetchTodayReflectionDoc = async function (todayIso) {
  if (!DG.db) return null;
  const collections = ['daily_reflections', 'daily_devotions'];
  const dateFields = ['dateKey', 'date', 'reflection_date', 'devotion_date'];

  for (const colName of collections) {
    try {
      const snap = await DG.db.collection(colName).doc(todayIso).get();
      if (snap.exists) {
        return { id: snap.id, ...snap.data() };
      }
    } catch (e) {
      console.warn(`DailyGlow: gagal membaca doc ${colName}/${todayIso}:`, e.message);
    }

    for (const field of dateFields) {
      try {
        const q = await DG.db.collection(colName).where(field, '==', todayIso).limit(1).get();
        if (!q.empty) {
          const doc = q.docs[0];
          return { id: doc.id, ...doc.data() };
        }
      } catch (e) {
        console.warn(`DailyGlow: gagal query ${colName} where ${field} == ${todayIso}:`, e.message);
      }
    }
  }
  return null;
};

DG.bindReflectionModal = function () {
  const card = document.getElementById('reflectionCard');
  const modal = document.getElementById('reflectionModal');
  if (!card || !modal || card.dataset.bound === '1') return;
  card.dataset.bound = '1';
  card.onclick = () => modal.classList.add('open');
  modal.onclick = (e) => {
    if (e.target === modal) modal.classList.remove('open');
  };
};

DG.renderReflection = async function () {
  DG.bindReflectionModal();
  let activeItem = DG.SAMPLE_REFLECTION;
  let sourceLabel = '';
  DG.applyReflectionToUI(activeItem, sourceLabel, '');

  const liveDoc = await DG.fetchTodayReflectionDoc(DG.getAucklandTodayIso());
  if (liveDoc) {
    activeItem = liveDoc;
    sourceLabel = 'Live';
  }

  DG.applyReflectionToUI(activeItem, sourceLabel, '');

  const vRef = String(activeItem.scripture || activeItem.verse || activeItem.verse1Ref || activeItem.ayat1Ref || activeItem.ayat1 || '').trim();
  const hasStoredText = Boolean(String(activeItem.verse1Text || activeItem.ayat1Teks || '').trim());
  const reflectionText = String(activeItem.reflection || activeItem.refleksi || '').trim();
  const alreadyContainsVerse = reflectionText.includes('(TB)') || reflectionText.includes('"');

  if (vRef && !hasStoredText && !alreadyContainsVerse && !vRef.includes('&')) {
    const fetchedText = await DG.fetchVerseFromInternet(vRef);
    if (fetchedText) {
      DG.applyReflectionToUI(activeItem, sourceLabel, fetchedText);
    }
  }
};
