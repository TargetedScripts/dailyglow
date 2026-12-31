/*
 * File: js/config.js
 * Fungsi: State terpusat, konstanta warna retro, format tanggal dd mmm yyyy, dan localStorage DailyGlow
 * Terhubung ke: Semua modul di folder js/
 */

window.DG = window.DG || {};

DG.TZ = 'Pacific/Auckland';

DG.RETRO = [
  { name: 'Deep Teal', hex: '#007D92', soft: '#E0F2F5' },
  { name: 'Retro Coral', hex: '#F37950', soft: '#FDECE6' },
  { name: 'Warm Amber', hex: '#E9B44C', soft: '#FCF4E3' },
  { name: 'Vibrant Red', hex: '#F63E3A', soft: '#FEE8E7' },
  { name: 'Sage Green', hex: '#4E937A', soft: '#E6F2ED' },
  { name: 'Ocean Slate', hex: '#2C5E8A', soft: '#E4EDF5' },
  { name: 'Terracotta', hex: '#C85A32', soft: '#F9EBE5' },
  { name: 'Mustard Olive', hex: '#8D8741', soft: '#F2F1E6' },
  { name: 'Dusty Plum', hex: '#7E527F', soft: '#F2EBF2' },
  { name: 'Berry Rose', hex: '#B84A62', soft: '#F7E9EC' }
];

DG.ICONS = ['💧', '🧘', '📖', '👟', '📝', '💊', '🍽️', '🚶', '☀️', '📞', '🎵', '🪥'];

DG.DEFAULT_HABITS = [
  { id: 'water', name: '8 Cups Water', icon: '💧', count: 5, target: 8, streak: 13, color: '#007D92', soft: '#E5F3F5', isWave: true, hidden: false },
  { id: 'mobility', name: 'Morning Mobility', icon: '🧘', count: 1, target: 1, streak: 8, color: '#F37348', soft: '#FDF0EB', isWave: false, hidden: false },
  { id: 'read', name: 'Read 20 Pages', icon: '📖', count: 1, target: 1, streak: 6, color: '#F5A962', soft: '#FEF6EC', isWave: false, hidden: false },
  { id: 'steps', name: '10,000 Steps', icon: '👟', count: 1, target: 1, streak: 9, color: '#007D92', soft: '#E5F3F5', isWave: false, hidden: false },
  { id: 'review', name: 'Evening Review', icon: '📝', count: 1, target: 1, streak: 5, color: '#F63E3A', soft: '#FDECEB', isWave: false, hidden: false }
];

DG.SHIFTS = ['Off Day', 'Morning Shift', 'Night Shift'];

DG.state = {
  user: JSON.parse(localStorage.getItem('dg_user') || 'null'),
  habits: JSON.parse(localStorage.getItem('dg_habits') || 'null') || DG.DEFAULT_HABITS,
  shiftIdx: Number(localStorage.getItem('dg_shift') || 0),
  complimentIdx: 0,
  quoteIdx: 0,
  selectedStyle: 'gentleman',
  selectedIcon: DG.ICONS[0],
  selectedColor: DG.RETRO[0]
};

DG.save = function () {
  localStorage.setItem('dg_habits', JSON.stringify(DG.state.habits));
  localStorage.setItem('dg_shift', String(DG.state.shiftIdx));
  if (DG.state.user) {
    localStorage.setItem('dg_user', JSON.stringify(DG.state.user));
  }
};

DG.formatDate = function (dateObj) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: DG.TZ,
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).formatToParts(dateObj || new Date());
  const d = parts.find((p) => p.type === 'day').value;
  const m = parts.find((p) => p.type === 'month').value;
  const y = parts.find((p) => p.type === 'year').value;
  return `${d} ${m} ${y}`;
};
