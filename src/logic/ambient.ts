// Dźwięki tła generowane w telefonie (bez nagrań): deszcz, las, pianino, oraz gong na start i koniec.
export type Ambient = 'none' | 'rain' | 'forest' | 'piano';
export const AMBIENTS: [Ambient, string, string][] = [
  ['none', 'Cisza', 'bez dźwięku'], ['rain', 'Deszcz', 'szum za oknem'], ['forest', 'Las', 'wiatr i ptaki'], ['piano', 'Pianino', 'spokojne akordy']
];

let ctx: AudioContext | null = null;
let stopFns: (() => void)[] = [];
const ac = () => (ctx ||= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)());

function noise(c: AudioContext, sec = 4) {
  const b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate); const d = b.getChannelData(0);
  let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } // szum brązowy
  const s = c.createBufferSource(); s.buffer = b; s.loop = true; return s;
}

export function startAmbient(kind: Ambient, volume = 0.5) {
  stopAmbient();
  if (kind === 'none') return;
  const c = ac(); c.resume();
  const out = c.createGain(); out.gain.value = 0; out.connect(c.destination);
  out.gain.linearRampToValueAtTime(volume, c.currentTime + 2);
  const timers: number[] = [];
  if (kind === 'rain' || kind === 'forest') {
    const n = noise(c); const f = c.createBiquadFilter();
    f.type = kind === 'rain' ? 'highpass' : 'lowpass'; f.frequency.value = kind === 'rain' ? 400 : 700;
    const g = c.createGain(); g.gain.value = kind === 'rain' ? 0.9 : 0.5;
    n.connect(f).connect(g).connect(out); n.start();
    if (kind === 'forest') {
      const chirp = () => {
        const o = c.createOscillator(), e = c.createGain(), t = c.currentTime, base = 2200 + Math.random() * 1800;
        o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * (1.2 + Math.random() * .4), t + .12);
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.08, t + .02); e.gain.exponentialRampToValueAtTime(.0001, t + .18);
        o.connect(e).connect(out); o.start(t); o.stop(t + .2);
        timers.push(window.setTimeout(chirp, 700 + Math.random() * 3500));
      };
      chirp();
    }
  } else {
    const chords = [[220, 277, 330], [196, 247, 294], [175, 220, 262], [196, 247, 330]];
    let i = 0;
    const play = () => {
      const t = c.currentTime;
      chords[i++ % chords.length].forEach(fq => {
        const o = c.createOscillator(), e = c.createGain(); o.type = 'sine'; o.frequency.value = fq;
        e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(.12, t + 1.5); e.gain.linearRampToValueAtTime(0, t + 7.5);
        o.connect(e).connect(out); o.start(t); o.stop(t + 8);
      });
      timers.push(window.setTimeout(play, 6000));
    };
    play();
  }
  stopFns.push(() => { timers.forEach(clearTimeout); out.gain.cancelScheduledValues(c.currentTime); out.gain.linearRampToValueAtTime(0, c.currentTime + .8); setTimeout(() => out.disconnect(), 1000); });
}

export function stopAmbient() { stopFns.forEach(f => f()); stopFns = []; }

/** Krótki gong. */
export function bell() {
  try {
    const c = ac(); c.resume(); const t = c.currentTime;
    [528, 792, 1056].forEach((fq, k) => {
      const o = c.createOscillator(), e = c.createGain(); o.frequency.value = fq;
      e.gain.setValueAtTime(.25 / (k + 1), t); e.gain.exponentialRampToValueAtTime(.0001, t + 3.5);
      o.connect(e).connect(c.destination); o.start(t); o.stop(t + 3.6);
    });
  } catch { /* brak dźwięku */ }
}
