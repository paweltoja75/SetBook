/* =========================================================================
   SetBook 3.0 — etap 1
   Ekran „Dziś”, tryb treningu (jedno ćwiczenie naraz), podpowiedź ciężaru,
   typy serii (rozgrzewka / robocza / dropset) i podsumowanie treningu.
   Format danych zgodny z wcześniejszymi wersjami: state.logs[data].entries[klucz].rows[]
   Nowe, opcjonalne pola: row.type ('warm' | 'work' | 'drop'), log.startedAt,
   log.finishedAt, log.timeBudget. Nic z istniejących danych nie jest usuwane.
   ========================================================================= */

const SB3 = {
  plannedPlanId: null,   // wybrany plan na dziś (null = automatycznie z rotacji)
  timeBudget: null,      // 60 / 75 / 90 minut (null = wszystko)
  exIndex: 0,            // aktualne ćwiczenie w trybie treningu
  timerId: null,
  xpBefore: 0,
  levelBefore: 1
};

const DAY_NAMES = ['niedziela', 'poniedziałek', 'wtorek', 'środa', 'czwartek', 'piątek', 'sobota'];
const MONTH_NAMES = ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'];
const BIG_LIFTS = ['Przysiad', 'Martwy ciąg', 'Wyciskanie leżąc', 'OHP'];

function sb3Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function fmtKg(w) {
  const n = Number(w) || 0;
  return (Math.round(n * 100) / 100).toString().replace('.', ',');
}
function rowType(r) { return r.type || 'work'; }
function isWorkRow(r) { return rowType(r) === 'work'; }

// ---------- zakres powtórzeń ze schematu, np. "4×5–8", "2–3×10–12", "5×5" ----------
function parseScheme(scheme, fallbackReps) {
  const s = String(scheme || '').replace(/x/gi, '×').replace(/-/g, '–');
  const parts = s.split('×');
  const repPart = (parts[1] || '').trim();
  const m = repPart.match(/(\d+)(?:\s*–\s*(\d+))?/);
  if (!m) {
    const r = Number(fallbackReps) || 8;
    return { minReps: r, maxReps: r };
  }
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  return { minReps: Math.min(a, b), maxReps: Math.max(a, b) };
}

// ---------- historia ćwiczenia ----------
function getExerciseSessions(name, beforeDate) {
  const out = [];
  Object.keys(state.logs).sort().reverse().forEach(d => {
    if (beforeDate && d >= beforeDate) return;
    const entries = state.logs[d].entries || {};
    Object.values(entries).forEach(ent => {
      if (!ent || ent._name !== name) return;
      const rows = (ent.rows || []).filter(r => r.done && Number(r.r) > 0);
      if (rows.length) out.push({ date: d, rows });
    });
  });
  return out;
}

function bestWeightEver(name, beforeDate) {
  let best = 0;
  getExerciseSessions(name, beforeDate).forEach(s => s.rows.forEach(r => {
    if (isWorkRow(r) || rowType(r) === 'drop') best = Math.max(best, Number(r.w) || 0);
  }));
  return best;
}

// ciężar roboczy = ciężar, z którym zrobiono najwięcej serii (remis → cięższy)
function workingWeightOf(rows) {
  const work = rows.filter(isWorkRow);
  const cnt = {};
  work.forEach(r => { const w = Number(r.w) || 0; cnt[w] = (cnt[w] || 0) + 1; });
  let bestW = null, bestC = 0;
  Object.keys(cnt).forEach(k => {
    const w = Number(k), c = cnt[k];
    if (c > bestC || (c === bestC && w > bestW)) { bestW = w; bestC = c; }
  });
  return { weight: bestW, sets: work.filter(r => (Number(r.w) || 0) === bestW) };
}

function weightIncrement(name) {
  const n = name.toLowerCase();
  if (BIG_LIFTS.includes(name) || n.includes('sztang')) return 2.5;
  if (n.includes('bokiem') || n.includes('wznos')) return 1;
  return 2.5;
}

function roundTo(w, step) { return Math.round(w / step) * step; }

