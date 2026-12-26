// Woda na pasku powiadomień i przypomnienia na zegarek. Część natywna: native/water (działa też przy zamkniętej aplikacji).
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { initNotifications, isNative } from '../native';
import { flush, getState, todayStr, update } from '../store';
import type { AppState } from '../types';

interface WaterPlugin {
  sync(o: { date: string; ml: number; targetMl: number; skipped: boolean; bar: boolean; remind: boolean; everyMin: number; fromMin: number; toMin: number }): Promise<void>;
  take(): Promise<{ days: Record<string, number> }>;
  test(): Promise<{ sent: boolean }>;
  addListener(ev: 'added', fn: () => void): Promise<PluginListenerHandle>;
}
const Water = registerPlugin<WaterPlugin>('Water');

const min = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h || 0) * 60 + (m || 0); };

/** Wszystko, od czego zależą powiadomienia o wodzie (dla dzisiejszego dnia). */
function payload(st: AppState) {
  const date = todayStr(), log = st.questLog[date] || {}, s = st.settings;
  const q = st.quests.find(x => x.id === 'water');
  const on = st.onboarded && !!q?.active;
  return {
    date, ml: Math.round((log.water || 0) * 1000), targetMl: Math.round((q?.target || 0) * 1000), skipped: !!log['skip:water'],
    bar: on && s.waterBar, remind: on && s.waterRemind, everyMin: s.waterEveryH * 60, fromMin: min(s.waterFrom), toMin: min(s.waterTo)
  };
}
export const waterKey = (st: AppState) => JSON.stringify(payload(st));

/** Dopisuje do dnia wodę z przycisków na powiadomieniu, potem wysyła aktualny stan na pasek. */
let queue: Promise<void> = Promise.resolve();
export function syncWater(): Promise<void> {
  if (!isNative()) return Promise.resolve();
  queue = queue.then(async () => {
    const { days } = await Water.take();
    if (Object.keys(days).length) {
      update(st => {
        Object.entries(days).forEach(([d, ml]) => { const l = (st.questLog[d] ||= {}); l.water = Math.round((l.water || 0) * 100 + ml / 10) / 100; });
      });
      flush(); // aplikacja może być w tle, więc zapis od razu
    }
    await Water.sync(payload(getState()));
  }).catch(e => { console.error('Powiadomienie o wodzie', e); });
  return queue;
}

export function onWaterAdded(fn: () => void): () => void {
  if (!isNative()) return () => {};
  const h = Water.addListener('added', fn);
  return () => { h.then(x => x.remove()); };
}

export async function testWatch(): Promise<string> {
  if (!isNative()) return 'Działa tylko w aplikacji na telefonie.';
  await initNotifications(() => {});
  await syncWater();
  const { sent } = await Water.test();
  return sent ? 'Wysłano. Zegarek powinien zawibrować w kilka sekund.' : 'Powiadomienia GainForm są wyłączone w ustawieniach telefonu.';
}
