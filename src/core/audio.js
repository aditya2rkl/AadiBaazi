// A small chip-style synthesiser. All tunes and effects are made here; no sound files.
import { load, save } from './save.js';
let ac, master, musicBus, noiseBuf, song = null, step = 0, nextT = 0, on = load('sound', true);

export function unlockAudio() {
  if (!ac) {
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older iPadOS */ }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC(); master = ac.createGain(); master.gain.value = on ? 0.5 : 0;
    const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0.55; musicBus.connect(master);
    // A short filtered echo gives the music its 16-bit console colour
    const d = ac.createDelay(), fb = ac.createGain(), lp = ac.createBiquadFilter();
    d.delayTime.value = 0.13; fb.gain.value = 0.3; lp.frequency.value = 2200;
    musicBus.connect(d); d.connect(lp).connect(fb).connect(d); fb.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const n = noiseBuf.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    nextT = ac.currentTime + 0.05;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
export const soundOn = () => on;
export function toggleSound() { on = !on; save('sound', on); if (master) master.gain.value = on ? 0.5 : 0; }
export function sleepAudio() { ac?.suspend(); }

function tone(f0, f1, len, type, vol, t = ac.currentTime, out = master) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + len * 0.4); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function noise(freq, len, vol, t = ac.currentTime, out = master, type = 'lowpass', end = freq) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(end, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.4, len + 0.02);
}
const chime = (notes, gap, type = 'square', vol = 0.16) => notes.forEach((n, i) => tone(hz(n), hz(n), gap * 1.8, type, vol, ac.currentTime + i * gap));
const FX = {
  'fire-rivet': () => { tone(620, 210, 0.07, 'square', 0.09); noise(3800, 0.04, 0.1); },
  'fire-fan': () => { tone(480, 150, 0.09, 'sawtooth', 0.1); noise(5000, 0.06, 0.1); },
  'fire-lance': () => tone(1500, 260, 0.14, 'sawtooth', 0.1),
  'fire-seek': () => tone(300, 820, 0.09, 'triangle', 0.22),
  'fire-ember': () => { tone(190, 70, 0.14, 'square', 0.16); noise(900, 0.1, 0.2); },
  jump: () => tone(210, 460, 0.12, 'triangle', 0.2), land: () => noise(420, 0.05, 0.16),
  hit: () => tone(260, 180, 0.04, 'square', 0.08), clink: () => tone(1900, 1500, 0.05, 'triangle', 0.14),
  boom: () => { noise(1800, 0.28, 0.4, undefined, undefined, 'lowpass', 120); tone(130, 40, 0.2, 'triangle', 0.3); },
  bigboom: () => { noise(1400, 0.6, 0.5, undefined, undefined, 'lowpass', 60); tone(95, 28, 0.5, 'triangle', 0.4); },
  bossdown: () => { noise(2200, 1.3, 0.5, undefined, undefined, 'lowpass', 50); tone(160, 24, 1.1, 'sawtooth', 0.22); },
  eshot: () => tone(760, 420, 0.09, 'triangle', 0.13), flame: () => noise(600, 0.35, 0.25, undefined, undefined, 'bandpass', 1800),
  blade: () => tone(900, 1300, 0.12, 'sawtooth', 0.07), rev: () => tone(70, 110, 0.1, 'sawtooth', 0.16),
  snap: () => noise(500, 0.12, 0.2, undefined, undefined, 'bandpass', 1500), crate: () => { noise(1500, 0.12, 0.3); tone(170, 90, 0.08, 'square', 0.1); },
  die: () => { tone(520, 60, 0.5, 'square', 0.16); noise(1200, 0.3, 0.2); },
  pickup: () => chime([64, 69, 73, 76], 0.05), life: () => chime([69, 73, 76, 81, 85], 0.07),
  boss: () => { for (let i = 0; i < 3; i++) tone(233, 185, 0.28, 'sawtooth', 0.14, ac.currentTime + i * 0.36); },
  move: () => tone(440, 440, 0.04, 'square', 0.09), pick: () => chime([67, 74], 0.06),
};
export function fx(name) { if (ac && on && ac.state === 'running') FX[name]?.(); }