/* Silnik progresji. Zwraca { weight, reps, sets, kind: 'up'|'same'|'down'|'reps'|'new', text } */
function suggestForExercise(name, ex, beforeDate) {
  const { minReps, maxReps } = parseScheme(ex.scheme, ex.targetReps);
  const targetSets = ex.sets || 3;
  const sessions = getExerciseSessions(name, beforeDate);
  if (!sessions.length) {
    return { weight: null, reps: maxReps, sets: targetSets, kind: 'new', minReps, maxReps, text: 'Pierwszy raz: wybierz ciężar na ' + maxReps + ' powt. z zapasem 2' };
  }
  const last = sessions[0];
  const ww = workingWeightOf(last.rows);
  const w = ww.weight || 0;
  const sets = ww.sets;
  const allTop = sets.length >= targetSets && sets.every(r => Number(r.r) >= maxReps);
  const failedNow = sets.some(r => Number(r.r) < minReps);
  let failedBefore = false;
  if (sessions[1]) {
    const prev = workingWeightOf(sessions[1].rows);
    failedBefore = prev.weight === w && prev.sets.some(r => Number(r.r) < minReps);
  }
  if (w <= 0) {
    // ćwiczenie z masą ciała: progresja powtórzeniami
    const bestReps = Math.max(...sets.map(r => Number(r.r) || 0), 0);
    return { weight: 0, reps: Math.max(minReps, bestReps + 1), sets: targetSets, kind: 'reps', minReps, maxReps, text: 'Masa ciała: spróbuj ' + (bestReps + 1) + ' powt.' };
  }
  if (allTop) {
    const inc = weightIncrement(name);
    const nw = roundTo(w + inc, inc >= 2.5 ? 2.5 : 0.5);
    return { weight: nw, reps: minReps, sets: targetSets, kind: 'up', minReps, maxReps, text: '+' + fmtKg(nw - w) + ' kg: ostatnio wszystkie serie na ' + fmtKg(w) + ' kg' };
  }
  if (failedNow && failedBefore) {
    const nw = Math.max(0, roundTo(w * 0.9, 2.5));
    return { weight: nw, reps: maxReps, sets: targetSets, kind: 'down', minReps, maxReps, text: 'Lżej o 10%: dwa razy z rzędu poniżej ' + minReps + ' powt.' };
  }
  const bestReps = Math.max(...sets.map(r => Number(r.r) || 0), 0);
  return { weight: w, reps: Math.min(maxReps, Math.max(minReps, bestReps)), sets: targetSets, kind: 'same', minReps, maxReps, text: 'Ten sam ciężar: dobij do ' + targetSets + '×' + maxReps };
}

function lastSummaryText(name, beforeDate) {
  const s = getExerciseSessions(name, beforeDate)[0];
  if (!s) return 'brak wcześniejszych serii';
  const work = s.rows.filter(isWorkRow);
  const rows = work.length ? work : s.rows;
  return rows.map(r => fmtKg(r.w) + '×' + r.r).join(', ') + ' (' + s.date.slice(8, 10) + '.' + s.date.slice(5, 7) + ')';
}

// ---------- rotacja A-B-A ----------
function lastABSession(beforeDate) {
  const dates = Object.keys(state.logs).filter(d => !beforeDate || d < beforeDate).sort().reverse();
  for (const d of dates) {
    const l = state.logs[d];
    if ((l.planId === 'A' || l.planId === 'B') && dayHasDoneSets(l)) return { date: d, log: l };
  }
  return null;
}
function dayHasDoneSets(l) {
  return Object.values(l.entries || {}).some(e => (e.rows || []).some(r => r.done));
}
function autoNextPlanId(today) {
  const last = lastABSession(today);
  if (!last) return 'A';
  return last.log.planId === 'A' ? 'B' : 'A';
}
function mainLiftFor(planId, today) {
  const dates = Object.keys(state.logs).filter(d => d < today).sort().reverse();
  for (const d of dates) {
    const l = state.logs[d];
    if (l.planId === planId && l.mainLift && dayHasDoneSets(l)) return l.mainLift;
  }
  return planId === 'B' ? 'Martwy ciąg' : 'Przysiad';
}

function planExercises(planId, mainLift) {
  if (planId === 'A' || planId === 'B') {
    return BASE_PLANS[planId].map(e => ({ ...e, displayName: e.isMain ? (mainLift || e.name) : e.name }));
  }
  const cp = state.customPlans.find(p => p.id === planId);
  return cp ? cp.exercises.map(e => ({ ...e, displayName: e.name, priority: e.priority || 'req' })) : [];
}

// 60 min = obowiązkowe, 75 = + jedno opcjonalne, 90+ = wszystko (z planu treningowego)
function applyTimeBudget(exs, budget) {
  if (!budget || budget >= 90) return exs;
  const req = exs.filter(e => e.priority !== 'opt');
  const opt = exs.filter(e => e.priority === 'opt');
  if (budget <= 60) return req;
  return req.concat(opt.slice(0, 1));
}

function planLabel(planId) {
  if (planId === 'A' || planId === 'B') return 'Trening ' + planId;
  const cp = state.customPlans.find(p => p.id === planId);
  return cp ? cp.name : 'Trening';
}

function entryKeyFor(ex) { return ex.id + '_' + ex.displayName; }

