// מוזיקת רקע, מסונתזת בזמן אמת (Web Audio). מנגינות מקוריות לגמרי, בלי קבצים.
// לכל מסך מצב רוח משלו: טמפו, סולם, מהלך אקורדים, תופים, בס, ארפג'יו ומלודיה.
// המלודיה נוצרת מ-seed קבוע, כך שכל מנגינה חוזרת על עצמה ונשארת בראש.
import { audio } from './sfx.ts';

export type Mood = 'menu' | 'draft' | 'hub' | 'results' | 'ple' | 'seasonEnd';

interface Track {
  bpm: number;
  root: number; // MIDI
  scale: number[];
  prog: number[]; // דרגות בסולם, אקורד לכל תיבה
  kick: number[]; // צעדים מתוך 16
  snare: number[];
  hat: number[];
  arp: 'up' | 'updown' | 'pulse' | 'none';
  lead: 'saw' | 'square' | 'triangle';
  swing: number; // 0–0.3
  seed: number;
}

const MINOR = [0, 2, 3, 5, 7, 8, 10];
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
const r16 = (n: number) => Array.from({ length: n }, (_, i) => i);

const TRACKS: Record<Mood, Track[]> = {
  // פתיחה: המנון רוק-סינת׳ בינוני
  menu: [
    { bpm: 112, root: 52, scale: MINOR, prog: [0, 5, 2, 6], kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], arp: 'updown', lead: 'saw', swing: 0, seed: 11 },
    { bpm: 108, root: 55, scale: MINOR, prog: [0, 3, 5, 4], kick: [0, 7, 8], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], arp: 'up', lead: 'square', swing: 0, seed: 23 },
  ],
  // דראפט: מתח, דופק מהיר, כמו שעון שמתקתק
  draft: [
    { bpm: 100, root: 50, scale: MINOR, prog: [0, 0, 5, 4], kick: [0, 6, 8, 14], snare: [4, 12], hat: r16(16), arp: 'pulse', lead: 'triangle', swing: 0, seed: 37 },
    { bpm: 104, root: 53, scale: MINOR, prog: [0, 6, 5, 6], kick: [0, 3, 8, 11], snare: [4, 12], hat: r16(16), arp: 'pulse', lead: 'square', swing: 0, seed: 41 },
  ],
  // בניית תוכנית: גרוב רגוע לעבודה, חצי-טמפו עם סווינג
  hub: [
    { bpm: 88, root: 53, scale: MAJOR, prog: [0, 5, 3, 4], kick: [0, 10], snare: [8], hat: [0, 2, 4, 6, 8, 10, 12, 14], arp: 'up', lead: 'triangle', swing: 0.18, seed: 53 },
    { bpm: 84, root: 57, scale: MINOR, prog: [0, 5, 3, 6], kick: [0, 7, 10], snare: [8], hat: [0, 2, 4, 6, 8, 10, 12, 14], arp: 'updown', lead: 'triangle', swing: 0.2, seed: 61 },
    { bpm: 92, root: 48, scale: MAJOR, prog: [0, 3, 5, 4], kick: [0, 10, 11], snare: [8], hat: [2, 6, 10, 14], arp: 'up', lead: 'square', swing: 0.15, seed: 67 },
  ],
  // תוצאות: אנרגטי
  results: [
    { bpm: 124, root: 55, scale: MINOR, prog: [0, 6, 5, 6], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], arp: 'updown', lead: 'saw', swing: 0, seed: 71 },
  ],
  // אירוע שיא: אפי, מהיר, ארבע על הרצפה
  ple: [
    { bpm: 136, root: 50, scale: MINOR, prog: [0, 5, 6, 4], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], arp: 'up', lead: 'saw', swing: 0, seed: 83 },
    { bpm: 132, root: 52, scale: MINOR, prog: [0, 3, 6, 4], kick: [0, 4, 8, 12, 14], snare: [4, 12], hat: [2, 6, 10, 14], arp: 'updown', lead: 'saw', swing: 0, seed: 89 },
  ],
  // סוף עונה: ניצחון, מז׳ור
  seasonEnd: [
    { bpm: 104, root: 48, scale: MAJOR, prog: [0, 4, 5, 3], kick: [0, 8, 10], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], arp: 'updown', lead: 'saw', swing: 0, seed: 97 },
  ],
};

