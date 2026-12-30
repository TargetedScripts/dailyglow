/*
 * File: js/weather.js
 * Fungsi: Jam live Pacific/Auckland, tanggal dd mmm yyyy, dan cuaca Open-Meteo Palmerston North
 * Terhubung ke: index.html, css/weather.css, js/config.js
 */

DG.updateClock = function () {
  const now = new Date();
  const time = new Intl.DateTimeFormat('en-GB', {
    timeZone: DG.TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(now);
  const weekday = new Intl.DateTimeFormat('en-GB', {
    timeZone: DG.TZ,
    weekday: 'short'
  }).format(now);
  const formattedDate = DG.formatDate(now);

  document.getElementById('liveClock').textContent = time;
  document.getElementById('liveDate').textContent = `${weekday}, ${formattedDate}`;
  const refDateEl = document.getElementById('reflectionDateBadge');
  if (refDateEl) refDateEl.textContent = formattedDate;
};

DG.fetchWeather = function () {
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=-40.3523&longitude=175.6082&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,uv_index_max&timezone=Pacific%2FAuckland';
  fetch(url)
    .then((r) => r.json())
    .then((data) => {
      if (!data.current) return;
      document.getElementById('weatherTemp').textContent = `${Math.round(data.current.temperature_2m)}°`;
      document.getElementById('weatherMeta').textContent = `Feels like ${Math.round(data.current.apparent_temperature)}° • Wind ${Math.round(data.current.wind_speed_10m)} km/h`;
      document.getElementById('detailHum').textContent = `${data.current.relative_humidity_2m}%`;
      document.getElementById('detailWind').textContent = `${Math.round(data.current.wind_speed_10m)} km/h`;
      if (data.daily) {
        document.getElementById('weatherHiLo').textContent = `${Math.round(data.daily.temperature_2m_max[0])}° / ${Math.round(data.daily.temperature_2m_min[0])}°`;
        document.getElementById('detailUv').textContent = data.daily.uv_index_max[0].toFixed(1);
      }
    })
    .catch(() => {});
};

DG.initWeather = function () {
  const card = document.getElementById('weatherCard');
  if (card) {
    card.onclick = () => document.getElementById('weatherDetails').classList.toggle('open');
  }
  DG.updateClock();
  DG.fetchWeather();
};