// =========================================================================
// EKRAN „DZIŚ”
// =========================================================================
function renderToday() {
  const el = document.getElementById('todayContent');
  if (!el) return;
  const today = getLocalDateStr();
  const now = new Date();
  const g = (typeof computeGame === 'function') ? computeGame() : null;
  const log = state.logs[today];
  const inProgress = log && log.startedAt && !log.finishedAt;
  const doneToday = log && dayHasDoneSets(log) && (!log.startedAt || log.finishedAt);

  const planId = SB3.plannedPlanId || (inProgress ? log.planId : autoNextPlanId(today));
  const mainLift = (inProgress && log.mainLift) ? log.mainLift : mainLiftFor(planId, today);
  const budget = SB3.timeBudget || state.settings.timeBudget || 90;
  const exs = applyTimeBudget(planExercises(planId, mainLift), budget);
  const isAuto = !SB3.plannedPlanId && !inProgress;

  document.getElementById('todayTitle').textContent = 'DZIŚ';
  document.getElementById('todayDate').textContent = DAY_NAMES[now.getDay()] + ', ' + now.getDate() + ' ' + MONTH_NAMES[now.getMonth()];

  let html = '';
  if (g) {
    const dn = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So', 'Nd'];
    html += `<div class="card week-mini" onclick="switchTab('stats', document.getElementById('navStatsBtn'))">
      <div class="wm-head"><span>🔥 Seria: <b>${g.streak}</b> tyg.</span><small>${g.thisWeekCount}/${g.target} w tym tygodniu</small></div>
      <div class="sw-days">${g.weekDays.map((d, i) => `<div>${dn[i]}<i class="${d.done ? 'on' : ''} ${d.today ? 'today' : ''}">${d.done ? '✓' : ''}</i></div>`).join('')}</div>
    </div>`;
  }

  if (doneToday && !SB3.plannedPlanId) {
    const sum = sessionSummary(today);
    html += `<div class="card today-done">
      <div class="td-badge">✓ TRENING ZROBIONY</div>
      <div class="display td-title">${sb3Esc(planLabel(log.planId))}</div>
      <div class="td-stats">
        <div><b class="display">${sum.sets}</b><small>serii</small></div>
        <div><b class="display">${fmtTon(sum.tonnage)}</b><small>tonaż</small></div>
        <div><b class="display">${sum.prs.length}</b><small>rekordy</small></div>
        <div><b class="display">${log.workoutMinutes || '–'}</b><small>minut</small></div>
      </div>
      <div class="td-actions">
        <button class="btn-secondary" onclick="openDayInDiary('${today}')">Edytuj w dzienniku</button>
        <button class="btn-secondary" onclick="SB3.plannedPlanId='${autoNextPlanId(today) === log.planId ? (log.planId === 'A' ? 'B' : 'A') : autoNextPlanId(today)}';renderToday()">Dodatkowy trening</button>
      </div>
      <p class="td-next">Następny w rotacji: <b>${planLabel(log.planId === 'A' ? 'B' : (log.planId === 'B' ? 'A' : autoNextPlanId(today)))}</b></p>
    </div>`;
    el.innerHTML = html;
    return;
  }

  // wybór planu
  const pills = ['A', 'B'].concat(state.customPlans.map(p => p.id)).map(id =>
    `<button class="pill ${id === planId ? 'active' : ''}" onclick="SB3.plannedPlanId='${id}';renderToday()">${sb3Esc(planLabel(id))}</button>`).join('');
  const budgets = [60, 75, 90].map(b => `<button class="pill ${b === budget ? 'active' : ''}" onclick="setTimeBudget(${b})">${b} min</button>`).join('');

  const rows = exs.map(ex => {
    const sug = suggestForExercise(ex.displayName, ex, today);
    const icon = { up: '▲', down: '▼', same: '=', reps: '+1', new: '★' }[sug.kind];
    const w = sug.weight === null ? '?' : (sug.weight === 0 ? 'MC' : fmtKg(sug.weight) + ' kg');
    return `<div class="tp-row">
      <span class="tp-ico">${ICONS[ex.displayName === 'Martwy ciąg' ? 'deadlift' : (ex.icon || 'squat')] || ''}</span>
      <div class="tp-main"><div class="tp-name">${sb3Esc(ex.displayName)} ${ex.priority === 'opt' ? '<span class="tp-opt">opc.</span>' : ''}</div>
        <div class="tp-sub">${sb3Esc(ex.scheme || '')}</div></div>
      <span class="tp-sug k-${sug.kind}"><i>${icon}</i>${w}</span>
    </div>`;
  }).join('');

  html += `<div class="card today-plan">
    <div class="tp-head">
      <div><div class="tp-kicker">${inProgress ? 'W TRAKCIE' : (isAuto ? 'NASTĘPNY W ROTACJI' : 'WYBRANY PLAN')}</div>
      <div class="display tp-title">${sb3Esc(planLabel(planId))}</div>
      ${(planId === 'A' || planId === 'B') ? `<button class="tp-main-lift" onclick="toggleTodayMainLift('${planId}')">Główny bój: ${sb3Esc(mainLift)} ⇄</button>` : ''}</div>
      <div class="tp-count"><b class="display">${exs.length}</b><small>ćwiczeń</small></div>
    </div>
    ${inProgress ? '' : `<div class="pill-row">${pills}</div><div class="pill-row tp-budget"><span>Czas:</span>${budgets}</div>`}
    <div class="tp-list">${rows || '<p class="muted-p">Ten plan nie ma ćwiczeń. Dodaj je w zakładce Plany.</p>'}</div>
    <button class="btn-start display" ${exs.length ? '' : 'disabled'} onclick="${inProgress ? 'resumeWorkout()' : `startWorkout('${planId}')`}">${inProgress ? '▶ WRÓĆ DO TRENINGU' : '▶ START TRENINGU'}</button>
    <p class="tp-legend"><span class="k-up">▲ więcej</span> <span class="k-same">= ten sam</span> <span class="k-down">▼ lżej</span> <span class="k-new">★ nowe</span> · podpowiedź na podstawie ostatniego treningu</p>
  </div>`;

  html += `<div class="card quick-tiles">
    <button onclick="openDayInDiary('${today}')"><b>📓</b>Dziennik dnia</button>
    <button onclick="switchTab('history', document.getElementById('navHistoryBtn'))"><b>📈</b>Progres</button>
    <button onclick="openToolsModal()"><b>🧮</b>Kalkulatory</button>
  </div>`;
  el.innerHTML = html;
}

