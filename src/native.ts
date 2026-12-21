import { Capacitor } from '@capacitor/core';
import { getState } from './store';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Clipboard } from '@capacitor/clipboard';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { LocalNotifications } from '@capacitor/local-notifications';

export const isNative = () => Capacitor.isNativePlatform();

export async function saveOrShare(fileName: string, text: string, mime: string) {
  if (isNative()) {
    const res = await Filesystem.writeFile({ path: fileName, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    try { await Share.share({ title: fileName, url: res.uri, dialogTitle: 'Zapisz lub wyślij kopię' }); } catch { /* anulowano */ }
    return;
  }
  const blob = new Blob([text], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

/** Cicha kopia w Dokumentach telefonu (nadpisywana), żeby dane przetrwały nawet utratę aplikacji. */
export async function autoBackup(text: string): Promise<boolean> {
  if (!isNative()) return false;
  try {
    await Filesystem.writeFile({ path: 'GainForm/gainform-kopia.json', data: text, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
    return true;
  } catch {
    try {
      await Filesystem.writeFile({ path: 'gainform-kopia.json', data: text, directory: Directory.Data, encoding: Encoding.UTF8 });
      return true;
    } catch { return false; }
  }
}

export async function copyText(text: string) {
  if (isNative()) { await Clipboard.write({ string: text }); return; }
  await navigator.clipboard.writeText(text);
}

export function haptic(kind: 'light' | 'medium' | 'success' = 'light') {
  if (!getState().settings.vibrate) return;
  if (!isNative()) { if (navigator.vibrate) navigator.vibrate(kind === 'success' ? [40, 30, 80] : 20); return; }
  if (kind === 'success') Haptics.notification({ type: NotificationType.Success }).catch(() => {});
  else Haptics.impact({ style: kind === 'medium' ? ImpactStyle.Medium : ImpactStyle.Light }).catch(() => {});
}

// ---------- powiadomienia ----------
export const N_WORKOUT = 1, N_REST = 2, N_FOCUS = 3, N_REMIND = 100;
let notifReady: Promise<boolean> | null = null;

export function initNotifications(onTap: (id: number) => void): Promise<boolean> {
  if (!isNative()) return Promise.resolve(false);
  if (notifReady) return notifReady;
  notifReady = (async () => {
    try {
      let p = await LocalNotifications.checkPermissions();
      if (p.display !== 'granted') p = await LocalNotifications.requestPermissions();
      if (p.display !== 'granted') return false;
      await LocalNotifications.createChannel({ id: 'workout', name: 'Trening w toku', importance: 2, visibility: 1, vibration: false });
      // kanał z własnym dźwiękiem końca przerwy (res/raw/koniec_przerwy.mp3); kanałów nie da się zmienić, więc nowy id
      await LocalNotifications.createChannel({ id: 'rest2', name: 'Koniec przerwy', importance: 5, visibility: 1, vibration: true, sound: 'koniec_przerwy.mp3' });
      LocalNotifications.deleteChannel({ id: 'rest' }).catch(() => {});
      await LocalNotifications.createChannel({ id: 'remind', name: 'Przypomnienia', importance: 3, visibility: 1 });
      LocalNotifications.addListener('localNotificationActionPerformed', ev => onTap(ev.notification.id));
      return true;
    } catch { return false; }
  })();
  return notifReady;
}

async function ok() { return notifReady ? notifReady : false; }

export async function notifyOngoing(title: string, body: string) {
  if (!(await ok())) return;
  LocalNotifications.schedule({ notifications: [{ id: N_WORKOUT, channelId: 'workout', title, body, ongoing: true, autoCancel: false, smallIcon: 'ic_stat_setbook' }] }).catch(() => {});
}
export async function notifyRestAt(at: number) {
  if (!(await ok())) return;
  await LocalNotifications.cancel({ notifications: [{ id: N_REST }] }).catch(() => {});
  LocalNotifications.schedule({ notifications: [{ id: N_REST, channelId: 'rest2', title: 'Koniec przerwy 💪', body: 'Czas na kolejną serię.', schedule: { at: new Date(at), allowWhileIdle: true }, smallIcon: 'ic_stat_setbook' }] }).catch(() => {});
}
export async function cancelNotifications(ids: number[]) {
  if (!(await ok())) return;
  LocalNotifications.cancel({ notifications: ids.map(id => ({ id })) }).catch(() => {});
}
export async function scheduleReminders(list: { id: number; title: string; body: string; at: Date }[]) {
  if (!(await ok())) return;
  await LocalNotifications.cancel({ notifications: Array.from({ length: 7 }, (_, i) => ({ id: N_REMIND + i })) }).catch(() => {});
  if (!list.length) return;
  LocalNotifications.schedule({ notifications: list.map(n => ({ id: n.id, channelId: 'remind', title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, smallIcon: 'ic_stat_setbook' })) }).catch(() => {});
}

export async function notifyAt(id: number, title: string, body: string, at: number) {
  if (!(await ok())) return;
  await LocalNotifications.cancel({ notifications: [{ id }] }).catch(() => {});
  LocalNotifications.schedule({ notifications: [{ id, channelId: 'rest2', title, body, schedule: { at: new Date(at), allowWhileIdle: true }, smallIcon: 'ic_stat_setbook' }] }).catch(() => {});
}

let restAudio: HTMLAudioElement | null = null;
/** Dźwięk końca przerwy między seriami (w aplikacji). */
export async function playRestEnd() {
  // Na telefonie z włączonymi powiadomieniami ten sam dźwięk gra powiadomienie końca przerwy, więc nie dublujemy.
  if (isNative() && notifReady && await notifReady) return;
  try {
    restAudio ||= new Audio('sounds/koniec-przerwy.mp3');
    restAudio.currentTime = 0;
    restAudio.play().catch(() => {});
  } catch { /* brak dźwięku */ }
}
