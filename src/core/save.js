const KEY = 'aadi-baazi';
let data = {};
try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* private mode: play without saving */ }
export const load = (k, fallback) => data[k] ?? fallback;
export function save(k, v) { data[k] = v; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* same */ } }