function setTimeBudget(b) {
  SB3.timeBudget = b;
  state.settings.timeBudget = b;
  saveState(false);
  renderToday();
}

function toggleTodayMainLift(planId) {
  const today = getLocalDateStr();
  const cur = mainLiftFor(planId, today);
  const next = cur === 'Przysiad' ? 'Martwy ciąg' : 'Przysiad';
  // zapamiętujemy wybór na dzisiejszym dniu, ale bez tworzenia serii
  const log = getDayLog(today);
  log.planId = planId;
  log.mainLift = next;
  SB3.plannedPlanId = planId;
  saveState(false);
  SB3._mainOverride = next;
  renderToday();
}

const _origMainLiftFor = mainLiftFor;
mainLiftFor = function (planId, today) {
  const l = state.logs[today];
  if (l && l.planId === planId && SB3._mainOverride) return SB3._mainOverride;
  return _origMainLiftFor(planId, today);
};

function openDayInDiary(dateStr) {
  document.getElementById('datePicker').value = dateStr;
  currentDate = dateStr;
  switchTab('workout', document.getElementById('navWorkoutBtn'));
}

function fmtTon(kg) {
  return kg >= 1000 ? (kg / 1000).toFixed(1).replace('.', ',') + ' t' : Math.round(kg) + ' kg';
}

// =========================================================================
// TRYB TRENINGU
// =========================================================================
function startWorkout(planId) {
  const today = getLocalDateStr();
  const g = computeGame();
  SB3.xpBefore = g.xp; SB3.levelBefore = g.level;
  const log = getDayLog(today);
  const mainLift = mainLiftFor(planId, today);
  const budget = SB3.timeBudget || state.settings.timeBudget || 90;
  const exs = applyTimeBudget(planExercises(planId, mainLift), budget);
  // jeśli dzień ma tylko puste, automatycznie utworzone serie z innego planu — czyścimy je
  if (!dayHasDoneSets(log)) log.entries = {};
  log.planId = planId;
  log.mainLift = mainLift;
  log.startedAt = log.startedAt || Date.now();
  log.finishedAt = null;
  log.timeBudget = budget;
  log.order = exs.map(entryKeyFor);
  exs.forEach(ex => {
    const key = entryKeyFor(ex);
    if (log.entries[key]) return;
    const sug = suggestForExercise(ex.displayName, ex, today);
    const w = sug.weight === null ? 0 : sug.weight;
    log.entries[key] = {
      _name: ex.displayName,
      rows: Array.from({ length: sug.sets }, () => ({ w, r: sug.reps, done: false, type: 'work' }))
    };
  });
  SB3.exIndex = 0;
  SB3.plannedPlanId = null;
  currentDate = today;
  document.getElementById('datePicker').value = today;
  saveState(true);
  openWorkoutOverlay();
}

