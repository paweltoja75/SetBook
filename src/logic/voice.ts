// Dyktowanie posiłku: na telefonie systemowe rozpoznawanie mowy Androida (po polsku), w przeglądarce Web Speech API.
import { Capacitor } from '@capacitor/core';
import { SpeechRecognition } from '@capgo/capacitor-speech-recognition';

export async function listenOnce(prompt = 'Powiedz, co zjadłeś'): Promise<string> {
  if (Capacitor.isNativePlatform()) {
    const a = await SpeechRecognition.available().catch(() => ({ available: false }));
    if (!a.available) throw new Error('Rozpoznawanie mowy jest niedostępne na tym telefonie. Wpisz posiłek ręcznie.');
    const p = await SpeechRecognition.requestPermissions();
    if (p.speechRecognition !== 'granted') throw new Error('Brak zgody na mikrofon. Włącz ją w ustawieniach aplikacji.');
    const r = await SpeechRecognition.start({ language: 'pl-PL', popup: true, maxResults: 1, partialResults: false, prompt });
    return (r.matches?.[0] || '').trim();
  }
  type Rec = { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onerror: (e: { error: string }) => void; onend: () => void; start: () => void };
  const W = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  const Ctor = W.SpeechRecognition || W.webkitSpeechRecognition;
  if (!Ctor) throw new Error('Ta przeglądarka nie obsługuje dyktowania. Wpisz posiłek ręcznie.');
  return new Promise((resolve, reject) => {
    const r = new Ctor();
    r.lang = 'pl-PL'; r.interimResults = false;
    let text = '';
    r.onresult = e => { text = e.results[0][0].transcript; };
    r.onerror = e => reject(new Error('Nie udało się rozpoznać mowy (' + e.error + ').'));
    r.onend = () => resolve(text.trim());
    r.start();
  });
}
