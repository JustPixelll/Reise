// Requested when a forecast, the home screen, the evening card or the money helper needs it.
// Only the coordinates of one of the seven places are sent, never the device location or the itinerary.
// Credit beside the respective results as described at
// https://open-meteo.com/en/licence and https://www.exchangerate-api.com/docs/free
(() => {
  'use strict';
  const HOUR = 3600000;
  const DAY = 24 * HOUR;
  const pending = new Map();
  const memory = new Map();

  function check(condition) {
    if (!condition) throw new Error('Daten unvollständig oder ungültig.');
  }

  const range = (n, low, high) => Number.isFinite(n) && n >= low && n <= high;
  const temp = n => range(n, -80, 65);
  const percent = n => range(n, 0, 100);
  const code = n => Number.isInteger(n) && range(n, 0, 99);
  const iso = t => typeof t === 'string' &&
    /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/.test(t) &&
    Number.isFinite(Date.parse(t + '+07:00'));

  function forecast({current: c, daily: d, hourly: h, utc_offset_seconds}) {
    check(utc_offset_seconds === 7 * 3600 && iso(c.time) && temp(c.temperature_2m) &&
      range(c.apparent_temperature, -100, 100) && percent(c.relative_humidity_2m) &&
      range(c.wind_speed_10m, 0, 500) && code(c.weather_code));
    const now = {
      time: c.time, temp: c.temperature_2m, feels: c.apparent_temperature,
      wind: c.wind_speed_10m, humidity: c.relative_humidity_2m, code: c.weather_code
    };
    // Drop missing forecast slots instead of silently turning null into 0 °C or 0 %.
    const days = d.time.map((date, i) => ({
      date, min: d.temperature_2m_min[i], max: d.temperature_2m_max[i],
      rain: d.precipitation_probability_max[i], code: d.weather_code[i],
      sunrise: d.sunrise[i], sunset: d.sunset[i]
    })).filter(day => temp(day.min) && temp(day.max) && day.max >= day.min &&
      percent(day.rain) && code(day.code) && iso(day.sunrise) && iso(day.sunset) &&
      day.sunrise.slice(0, 10) === day.date && day.sunset.slice(0, 10) === day.date);
    const hours = h.time.map((time, i) => ({
      time, temp: h.temperature_2m[i], rain: h.precipitation_probability[i], code: h.weather_code[i]
    })).filter(hour => iso(hour.time) && temp(hour.temp) && percent(hour.rain) && code(hour.code));
    check(days.length && days[0].date === now.time.slice(0, 10) && hours.length);
    const observed = Date.parse(now.time + '+07:00');
    const midnight = Date.parse(days[0].date + 'T00:00+07:00') + DAY;
    return {data: {now, days, hours}, expires: Math.min(observed + HOUR, midnight)};
  }

  function exchange(raw) {
    check(raw.result === 'success' && raw.base_code === 'EUR' &&
      Number.isSafeInteger(raw.time_last_update_unix) && raw.time_last_update_unix > 0);
    const updated = raw.time_last_update_unix * 1000;
    check(updated <= Date.now() + HOUR);
    const rates = {};
    for (const currency of ['VND', 'LAK', 'KHR', 'USD']) {
      const value = raw.rates[currency];
      check(Number.isFinite(value) && value > 0);
      rates[currency] = value;
    }
    const date = new Date(updated).toISOString().slice(0, 10);
    const next = raw.time_next_update_unix * 1000;
    const expires = range(next, updated + HOUR, updated + 2 * DAY) ? next : updated + DAY;
    return {data: {date, rates}, expires};
  }

  async function fetchJSON(url) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch(url, {
        signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store'
      });
      if (!response.ok) throw new Error('Abruf fehlgeschlagen (HTTP ' + response.status + ').');
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // Validate persisted responses exactly as we would validate a live response.
  function read(key, parse, ttl) {
    try {
      const {raw, fetched} = JSON.parse(memory.get(key) || localStorage.getItem(key));
      check(range(fetched, 1, Date.now()));
      const {data, expires} = parse(raw);
      return {...data, fetched, cached: true, stale: Date.now() >= Math.min(expires, fetched + ttl)};
    } catch {
      return null;
    }
  }

  async function load(key, url, parse, ttl, refresh) {
    if (pending.has(key)) return pending.get(key);
    const saved = read(key, parse, ttl);
    if (saved && !refresh && !saved.stale) return saved;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      if (saved) return { ...saved, stale: true };
      throw new Error('Offline');
    }
    const request = fetchJSON(url).then(raw => {
      const {data, expires} = parse(raw);
      const fetched = Date.now();
      const entry = JSON.stringify({raw, fetched});
      memory.set(key, entry);
      try { localStorage.setItem(key, entry); } catch { /* Private browsing or quota. */ }
      return {...data, fetched, cached: false, stale: fetched >= expires};
    }).catch(error => {
      if (!saved) throw error;
      return {...saved, stale: true};
    }).finally(() => pending.delete(key));
    pending.set(key, request);
    return request;
  }

  async function weather(lat, lon, {refresh = false} = {}) {
    check(range(lat, -90, 90) && range(lon, -180, 180));
    const query = new URLSearchParams({
      latitude: lat, longitude: lon, timezone: 'Asia/Bangkok', forecast_days: 7,
      current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m',
      hourly: 'temperature_2m,precipitation_probability,weather_code',
      daily: 'temperature_2m_min,temperature_2m_max,precipitation_probability_max,weather_code,sunrise,sunset'
    });
    return load('reise:live:v1:' + lat + ',' + lon, 'https://api.open-meteo.com/v1/forecast?' + query,
      forecast, HOUR / 2, refresh);
  }

  function rates({refresh = false} = {}) {
    return load('reise:live:v1:EUR', 'https://open.er-api.com/v6/latest/EUR', exchange, DAY, refresh);
  }

  window.Live = {weather, rates};
})();