function resumeWorkout() {
  const today = getLocalDateStr();
  const log = state.logs[today];
  if (!log) return;
  const g = computeGame();
  SB3.xpBefore = SB3.xpBefore || g.xp; SB3.levelBefore = SB3.levelBefore || g.level;
  currentDate = today;
  const firstOpen = workoutKeys(log).findIndex(k => (log.entries[k].rows || []).some(r => !r.done));
  SB3.exIndex = Math.max(0, firstOpen);
  openWorkoutOverlay();
}

function workoutKeys(log) {
  const keys = (log.order || []).filter(k => log.entries[k]);
  Object.keys(log.entries).forEach(k => { if (!keys.includes(k)) keys.push(k); });
  return keys;
}

function openWorkoutOverlay() {
  document.getElementById('workoutOverlay').classList.add('open');
  document.body.classList.add('wo-open');
  renderWorkout();
  clearInterval(SB3.timerId);
  SB3.timerId = setInterval(updateWorkoutClock, 1000);
}

function closeWorkoutOverlay() {
  document.getElementById('workoutOverlay').classList.remove('open');
  document.body.classList.remove('wo-open');
  clearInterval(SB3.timerId);
  renderToday();
  renderHero();
}

function updateWorkoutClock() {
  const log = state.logs[getLocalDateStr()];
  const el = document.getElementById('woClock');
  if (!log || !el || !log.startedAt) return;
  const sec = Math.floor((Date.now() - log.startedAt) / 1000);
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  el.textContent = (h ? h + ':' : '') + String(m).padStart(h ? 2 : 1, '0') + ':' + String(s).padStart(2, '0');
}

function findPlanEx(log, key) {
  const exs = planExercises(log.planId, log.mainLift);
  return exs.find(e => entryKeyFor(e) === key) || { scheme: '', sets: 3, targetReps: 8, displayName: log.entries[key]._name };
}

function renderWorkout() {
  const today = getLocalDateStr();
  const log = state.logs[today];
  const body = document.getElementById('woBody');
  if (!log || !body) return;
  const keys = workoutKeys(log);
  if (!keys.length) { body.innerHTML = '<p class="muted-p">Brak ćwiczeń.</p>'; return; }
  SB3.exIndex = Math.min(Math.max(0, SB3.exIndex), keys.length - 1);
  const key = keys[SB3.exIndex];
  const ent = log.entries[key];
  const ex = findPlanEx(log, key);
  const name = ent._name;
  const sug = suggestForExercise(name, ex, today);
  const best = bestWeightEver(name, today);
  const mg = inferMuscleGroup(name, ex.muscle);
  const mgClass = ['nogi', 'klatka', 'plecy', 'barki', 'biceps', 'triceps', 'brzuch'].includes(mg) ? mg : 'ogolne';

  document.getElementById('woTitle').textContent = planLabel(log.planId);
  document.getElementById('woDots').innerHTML = keys.map((k, i) => {
    const rows = log.entries[k].rows || [];
    const done = rows.length && rows.every(r => r.done);
    return `<i class="${i === SB3.exIndex ? 'cur' : ''} ${done ? 'done' : ''}" onclick="SB3.exIndex=${i};renderWorkout()"></i>`;
  }).join('');

  const typeLbl = { warm: 'R', work: '', drop: 'D' };
  let workNo = 0;
  const rowsHtml = ent.rows.map((r, i) => {
    const t = rowType(r);
    if (t === 'work') workNo++;
    const lbl = t === 'work' ? workNo : typeLbl[t];
    const isPR = r.done && t !== 'warm' && Number(r.w) > best && best > 0;
    return `<div class="wo-set ${r.done ? 'done' : ''} t-${t}">
      <button class="wo-type" onclick="cycleSetType('${key}', ${i})" title="Typ serii">${lbl}</button>
      <div class="wo-step">
        <button onclick="woStep('${key}', ${i}, 'w', -${weightIncrement(name)})">−</button>
        <input type="number" inputmode="decimal" step="0.5" value="${r.w}" onchange="woSet('${key}', ${i}, 'w', this.value)" />
        <span>kg</span>
        <button onclick="woStep('${key}', ${i}, 'w', ${weightIncrement(name)})">+</button>
      </div>
      <div class="wo-step reps">
        <button onclick="woStep('${key}', ${i}, 'r', -1)">−</button>
        <input type="number" inputmode="numeric" value="${r.r}" onchange="woSet('${key}', ${i}, 'r', this.value)" />
        <button onclick="woStep('${key}', ${i}, 'r', 1)">+</button>
      </div>
      <button class="wo-check" onclick="woToggle('${key}', ${i})">${isPR ? '🏆' : '✓'}</button>
    </div>`;
  }).join('');

  const doneCount = ent.rows.filter(r => r.done).length;
  const isLast = SB3.exIndex === keys.length - 1;
  body.innerHTML = `
    <div class="wo-ex mg-${mgClass}">
      <div class="ex-banner">
        <div class="stickman-box">${ICONS[name === 'Martwy ciąg' ? 'deadlift' : (ex.icon || 'squat')] || ''}</div>
        <div class="wo-pos">Ćwiczenie ${SB3.exIndex + 1} z ${keys.length} · ${doneCount}/${ent.rows.length} serii</div>
        <div class="ex-title">${sb3Esc(name)}</div>
        <div class="ex-meta">Cel: <b>${sb3Esc(ex.scheme || '')}</b>${best ? ' · rekord ' + fmtKg(best) + ' kg' : ''}</div>
      </div>
    </div>
    <div class="wo-info">
      <div><small>OSTATNIO</small>${sb3Esc(lastSummaryText(name, today))}</div>
      <div class="k-${sug.kind}"><small>PODPOWIEDŹ</small>${sb3Esc(sug.text)}</div>
    </div>
    <div class="wo-head-row"><span></span><span>Ciężar</span><span>Powt.</span><span></span></div>
    ${rowsHtml}
    <div class="wo-row-actions">
      <button class="btn-secondary" onclick="addWarmups('${key}')">+ Rozgrzewka</button>
      <button class="btn-secondary" onclick="woAddSet('${key}')">+ Seria</button>
      ${ent.rows.length > 1 ? `<button class="btn-secondary" onclick="woRemoveSet('${key}')">− Seria</button>` : ''}
      <button class="btn-secondary" onclick="openPlateCalc(${Number((ent.rows.find(r => !r.done) || ent.rows[ent.rows.length - 1]).w) || 0})">Talerze</button>
    </div>
    <p class="wo-hint">Dotknij numeru serii, aby oznaczyć ją jako <b>R</b> (rozgrzewka) lub <b>D</b> (dropset). Rozgrzewka nie liczy się do rekordów.</p>
    <div class="wo-nav">
      <button class="btn-secondary" ${SB3.exIndex === 0 ? 'disabled' : ''} onclick="SB3.exIndex--;renderWorkout()">← Poprzednie</button>
      ${isLast ? '<button class="btn-start display" onclick="finishWorkout()">ZAKOŃCZ TRENING</button>'
        : '<button class="btn-start display" onclick="SB3.exIndex++;renderWorkout();window.scrollTo(0,0)">DALEJ →</button>'}
    </div>
    <div class="wo-notes">
      <textarea placeholder="Notatka z treningu (samopoczucie, technika)…" oninput="woNotes(this.value)">${sb3Esc(log.notes || '')}</textarea>
    </div>`;
  updateWorkoutClock();
}

