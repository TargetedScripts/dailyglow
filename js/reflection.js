/*
 * File: js/reflection.js
 * Fungsi: Render blok Daily Reflection (siap dihubungkan ke Firestore myifgfpalmy)
 * Terhubung ke: index.html, css/reflection.css, js/config.js
 */

DG.DEFAULT_REFLECTION = {
  kicker: '2026 • ALIGN IN PROMISE',
  title: 'Stepping Forward with a Grateful Heart',
  verseRef: 'Psalm 107:1 (NIV)',
  verseText: '"Give thanks to the Lord, for he is good; his love endures forever."',
  paragraphs: [
    "As the final hours of 2026 draw to a close, it is easy to measure the year only by the big milestones or the tasks still left unfinished. Yet God's faithfulness is often clearest in the ordinary rhythms—strength for each shift, peace in the middle of busy weeks, and the quiet grace that sustained our homes.",
    "Entering a new year aligned in His promise begins with gratitude. When we pause to remember what the Lord has already done, our faith shifts from anxious striving to confident expectation."
  ],
  question: "What are three specific moments from 2026 where you can see God's goodness looking back today?"
};

DG.renderReflection = function (data) {
  const item = data || DG.DEFAULT_REFLECTION;
  document.getElementById('reflectionDateBadge').textContent = DG.formatDate(new Date());
  document.getElementById('refKicker').textContent = item.kicker;
  document.getElementById('refTitle').textContent = item.title;
  document.getElementById('refVerseRef').textContent = item.verseRef;
  document.getElementById('refVerseText').textContent = item.verseText;
  document.getElementById('refBody').innerHTML = item.paragraphs.map((p) => `<p>${p}</p>`).join('');
  document.getElementById('refQuestion').textContent = item.question;
};
