import { S } from "./store";

// Synthesised sounds: bell partials through a small reverb, so nothing to download and it all works offline.
let ctx: AudioContext | null = null;
let out: GainNode, wet: GainNode;

function ac(): AudioContext | null {
  if (!S.settings.sound) return null;
  if (!ctx) {
    const C = window.AudioContext || (window as any).webkitAudioContext;
    if (!C) return null;
    ctx = new C();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    out = ctx.createGain(); out.connect(comp); comp.connect(ctx.destination);
    const verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 1.6);
    wet = ctx.createGain(); wet.gain.value = 0.28; wet.connect(verb); verb.connect(out);
  }
  out.gain.value = S.settings.vol;
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}
function impulse(c: AudioContext, sec: number) {
  const len = c.sampleRate * sec, buf = c.createBuffer(2, len, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
  return buf;
}
/** iOS only plays audio after a tap; call on the first gesture. */
export function unlock() {
  const c = ac(); if (!c) return;
  const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
}
const hz = (semi: number) => 440 * Math.pow(2, semi / 12);

function bell(c: AudioContext, f: number, t: number, dur = 1.2, g = 0.32) {
  const parts: [number, number, number][] = [[1, 1, 1], [2.01, 0.42, 0.6], [3.0, 0.2, 0.4], [4.17, 0.11, 0.25], [5.43, 0.05, 0.18]];
  const bus = c.createGain(); bus.gain.value = g; bus.connect(out); bus.connect(wet);
  for (const [r, a, d] of parts) {
    const o = c.createOscillator(), e = c.createGain();
    o.type = "sine"; o.frequency.value = f * r;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + 0.004);
    e.gain.exponentialRampToValueAtTime(0.0001, t + dur * d);
    o.connect(e); e.connect(bus); o.start(t); o.stop(t + dur * d + 0.05);
  }
}
function pluck(c: AudioContext, f: number, t: number, g = 0.18, type: OscillatorType = "triangle", dur = 0.25) {
  const o = c.createOscillator(), e = c.createGain(), lp = c.createBiquadFilter();
  o.type = type; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + dur);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + 0.003); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp); lp.connect(e); e.connect(out); e.connect(wet); o.start(t); o.stop(t + dur + 0.05);
}
function noise(c: AudioContext, t: number, dur: number, from: number, to: number, g = 0.08) {
  const len = Math.ceil(c.sampleRate * dur), b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), bp = c.createBiquadFilter(), e = c.createGain();
  s.buffer = b; bp.type = "bandpass"; bp.Q.value = 1.2; bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur);
  e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + dur * 0.3); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bp); bp.connect(e); e.connect(out); s.start(t);
}
// iPhone Safari has no vibration API. Since iOS 17.4, tapping the label of an <input type=checkbox switch> gives a light
// haptic tick, so that is used as a bonus where vibrate() is missing. It is not a standard API and Apple may remove it.
const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
let tickEl: HTMLLabelElement | null = null;
function iosTick() {
  const a = document.activeElement as HTMLElement | null;
  if (a && (a.tagName === "TEXTAREA" || (a.tagName === "INPUT" && (a as HTMLInputElement).type !== "checkbox"))) return; // don't close the keyboard
  if (!tickEl) {
    tickEl = document.createElement("label");
    tickEl.setAttribute("aria-hidden", "true");
    tickEl.style.cssText = "position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
    const i = document.createElement("input"); i.type = "checkbox"; i.setAttribute("switch", ""); i.tabIndex = -1;
    tickEl.appendChild(i); document.body.appendChild(tickEl);
  }
  try { tickEl.click(); } catch { /* not supported */ }
}
const buzz = (p: number | number[]) => {
  if (!S.settings.haptics) return;
  if (navigator.vibrate) { navigator.vibrate(p); return; }
  if (!IOS) return;
  iosTick();
  if (Array.isArray(p) && p.length > 2) setTimeout(iosTick, 110);
};

export const sfx = {
  tap() { const c = ac(); if (!c) return; pluck(c, 1800, c.currentTime, 0.05, "sine", 0.05); buzz(5); },
  /** Correct answer. Each answer in a streak climbs a step of the pentatonic scale. */
  right(combo = 1) {
    const c = ac(); if (!c) return; const t = c.currentTime;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
    const s = scale[Math.min(combo - 1, scale.length - 1)];
    bell(c, hz(3 + s), t, 1.0, 0.26);
    bell(c, hz(10 + s), t + 0.085, 1.4, 0.3);
    noise(c, t, 0.12, 6000, 9000, 0.025);
    if (combo > 0 && combo % 5 === 0) [24, 28, 31, 36].forEach((n, i) => pluck(c, hz(n + s), t + 0.2 + i * 0.05, 0.08, "sine", 0.4));
    buzz(12);
  },
  /** Right idea, small slip. */
  near() { const c = ac(); if (!c) return; const t = c.currentTime; bell(c, hz(7), t, 0.8, 0.22); bell(c, hz(9), t + 0.1, 0.9, 0.16); buzz(10); },
  /** Wrong: a soft wooden thud, not a buzzer. */
  wrong() {
    const c = ac(); if (!c) return; const t = c.currentTime;
    const o = c.createOscillator(), e = c.createGain(), lp = c.createBiquadFilter();
    o.type = "sine"; o.frequency.setValueAtTime(220, t); o.frequency.exponentialRampToValueAtTime(92, t + 0.22);
    lp.type = "lowpass"; lp.frequency.value = 900;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.45, t + 0.008); e.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(lp); lp.connect(e); e.connect(out); o.start(t); o.stop(t + 0.4);
    pluck(c, hz(-14), t + 0.11, 0.12, "triangle", 0.3);
    buzz([30, 40, 30]);
  },
  /** A synonym or valid-but-not-asked form: gentle "try again". */
  nudge() { const c = ac(); if (!c) return; const t = c.currentTime; pluck(c, hz(5), t, 0.12, "sine", 0.3); pluck(c, hz(3), t + 0.12, 0.12, "sine", 0.35); buzz(8); },
  flip() { const c = ac(); if (!c) return; noise(c, c.currentTime, 0.18, 900, 3500, 0.06); },
  /** A new point learned. */
  learn() { const c = ac(); if (!c) return; const t = c.currentTime; noise(c, t, 0.35, 400, 5000, 0.05); [0, 4, 7, 11].forEach((n, i) => bell(c, hz(3 + n), t + 0.12 + i * 0.07, 1.2, 0.18)); buzz([10, 30, 10]); },
  /** Session complete: an arpeggio into a held chord. */
  done() {
    const c = ac(); if (!c) return; const t = c.currentTime;
    [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => pluck(c, hz(3 + n), t + i * 0.075, 0.14, "triangle", 0.5));
    [12, 16, 19, 24].forEach(n => bell(c, hz(3 + n), t + 0.55, 2.4, 0.14));
    noise(c, t + 0.5, 0.8, 3000, 12000, 0.03);
    buzz([20, 60, 20, 60, 40]);
  },
  star(i = 0) { const c = ac(); if (!c) return; const t = c.currentTime; bell(c, hz(15 + i * 4), t, 1.2, 0.22); pluck(c, hz(27 + i * 4), t + 0.05, 0.06, "sine", 0.5); buzz(15); },
  mic() { const c = ac(); if (!c) return; pluck(c, hz(10), c.currentTime, 0.1, "sine", 0.12); },
};