function woLog() { return state.logs[getLocalDateStr()]; }

function woStep(key, i, field, delta) {
  const r = woLog().entries[key].rows[i];
  r[field] = Math.max(0, Math.round(((Number(r[field]) || 0) + delta) * 100) / 100);
  if (field === 'w') propagateWeight(key, i);
  saveState(true);
  renderWorkout();
}
function woSet(key, i, field, val) {
  const r = woLog().entries[key].rows[i];
  r[field] = Math.max(0, Number(String(val).replace(',', '.')) || 0);
  if (field === 'w') propagateWeight(key, i);
  saveState(true);
  renderWorkout();
}
// zmiana ciężaru w serii roboczej przenosi się na kolejne, jeszcze niezrobione serie robocze
function propagateWeight(key, i) {
  const rows = woLog().entries[key].rows;
  if (!isWorkRow(rows[i])) return;
  for (let j = i + 1; j < rows.length; j++) {
    if (!rows[j].done && isWorkRow(rows[j])) rows[j].w = rows[i].w;
  }
}
function woToggle(key, i) {
  const log = woLog();
  const r = log.entries[key].rows[i];
  r.done = !r.done;
  const name = log.entries[key]._name;
  if (r.done && rowType(r) !== 'warm') {
    const best = bestWeightEver(name, getLocalDateStr());
    if (best > 0 && Number(r.w) > best) {
      showToast('🏆 Nowy rekord: ' + name + ' ' + fmtKg(r.w) + ' kg!');
      if (navigator.vibrate) navigator.vibrate([60, 40, 120]);
    }
  }
  saveState(true);
  renderWorkout();
  if (r.done && state.settings.autoRestOnCheck !== false) {
    startRestTimer(restDurationSec);
  }
}
function cycleSetType(key, i) {
  const r = woLog().entries[key].rows[i];
  const order = ['work', 'warm', 'drop'];
  r.type = order[(order.indexOf(rowType(r)) + 1) % order.length];
  saveState(true);
  renderWorkout();
}
function woAddSet(key) {
  const rows = woLog().entries[key].rows;
  const last = rows[rows.length - 1] || { w: 0, r: 8 };
  rows.push({ w: last.w, r: last.r, done: false, type: 'work' });
  saveState(true);
  renderWorkout();
}
function woRemoveSet(key) {
  const rows = woLog().entries[key].rows;
  const idx = rows.map(r => r.done).lastIndexOf(false);
  rows.splice(idx >= 0 ? idx : rows.length - 1, 1);
  saveState(true);
  renderWorkout();
}
// serie rozgrzewkowe: pusty gryf / 40% / 60% / 80% ciężaru roboczego
function addWarmups(key) {
  const rows = woLog().entries[key].rows;
  if (rows.some(r => rowType(r) === 'warm')) { showToast('Rozgrzewka już dodana'); return; }
  const work = rows.find(isWorkRow);
  const w = Number(work && work.w) || 0;
  if (w < 30) { showToast('Przy tym ciężarze rozgrzewka nie jest potrzebna'); return; }
  const warm = [];
  const bar = 20;
  warm.push({ w: bar, r: 10, done: false, type: 'warm' });
  [[0.4, 5], [0.6, 3], [0.8, 2]].forEach(([p, reps]) => {
    const ww = roundTo(w * p, 2.5);
    if (ww > bar && ww < w) warm.push({ w: ww, r: reps, done: false, type: 'warm' });
  });
  rows.unshift(...warm);
  saveState(true);
  renderWorkout();
}
function woNotes(text) {
  woLog().notes = text;
  saveState(true);
}