const hz = n => 440 * 2 ** ((n - 69) / 12);
// lead: sixteenth notes as MIDI numbers, "." rests, "-" holds. chords: [root, third, fifth] per bar.
const SONGS = {
  menu: { bpm: 104, vol: 0.8, drums: 'k...h...k.k.h...', chords: [[45, 4, 7], [41, 4, 7], [48, 4, 7], [43, 4, 7]],
    lead: '76 - . 73 - . 69 - 71 - 73 - . . 76 . | 77 - . 72 - . 69 - 72 - - - . . . . | 79 - . 76 - . 72 - 74 - 76 - . . 79 . | 78 - . 74 - . 71 - 74 - - - - - . .' },
  jungle: { bpm: 148, vol: 1, drums: 'k.h.s.hkk.h.s.hh', chords: [[38, 3, 7], [38, 3, 7], [36, 4, 7], [43, 3, 7], [34, 4, 7], [41, 4, 7], [40, 3, 6], [45, 4, 7]],
    lead: '74 - . 74 77 - 76 - 74 - 72 - 69 - - . | 74 - . 77 81 - - 79 77 - 76 - 74 - - . | 72 - . 72 76 - 79 - 76 - 72 - 67 - - . | 70 - 74 - 79 - - 77 74 - 70 - 67 - 69 - | 70 - . 74 77 - . 82 81 - 77 - 74 - - . | 69 - . 72 77 - . 81 79 - 77 - 72 - - . | 76 - 74 - 70 - 76 - 79 - 76 - 82 - 79 - | 81 - - - 79 - 76 - 73 - 76 - 69 - . .' },
  works: { bpm: 136, vol: 1, drums: 'k..ks.h.k.k.s.hs', chords: [[40, 3, 7], [36, 4, 7], [45, 3, 7], [47, 4, 7]],
    lead: '. . 76 - . 79 - . 83 - 81 79 - . 78 - | 76 - - . 72 - 74 - 76 - - - . . 71 72 | 76 - . 81 - . 84 - 83 - 81 - 79 - 76 - | 78 - - 75 - - 71 - 75 - 78 - 81 - 83 -' },
  boss: { bpm: 164, vol: 1, drums: 'k.k.s.k.k.kks.ss', chords: [[36, 3, 7], [37, 4, 7], [36, 3, 7], [42, 4, 7]],
    lead: '72 . 72 75 . 72 78 - 77 - 75 . 72 - . . | 73 . 73 77 . 73 80 - 78 - 77 . 73 - . . | 72 . 75 79 . 75 84 - 82 - 79 . 75 - . . | 78 - 82 - 85 - 82 - 78 - 77 - 73 - 71 -' },
  win: { bpm: 126, vol: 1, once: true, drums: 'k...s...k...s.ss', chords: [[43, 4, 7], [48, 4, 7], [50, 4, 7], [43, 4, 7]],
    lead: '74 . 74 74 79 - - - 83 - 81 - 79 - - - | 84 - - 83 81 - 79 - 76 - 79 - 84 - - - | 86 - - 84 81 - 78 - 81 - 84 - 86 - - - | 91 - - - - - - - . . . . . . . .' },
};
for (const s of Object.values(SONGS)) s.notes = s.lead.replaceAll('|', ' ').trim().split(/\s+/);
export function playSong(name) { if (song === name) return; song = name; step = 0; if (ac) nextT = Math.max(nextT, ac.currentTime + 0.08); }

export function tickMusic() {
  if (!ac || !song || ac.state !== 'running') return;
  const s = SONGS[song], len = 60 / s.bpm / 4;
  if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.12) {
    const total = s.chords.length * 16;
    if (s.once && step >= total) { song = null; return; }
    const i = step % total, beat = i % 16, [root, third, fifth] = s.chords[i >> 4], t = nextT, n = s.notes[i];
    if (on) {
      if (n > 0) {
        let hold = 1; while (s.notes[i + hold] === '-') hold++;
        tone(hz(+n), hz(+n), len * hold * 0.95, 'square', 0.13 * s.vol, t, musicBus);
        tone(hz(+n) * 1.004, hz(+n) * 1.004, len * hold * 0.9, 'sawtooth', 0.05, t, musicBus);
      }
      const arp = [0, third, fifth, 12][beat % 4];
      tone(hz(root + 24 + arp), hz(root + 24 + arp), len * 0.8, 'triangle', 0.11, t, musicBus);
      if ('x.xx.xx.x.xx.xx.'[beat] === 'x') tone(hz(root), hz(root), len * 1.3, 'triangle', 0.4, t, musicBus);
      const d = s.drums[beat];
      if (d === 'k') tone(150, 42, 0.12, 'sine', 0.6, t, musicBus);
      if (d === 's') noise(2600, 0.12, 0.3, t, musicBus, 'highpass');
      if (d === 'h') noise(7000, 0.035, 0.16, t, musicBus, 'highpass');
    }
    nextT += len; step++;
  }
}
