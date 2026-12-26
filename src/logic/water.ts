// Woda i kreatyna na pasku powiadomień i przypomnienia na zegarek. Część natywna: native/water (działa też przy zamkniętej aplikacji).
import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { initNotifications, isNative } from '../native';
import { flush, getState, todayStr, update } from '../store';
import { capsules, grams } from './creatine';
import type { AppState } from '../types';

export type BarItem = 'water' | 'creatine';
interface WaterPlugin {
  sync(o: { item: BarItem; date: string; ml: number; targetMl: number; skipped: boolean; bar: boolean; remind: boolean; everyMin: number; fromMin: number; toMin: number; dose?: string; caps?: string }): Promise<void>;
  take(o: { item: BarItem }): Promise<{ days: Record<string, number> }>;
  test(o: { item: BarItem }): Promise<{ sent: boolean }>;
  addListener(ev: 'added', fn: () => void): Promise<PluginListenerHandle>;
}
const Water = registerPlugin<WaterPlugin>('Water');

const min = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h || 0) * 60 + (m || 0); };

/** Wszystko, od czego zależą powiadomienia (dla dzisiejszego dnia). Ilości ×1000: woda w ml, kreatyna w tysięcznych dziennej porcji. */
function payload(st: AppState, item: BarItem) {
  const date = todayStr(), log = st.questLog[date] || {}, s = st.settings;
  const q = st.quests.find(x => x.id === item);
  const on = st.onboarded && !!q?.active;
  const base = { item, date, ml: Math.round((log[item] || 0) * 1000), targetMl: Math.round((q?.target || 0) * 1000), skipped: !!log['skip:' + item] };
  return item === 'water'
    ? { ...base, bar: on && s.waterBar, remind: on && s.waterRemind, everyMin: s.waterEveryH * 60, fromMin: min(s.waterFrom), toMin: min(s.waterTo) }
    : { ...base, bar: on && s.creatineBar, remind: on && s.creatineRemind, everyMin: 180, fromMin: min(s.creatineFrom), toMin: 22 * 60, dose: grams(s.creatineG), caps: s.creatineCaps ? capsules(s.creatineCaps) : '' };
}
const ITEMS: BarItem[] = ['water', 'creatine'];
export const waterKey = (st: AppState) => JSON.stringify(ITEMS.map(i => payload(st, i)));

/** Dopisuje do dnia wodę i kreatynę z przycisków na powiadomieniu, potem wysyła aktualny stan na pasek. */
let queue: Promise<void> = Promise.resolve();
export function syncWater(): Promise<void> {
  if (!isNative()) return Promise.resolve();
  queue = queue.then(async () => {
    for (const item of ITEMS) {
      const { days } = await Water.take({ item });
      if (Object.keys(days).length) {
        update(st => {
          Object.entries(days).forEach(([d, ml]) => { const l = (st.questLog[d] ||= {}); const v = Math.round((l[item] || 0) * 100 + ml / 10) / 100; l[item] = item === 'creatine' ? Math.min(1, v) : v; });
        });
        flush(); // aplikacja może być w tle, więc zapis od razu
      }
      await Water.sync(payload(getState(), item));
    }
  }).catch(e => { console.error('Powiadomienia o wodzie i kreatynie', e); });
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
  const { sent } = await Water.test({ item: 'water' });
  return sent ? 'Wysłano. Zegarek powinien zawibrować w kilka sekund.' : 'Powiadomienia GainForm są wyłączone w ustawieniach telefonu.';
}