function finishWorkout() {
  const log = woLog();
  const undone = Object.values(log.entries).reduce((n, e) => n + (e.rows || []).filter(r => !r.done).length, 0);
  if (undone > 0 && !confirm(`Masz ${undone} niezaliczonych serii. Zakończyć trening? (Niezaliczone serie zostaną usunięte.)`)) return;
  // usuwamy niezrobione serie i puste ćwiczenia, żeby nie zaśmiecały historii
  Object.keys(log.entries).forEach(k => {
    log.entries[k].rows = (log.entries[k].rows || []).filter(r => r.done);
    if (!log.entries[k].rows.length) delete log.entries[k];
  });
  log.finishedAt = Date.now();
  if (typeof log.workoutMinutes !== 'number') {
    log.workoutMinutes = Math.max(1, Math.round((log.finishedAt - log.startedAt) / 60000));
  }
  saveState(true);
  document.getElementById('workoutOverlay').classList.remove('open');
  clearInterval(SB3.timerId);
  if (typeof resetRestTimer === 'function') resetRestTimer();
  showWorkoutSummary(getLocalDateStr());
}

function sessionSummary(dateStr) {
  const log = state.logs[dateStr];
  let sets = 0, tonnage = 0;
  const prs = [];
  Object.values(log.entries || {}).forEach(ent => {
    const best = bestWeightEver(ent._name, dateStr);
    let top = 0;
    (ent.rows || []).forEach(r => {
      if (!r.done) return;
      sets++;
      tonnage += (Number(r.w) || 0) * (Number(r.r) || 0);
      if (rowType(r) !== 'warm') top = Math.max(top, Number(r.w) || 0);
    });
    if (best > 0 && top > best) prs.push({ name: ent._name, from: best, to: top });
  });
  return { sets, tonnage, prs };
}

function previousSameSession(dateStr, planId) {
  const dates = Object.keys(state.logs).filter(d => d < dateStr).sort().reverse();
  for (const d of dates) if (state.logs[d].planId === planId && dayHasDoneSets(state.logs[d])) return d;
  return null;
}