const midi = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
function degree(t: Track, d: number, octave = 0): number {
  const n = t.scale.length;
  const oct = Math.floor(d / n);
  return t.root + t.scale[((d % n) + n) % n] + 12 * (oct + octave);
}
function chordNotes(t: Track, d: number): number[] {
  return [degree(t, d), degree(t, d + 2), degree(t, d + 4)];
}

// מחולל אקראי קטן עם seed (המלודיה זהה בכל חזרה)
function rand(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

/** מלודיה של 4 תיבות: לכל צעד תו (MIDI) או null */
function makeMelody(t: Track): (number | null)[][] {
  const r = rand(t.seed);
  const rhythms = [
    [0, 3, 6, 8, 10, 12, 14],
    [0, 2, 4, 7, 10, 12],
    [0, 4, 6, 8, 12, 14],
    [0, 3, 6, 10, 12],
  ];
  const bars: (number | null)[][] = [];
  for (let b = 0; b < 4; b++) {
    const steps: (number | null)[] = Array(16).fill(null);
    const rh = rhythms[Math.floor(r() * rhythms.length)];
    let d = t.prog[b] + 7; // מתחיל מהאקורד, אוקטבה למעלה
    for (const st of rh) {
      const move = [-2, -1, 0, 1, 1, 2, 2, 4][Math.floor(r() * 8)];
      d += move;
      d = Math.max(t.prog[b] + 4, Math.min(t.prog[b] + 11, d));
      steps[st] = degree(t, d, 1);
    }
    // התיבה האחרונה נוחתת על השורש
    if (b === 3) steps[12] = degree(t, t.prog[0] + 7, 1);
    bars.push(steps);
  }
  return bars;
}

// ---------- כלים ----------
let noise: AudioBuffer | null = null;
function noiseBuf(c: AudioContext) {
  if (!noise) {
    noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function env(c: AudioContext, g: GainNode, t: number, peak: number, a: number, dur: number) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
}

function kick(c: AudioContext, out: AudioNode, t: number, v = 1) {
  const o = c.createOscillator(); const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(130, t);
  o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
  env(c, g, t, 0.9 * v, 0.003, 0.32);
  o.connect(g).connect(out); o.start(t); o.stop(t + 0.35);
}
function snare(c: AudioContext, out: AudioNode, t: number, v = 1) {
  const n = c.createBufferSource(); n.buffer = noiseBuf(c);
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7;
  const g = c.createGain(); env(c, g, t, 0.35 * v, 0.002, 0.18);
  n.connect(f).connect(g).connect(out); n.start(t, Math.random() * 0.5); n.stop(t + 0.2);
  const o = c.createOscillator(); const og = c.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
  env(c, og, t, 0.25 * v, 0.002, 0.1);
  o.connect(og).connect(out); o.start(t); o.stop(t + 0.12);
}
function hat(c: AudioContext, out: AudioNode, t: number, v = 1, open = false) {
  const n = c.createBufferSource(); n.buffer = noiseBuf(c);
  const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7000;
  const g = c.createGain(); env(c, g, t, 0.09 * v, 0.001, open ? 0.25 : 0.05);
  n.connect(f).connect(g).connect(out); n.start(t, Math.random() * 0.5); n.stop(t + 0.3);
}
function bass(c: AudioContext, out: AudioNode, t: number, m: number, dur: number) {
  const o = c.createOscillator(); const f = c.createBiquadFilter(); const g = c.createGain();
  o.type = 'sawtooth'; o.frequency.value = midi(m);
  f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(220, t + dur);
  env(c, g, t, 0.32, 0.005, dur);
  o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function pad(c: AudioContext, out: AudioNode, t: number, notes: number[], dur: number, v = 1) {
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(0.06 * v, t + 0.4);
  g.gain.setValueAtTime(0.06 * v, t + dur - 0.3);
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  f.connect(g).connect(out);
  for (const m of notes) for (const det of [-7, 7]) {
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = midi(m + 12); o.detune.value = det;
    o.connect(f); o.start(t); o.stop(t + dur + 0.05);
  }
}
function pluck(c: AudioContext, out: AudioNode, t: number, m: number, type: OscillatorType, vol: number, dur: number) {
  const o = c.createOscillator(); const f = c.createBiquadFilter(); const g = c.createGain();
  o.type = type; o.frequency.value = midi(m);
  f.type = 'lowpass'; f.frequency.setValueAtTime(3500, t); f.frequency.exponentialRampToValueAtTime(600, t + dur);
  env(c, g, t, vol, 0.004, dur);
  o.connect(f).connect(g).connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function lead(c: AudioContext, out: AudioNode, t: number, m: number, type: OscillatorType, dur: number) {
  const o = c.createOscillator(); const f = c.createBiquadFilter(); const g = c.createGain();
  const lfo = c.createOscillator(); const lg = c.createGain();
  o.type = type; o.frequency.value = midi(m);
  lfo.frequency.value = 5.5; lg.gain.value = 6; lfo.connect(lg).connect(o.detune);
  f.type = 'lowpass'; f.frequency.value = type === 'sawtooth' ? 2200 : 2600;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(type === 'sawtooth' ? 0.07 : 0.09, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(out);
  o.start(t); o.stop(t + dur + 0.05); lfo.start(t); lfo.stop(t + dur + 0.05);
}

// ---------- נגן ----------
const VOLUME = 0.22;
let enabled = true;
try { if (typeof localStorage !== 'undefined') enabled = localStorage.getItem('lwf-music') !== '0'; } catch {}
const listeners = new Set<(on: boolean) => void>();

let wanted: Mood | null = null;
let current: { mood: Mood; track: Track; melody: (number | null)[][]; out: GainNode; step: number; next: number; idx: number } | null = null;
let timer: ReturnType<typeof setInterval> | null = null;
let trackCounter = 0;

function startTrack(mood: Mood) {
  const a = audio(); if (!a) return;
  const { ctx, master } = a;
  if (current) {
    const old = current.out;
    old.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.35);
    setTimeout(() => { try { old.disconnect(); } catch {} }, 2500);
  }
  const list = TRACKS[mood];
  const track = list[trackCounter++ % list.length];
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, ctx.currentTime);
  out.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + 1.2);
  out.connect(master);
  current = { mood, track, melody: makeMelody(track), out, step: 0, next: ctx.currentTime + 0.1, idx: list.indexOf(track) };
}

function tick() {
  const a = audio(); if (!a || !current) return;
  const { ctx } = a;
  const t = current.track;
  const stepDur = 60 / t.bpm / 4;
  while (current.next < ctx.currentTime + 0.12) {
    const s = current.step;
    const bar = Math.floor(s / 16) % 4; // מהלך של 4 תיבות
    const phrase = Math.floor(s / 64) % 4; // 4 משפטים: מבוא, בניה, שיא, שיא
    const st = s % 16;
    const time = current.next + (st % 2 === 1 ? t.swing * stepDur : 0);
    const out = current.out;
    const deg = t.prog[bar];
    const chord = chordNotes(t, deg);
    const fill = bar === 3 && phrase % 2 === 1 && st >= 12;

    // תופים
    if (phrase > 0 || st % 4 === 0) {
      if (t.kick.includes(st)) kick(ctx, out, time);
      if (phrase > 0 && (t.snare.includes(st) || (fill && st >= 13))) snare(ctx, out, time, fill ? 0.7 : 1);
      if (t.hat.includes(st)) hat(ctx, out, time, st % 4 === 0 ? 1 : 0.6, phrase >= 2 && st === 14);
    }
    // בס: שורש בכל רבע, עם קפיצה לאוקטבה
    if (st % 4 === 0 || (phrase >= 2 && st % 4 === 3)) {
      const m = degree(t, deg, -1) + (st === 8 && phrase >= 1 ? 12 : 0);
      bass(ctx, out, time, m, stepDur * (st % 4 === 3 ? 0.8 : 2.6));
    }
    // משטח אקורדים בתחילת כל תיבה
    if (st === 0) pad(ctx, out, time, chord, stepDur * 16, phrase === 0 ? 1.3 : 1);
    // ארפג'יו (מהמשפט השני)
    if (phrase >= 1 && t.arp !== 'none') {
      const arpNotes = [...chord, chord[0] + 12];
      let m: number | null = null;
      if (t.arp === 'up' && st % 2 === 0) m = arpNotes[(st / 2) % 4];
      if (t.arp === 'updown' && st % 2 === 0) m = [0, 1, 2, 3, 2, 1, 0, 1].map((i) => arpNotes[i])[st / 2];
      if (t.arp === 'pulse') m = arpNotes[st % 2 === 0 ? 0 : 3];
      if (m != null) pluck(ctx, out, time, m + 12, 'square', t.arp === 'pulse' ? 0.035 : 0.045, stepDur * 1.6);
    }
    // מלודיה (במשפטי השיא)
    if (phrase >= 2) {
      const m = current.melody[bar][st];
      if (m != null) {
        // משפט רביעי: וריאציה קלה, תו אחד מוזז למעלה
        const v = phrase === 3 && st === 6 ? m + (t.scale === MAJOR ? 2 : 3) : m;
        const nextIdx = current.melody[bar].findIndex((x, i) => i > st && x != null);
        const len = (nextIdx < 0 ? 16 - st : nextIdx - st) * stepDur * 0.9;
        lead(ctx, out, time, v, t.lead === 'saw' ? 'sawtooth' : t.lead, Math.max(0.12, len));
      }
    }

    current.step++;
    current.next += stepDur;
    // אחרי 4 משפטים (16 תיבות) עוברים למנגינה הבאה של אותו מצב רוח
    if (current.step % 256 === 0 && TRACKS[current.mood].length > 1) {
      startTrack(current.mood);
      return;
    }
  }
}

function ensureRunning() {
  if (!enabled || !wanted) return;
  const a = audio(); if (!a) return;
  if (!current || current.mood !== wanted) startTrack(wanted);
  if (!timer) timer = setInterval(tick, 25);
}

function stopAll() {
  const a = audio();
  if (timer) { clearInterval(timer); timer = null; }
  if (current && a) {
    const old = current.out;
    old.gain.setTargetAtTime(0.0001, a.ctx.currentTime, 0.25);
    setTimeout(() => { try { old.disconnect(); } catch {} }, 1500);
  }
  current = null;
}

/** קובע את מצב הרוח של המסך. המוזיקה מתחילה אחרי הלחיצה הראשונה (דרישת הדפדפנים) */
export function setMood(mood: Mood) {
  wanted = mood;
  ensureRunning();
}

export function isMusicOn() { return enabled; }
export function setMusicOn(on: boolean) {
  enabled = on;
  try { localStorage.setItem('lwf-music', on ? '1' : '0'); } catch {}
  if (on) ensureRunning(); else stopAll();
  listeners.forEach((f) => f(on));
}
export function onMusic(f: (on: boolean) => void) {
  listeners.add(f);
  return () => { listeners.delete(f); };
}

// הדפדפן לא מנגן לפני אינטראקציה: מתחילים בלחיצה הראשונה
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  const kickoff = () => { ensureRunning(); };
  window.addEventListener('pointerdown', kickoff);
  window.addEventListener('keydown', kickoff);
}
