/* =========================================================================
   Powiadomienia (Android, @capacitor/local-notifications)
   1 – stałe powiadomienie „trening w toku”
   2 – koniec przerwy (działa też przy wygaszonym ekranie)
   100–106 – przypomnienia o treningu na najbliższe 7 dni
   W przeglądarce wszystkie funkcje po cichu nic nie robią.
   ========================================================================= */
const NOTIFY = { ready: false, granted: false };
const N_ID_WORKOUT = 1, N_ID_REST = 2, N_ID_REMIND = 100;

function lnPlugin() { return (typeof getCapPlugin === 'function') ? getCapPlugin('LocalNotifications') : null; }

async function notifyInit() {
  const LN = lnPlugin();
  if (!LN || NOTIFY.ready) return NOTIFY.granted;
  NOTIFY.ready = true;
  try {
    let p = await LN.checkPermissions();
    if (p.display !== 'granted') p = await LN.requestPermissions();
    NOTIFY.granted = p.display === 'granted';
    if (!NOTIFY.granted) return false;
    await LN.createChannel({ id: 'workout', name: 'Trening w toku', importance: 2, visibility: 1, vibration: false });
    await LN.createChannel({ id: 'rest', name: 'Koniec przerwy', importance: 5, visibility: 1, vibration: true });
    await LN.createChannel({ id: 'remind', name: 'Przypomnienia', importance: 3, visibility: 1 });
    LN.addListener('localNotificationActionPerformed', ev => {
      const id = ev && ev.notification && ev.notification.id;
      if (id === N_ID_WORKOUT || id === N_ID_REST) {
        if (typeof resumeWorkout === 'function') resumeWorkout();
      }
    });
  } catch (e) {
    console.warn('Powiadomienia niedostępne', e);
    NOTIFY.granted = false;
  }
  return NOTIFY.granted;
}

async function notifyCancel(ids) {
  const LN = lnPlugin();
  if (!LN || !NOTIFY.granted) return;
  try { await LN.cancel({ notifications: ids.map(id => ({ id })) }); } catch (e) { /* brak */ }
}

async function notifySchedule(list) {
  const LN = lnPlugin();
  if (!LN || !NOTIFY.granted) return;
  try { await LN.schedule({ notifications: list }); } catch (e) { console.warn('schedule', e); }
}

// ---------- trening w toku ----------
function workoutProgressText() {
  const log = state.logs[getLocalDateStr()];
  if (!log || !log.entries) return null;
  const keys = Object.keys(log.entries);
  const exDone = keys.filter(k => (log.entries[k].rows || []).length && log.entries[k].rows.every(r => r.done)).length;
  const sets = keys.reduce((n, k) => n + (log.entries[k].rows || []).length, 0);
  const setsDone = keys.reduce((n, k) => n + (log.entries[k].rows || []).filter(r => r.done).length, 0);
  const cur = keys[SB3.exIndex] ? log.entries[keys[SB3.exIndex]]._name : '';
  const bar = '▰'.repeat(Math.round(setsDone / Math.max(1, sets) * 10)) + '▱'.repeat(10 - Math.round(setsDone / Math.max(1, sets) * 10));
  return {
    title: `${planLabel(log.planId)} · ${exDone}/${keys.length} ćwiczeń`,
    body: `${bar}  ${setsDone}/${sets} serii${cur ? ' · teraz: ' + cur : ''}`
  };
}

let _notifyWorkoutTimer = null;
function notifyWorkoutUpdate() {
  clearTimeout(_notifyWorkoutTimer);
  _notifyWorkoutTimer = setTimeout(async () => {
    const t = workoutProgressText();
    if (!t) return;
    await notifySchedule([{ id: N_ID_WORKOUT, channelId: 'workout', title: t.title, body: t.body, ongoing: true, autoCancel: false, smallIcon: 'ic_stat_setbook' }]);
  }, 300);
}

function notifyWorkoutEnd() {
  clearTimeout(_notifyWorkoutTimer);
  notifyCancel([N_ID_WORKOUT, N_ID_REST]);
}

// ---------- koniec przerwy ----------
function notifyRestAt(endTimestamp) {
  notifyCancel([N_ID_REST]).then(() => notifySchedule([{
    id: N_ID_REST, channelId: 'rest', title: 'Koniec przerwy 💪', body: 'Czas na kolejną serię.',
    schedule: { at: new Date(endTimestamp), allowWhileIdle: true }, smallIcon: 'ic_stat_setbook'
  }]));
}

// ---------- przypomnienia ----------
async function notifyRescheduleReminders() {
  if (!lnPlugin() || !NOTIFY.granted) return;
  const ids = Array.from({ length: 7 }, (_, i) => N_ID_REMIND + i);
  await notifyCancel(ids);
  if (state.settings.remindersOn === false) return;
  const [hh, mm] = String(state.settings.reminderTime || '17:00').split(':').map(Number);
  const g = (typeof computeGame === 'function') ? computeGame() : null;
  const list = [];
  const today = getLocalDateStr();
  for (let i = 0; i < 7; i++) {
    const at = new Date(); at.setDate(at.getDate() + i); at.setHours(hh || 17, mm || 0, 0, 0);
    if (at <= new Date()) continue;
    const ds = getLocalDateStr(at);
    if (ds === today && state.logs[today] && dayHasDoneSets(state.logs[today])) continue;
    const next = planLabel(autoNextPlanId(ds));
    let body = 'Nie przerywaj serii, wystarczy zacząć.';
    if (g && i === 0) {
      const left = Math.max(0, g.target - g.thisWeekCount);
      body = left > 0 ? `Do utrzymania serii brakuje ${left} ${left === 1 ? 'treningu' : 'treningów'} w tym tygodniu.` : 'Cel tygodnia zaliczony. Każdy trening to dodatkowe XP!';
    }
    list.push({ id: N_ID_REMIND + i, channelId: 'remind', title: `Dziś: ${next}`, body, schedule: { at, allowWhileIdle: true }, smallIcon: 'ic_stat_setbook' });
  }
  await notifySchedule(list);
}

// ---------- podpięcie do reszty aplikacji ----------
(function hookNotifications() {
  if (!lnPlugin()) return;
  notifyInit().then(ok => { if (ok) notifyRescheduleReminders(); });

  const _start = startRestTimer;
  startRestTimer = function (seconds) {
    _start(seconds);
    if (restEndTimestamp) notifyRestAt(restEndTimestamp);
  };
  if (typeof resetRestTimer === 'function') {
    const _reset = resetRestTimer;
    resetRestTimer = function () { _reset(); notifyCancel([N_ID_REST]); };
  }
  if (typeof toggleRestTimer === 'function') {
    const _toggle = toggleRestTimer;
    toggleRestTimer = function () {
      _toggle();
      if (restRafId && restEndTimestamp) notifyRestAt(restEndTimestamp); else notifyCancel([N_ID_REST]);
    };
  }
  const _render = renderWorkout;
  renderWorkout = function () { _render(); notifyWorkoutUpdate(); };
  const _finish = finishWorkout;
  finishWorkout = function () {
    _finish();
    const log = state.logs[getLocalDateStr()];
    if (log && log.finishedAt) { notifyWorkoutEnd(); notifyRescheduleReminders(); }
  };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) notifyRescheduleReminders(); });
})();