function showWorkoutSummary(dateStr) {
  const log = state.logs[dateStr];
  const sum = sessionSummary(dateStr);
  const g = computeGame();
  const gained = Math.max(0, g.xp - (SB3.xpBefore || g.xp));
  const levelUp = g.level > (SB3.levelBefore || g.level);
  const prev = previousSameSession(dateStr, log.planId);
  let cmp = '';
  if (prev) {
    const ps = sessionSummary(prev);
    const diff = sum.tonnage - ps.tonnage;
    cmp = `<div class="sum-cmp ${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '▲' : '▼'} ${fmtTon(Math.abs(diff))} tonażu względem ${prev.slice(8, 10)}.${prev.slice(5, 7)}</div>`;
  }
  document.getElementById('summaryBody').innerHTML = `
    ${levelUp ? `<div class="lvl-up display">AWANS! LV ${g.level}</div>` : ''}
    <div class="sum-kicker mono">TRENING ZAKOŃCZONY</div>
    <div class="display sum-title">${sb3Esc(planLabel(log.planId))}</div>
    <div class="sum-xp display">+${gained} XP</div>
    <div class="xp-segs full">${Array.from({ length: 12 }, (_, i) => `<i class="${i < Math.round(g.xpInLevel / g.xpNeed * 12) ? 'on' : ''}"></i>`).join('')}</div>
    <div class="xp-lbl full"><span>LV ${g.level} · ${g.xpInLevel}/${g.xpNeed} XP</span><span>${g.rank} ${g.rankStep}</span></div>
    <div class="td-stats">
      <div><b class="display">${log.workoutMinutes || '–'}</b><small>minut</small></div>
      <div><b class="display">${sum.sets}</b><small>serii</small></div>
      <div><b class="display">${fmtTon(sum.tonnage)}</b><small>tonaż</small></div>
      <div><b class="display">${sum.prs.length}</b><small>rekordy</small></div>
    </div>
    ${cmp}
    ${sum.prs.length ? `<div class="sum-prs">${sum.prs.map(p => `<div>🏆 <b>${sb3Esc(p.name)}</b> ${fmtKg(p.from)} → ${fmtKg(p.to)} kg</div>`).join('')}</div>` : ''}
    <button class="btn-start display" onclick="closeSummary()">GOTOWE</button>`;
  document.getElementById('summaryOverlay').classList.add('open');
  if (navigator.vibrate) navigator.vibrate(80);
}

function closeSummary() {
  document.getElementById('summaryOverlay').classList.remove('open');
  document.body.classList.remove('wo-open');
  SB3.xpBefore = 0; SB3.levelBefore = 0;
  renderHero();
  renderToday();
}

// =========================================================================
// KALKULATORY: talerze i 1RM
// =========================================================================
function platesFor(total, bar) {
  let side = (total - bar) / 2;
  const plates = [25, 20, 15, 10, 5, 2.5, 1.25];
  const out = [];
  if (side < 0) return null;
  plates.forEach(p => { while (side >= p - 1e-9) { out.push(p); side -= p; } });
  return { out, rest: Math.round(side * 100) / 100 };
}
function openPlateCalc(weight) {
  openToolsModal();
  document.getElementById('toolWeight').value = weight || '';
  renderTools();
}
function openToolsModal() {
  document.getElementById('toolsModal').classList.add('open');
  renderTools();
}
function closeToolsModal() { document.getElementById('toolsModal').classList.remove('open'); }
function renderTools() {
  const w = Number(String(document.getElementById('toolWeight').value).replace(',', '.')) || 0;
  const bar = Number(document.getElementById('toolBar').value) || 20;
  const res = platesFor(w, bar);
  let html;
  if (!w) html = '<p class="muted-p">Wpisz ciężar całkowity.</p>';
  else if (!res) html = `<p class="muted-p">Ciężar mniejszy niż gryf (${bar} kg).</p>`;
  else html = `<div class="plates">${res.out.map(p => `<span class="plate p${String(p).replace('.', '_')}">${fmtKg(p)}</span>`).join('') || '<span class="muted-p">sam gryf</span>'}</div>
    <p class="muted-p">Na każdą stronę: ${res.out.map(fmtKg).join(' + ') || '0'} kg${res.rest ? ' (zostaje ' + fmtKg(res.rest) + ' kg)' : ''}</p>`;
  document.getElementById('plateResult').innerHTML = html;

  const rw = Number(String(document.getElementById('rmWeight').value).replace(',', '.')) || 0;
  const rr = Number(document.getElementById('rmReps').value) || 0;
  const one = calcEpley1RM(rw, rr);
  document.getElementById('rmResult').innerHTML = one ? `<div class="rm-big display">${fmtKg(one)} kg</div>
    <div class="rm-table">${[[95, 2], [90, 3], [85, 5], [80, 7], [75, 9], [70, 11]].map(([p, r]) => `<div><b>${p}%</b> ${fmtKg(roundTo(one * p / 100, 2.5))} kg <small>~${r} powt.</small></div>`).join('')}</div>` : '';
}

// =========================================================================
// INTEGRACJA ZE STARYM KODEM
// =========================================================================
(function integrate() {
  const _switchTab = switchTab;
  switchTab = function (tab, btn) {
    _switchTab(tab, btn);
    if (tab === 'today') { renderHero(); renderToday(); }
  };
  // start na zakładce „Dziś”
  document.addEventListener('DOMContentLoaded', () => {});
  const todayBtn = document.getElementById('navTodayBtn');
  switchTab('today', todayBtn);
  // trening w toku po ponownym otwarciu aplikacji
  const log = state.logs[getLocalDateStr()];
  if (log && log.startedAt && !log.finishedAt) showToast('Masz rozpoczęty trening: „Wróć do treningu”');
  // nowy dzień o północy → odśwież „Dziś”
  document.addEventListener('visibilitychange', () => { if (!document.hidden) renderToday(); });
})();
