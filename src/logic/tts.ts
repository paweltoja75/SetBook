// Czytanie na głos po polsku: na telefonie systemowy syntezator Androida (TextToSpeech), w przeglądarce Web Speech API.
import { Capacitor } from '@capacitor/core';
import { TextToSpeech } from '@capacitor-community/text-to-speech';

export interface Voice { index: number; name: string }
let stopped = false;

/** Polskie głosy zainstalowane w telefonie (indeksy jak w getSupportedVoices). */
export async function polishVoices(): Promise<Voice[]> {
  try {
    if (Capacitor.isNativePlatform()) {
      const { voices } = await TextToSpeech.getSupportedVoices();
      return voices.map((v, index) => ({ index, name: v.name, lang: v.lang })).filter(v => v.lang?.toLowerCase().startsWith('pl')).map(({ index, name }) => ({ index, name }));
    }
    const all = window.speechSynthesis?.getVoices() || [];
    return all.map((v, index) => ({ index, name: v.name, lang: v.lang })).filter(v => v.lang.toLowerCase().startsWith('pl')).map(({ index, name }) => ({ index, name }));
  } catch { return []; }
}

/** Mówi tekst i czeka do końca wypowiedzi. Gdy syntezator milczy, kończy po szacowanym czasie. */
export async function speak(text: string, opts: { voice?: number; rate?: number } = {}): Promise<void> {
  stopped = false;
  const rate = opts.rate ?? 0.9;
  const guess = new Promise<void>(r => setTimeout(r, 1200 + text.length * 75 / rate));
  let p: Promise<unknown>;
  if (Capacitor.isNativePlatform()) {
    p = TextToSpeech.speak({ text, lang: 'pl-PL', rate, pitch: 0.95, volume: 1, voice: opts.voice, category: 'playback', queueStrategy: 0 }).catch(() => {});
  } else if (window.speechSynthesis) {
    p = new Promise<void>(res => {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'pl-PL'; u.rate = rate; u.pitch = 0.95;
      const v = opts.voice !== undefined ? speechSynthesis.getVoices()[opts.voice] : undefined;
      if (v) u.voice = v;
      u.onend = () => res(); u.onerror = () => res();
      speechSynthesis.speak(u);
    });
  } else p = guess;
  await Promise.race([p, guess.then(() => new Promise(r => setTimeout(r, 4000)))]);
}

export function stopSpeaking() {
  stopped = true;
  if (Capacitor.isNativePlatform()) TextToSpeech.stop().catch(() => {});
  else window.speechSynthesis?.cancel();
}
export const wasStopped = () => stopped;
