/*
 * File: sw.js
 * Fungsi: Service Worker untuk caching offline PWA DailyGlow
 * Terhubung ke: index.html, manifest.json, css/*, js/*
 */

const CACHE_NAME = 'dailyglow-v1';
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/base.css',
  './css/login.css',
  './css/header.css',
  './css/weather.css',
  './css/reflection.css',
  './css/habits.css',
  './css/track.css',
  './css/calendar.css',
  './js/config.js',
  './js/auth.js',
  './js/weather.js',
  './js/reflection.js',
  './js/habits.js',
  './js/track.js',
  './js/calendar.js',
  './js/main.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request))
  );
});
