// Porady specjalistów (mechanizm z CycleMetric): nowe filmy z RSS YouTube, analiza AI własnym kluczem Gemini,
// a z niej propozycje do konkretnych narzędzi. Lista filmów i notatki to pamięć podręczna; to, co dodane, jest w stanie aplikacji.
import { useSyncExternalStore } from 'react';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { getState, update } from '../store';
import { DEFAULT_CHANNELS, STARTER_TIPS } from '../data/experts';
import { SESSIONS, BREATHS, type BreathPattern, type MindSession } from '../data/mind';
import { MODELS, endpoint } from './food';
import type { AppState, ExpertChannel, ExpertTip, ExpertTool } from '../types';

export interface Video { id: string; title: string; ch: string; chId: string; t: number; added?: number; noDate?: boolean }
export interface Note { v: Video; at: number; summary: string; thesis: string; points: string[]; timeline: string[]; tips: ExpertTip[]; offTopic?: boolean }

export const MAX_CHANNELS = 12;
/** Darmowy Gemini ogląda do 8 h filmów z YouTube na dobę. Automat bierze mniej, żeby starczyło na analizę posiłków. */
export const MAX_PER_DAY = 8;
export const AUTO_PER_DAY = 3;
const FEED = 'gainform_exp_feed', NOTES = 'gainform_exp_notes', SEEN = 'gainform_exp_seen', TRIES = 'gainform_exp_tries', PAUSE = 'gainform_exp_pause', LINKS = 'gainform_exp_links';
const TTL = 30 * 60e3, FRESH = 14 * 864e5, DAY = 864e5, KEEP_NOTES = 60;

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) as T : d; } catch { return d; } };
const write = (k: string, v: unknown): boolean => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

// ---------- odświeżanie widoków ----------
let version = 0;
const subs = new Set<() => void>();
const emit = () => { version++; subs.forEach(f => f()); };
export function useExperts(): number { return useSyncExternalStore(cb => { subs.add(cb); return () => subs.delete(cb); }, () => version); }

// ---------- sieć ----------
/** YouTube nie pozwala na zapytania z przeglądarki (CORS), więc na telefonie idą natywnie. */
async function text(url: string): Promise<string> {
  // Ciasteczko pomija stronę zgody w UE (odmowa śledzenia).
  if (Capacitor.isNativePlatform()) {
    const r = await CapacitorHttp.get({ url, responseType: 'text', connectTimeout: 12000, readTimeout: 12000, headers: { Cookie: 'SOCS=CAI; CONSENT=PENDING+987', 'Accept-Language': 'en-US,en;q=0.8' } });
    if (r.status >= 400) throw new Error('HTTP ' + r.status);
    return typeof r.data === 'string' ? r.data : JSON.stringify(r.data);
  }
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
  try { const r = await fetch(url, { signal: ctl.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); return await r.text(); } finally { clearTimeout(t); }
}
const unxml = (s: string) => s.replace(/\\u0026/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');

export function parseFeed(xml: string, c: ExpertChannel): Video[] {
  const out: Video[] = [];
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1], id = e.match(/<yt:videoId>([\w-]{11})</)?.[1], t = Date.parse(e.match(/<published>([^<]+)/)?.[1] || '');
    if (!id || !t || /\/shorts\//.test(e)) continue;
    out.push({ id, title: unxml(e.match(/<title>([^<]*)/)?.[1] || ''), ch: c.name, chId: c.id, t });
  }
  return out;
}
const rss = (q: string) => text('https://www.youtube.com/feeds/videos.xml?' + q);
async function channelVideos(c: ExpertChannel): Promise<Video[]> {
  // Lista „UULF…” to same długie filmy. Zwykły RSS bywa w całości zajęty przez Shorts, więc jest tylko zapasem.
  try { const v = parseFeed(await rss('playlist_id=UULF' + c.id.slice(2)), c); if (v.length) return v; } catch { /* zapas niżej */ }
  return parseFeed(await rss('channel_id=' + c.id), c);
}

// ---------- kanały ----------
export const channels = (st: AppState = getState()): ExpertChannel[] => st.experts?.channels ?? DEFAULT_CHANNELS;
const exp = (s: AppState) => (s.experts ||= { saved: [], no: [] });
export function setChannels(l: ExpertChannel[] | undefined) { update(s => { exp(s).channels = l; }); emit(); }
export function setAuto(on: boolean) { update(s => { exp(s).autoOff = !on; }); }

async function byId(id: string): Promise<ExpertChannel> {
  const name = unxml((await rss('channel_id=' + id)).match(/<title>([^<]+)/)?.[1] || '');
  if (!name) throw new Error('brak');
  return { id, name };
}
/** Przyjmuje @nazwę, link do kanału, link do filmu, ID „UC…” albo zwykłą nazwę. */
export async function resolveChannel(input: string): Promise<ExpertChannel> {
  const t = input.trim();
  if (t.length < 2) throw new Error('Wpisz @nazwę kanału albo wklej link.');
  const direct = t.match(/UC[\w-]{22}/)?.[0];
  if (direct) return byId(direct).catch(() => { throw new Error('Nie znaleziono kanału o tym ID.'); });
  let handle = t.match(/@([^/?#\s]{2,60})/)?.[1], name = t;
  const vid = t.match(/(?:[?&]v=|youtu\.be\/|\/shorts\/|\/live\/)([\w-]{11})/)?.[1];
  let reached = false;
  if (vid) try {
    const o = JSON.parse(await text('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + vid))) as { author_url?: string; author_name?: string };
    reached = true; handle = o.author_url?.match(/@([^/?#]+)/)?.[1]; name = o.author_name || '';
  } catch { /* niżej komunikat */ }
  const pages: string[] = [];
  if (handle) pages.push('https://www.youtube.com/@' + encodeURIComponent(decodeURIComponent(handle)));
  else if (!vid && !/^https?:/.test(t) || (vid && name)) pages.push('https://www.youtube.com/results?sp=EgIQAg%253D%253D&search_query=' + encodeURIComponent(name));
  for (const u of pages) try {
    const h = await text(u); reached = true;
    const id = (h.match(/"externalId":"(UC[\w-]{22})"/) || h.match(/"channelRenderer":\{"channelId":"(UC[\w-]{22})"/) || h.match(/youtube\.com\/channel\/(UC[\w-]{22})"/))?.[1];
    if (id) return await byId(id);
  } catch (e) { if (/HTTP 404/.test(String(e))) reached = true; }
  throw new Error(reached ? 'Nie znaleziono tego kanału. Wklej link do jego filmu.' : 'Brak połączenia z YouTube. Spróbuj za chwilę.');
}

// ---------- lista filmów ----------
interface FeedCache { at: number; videos: Video[] }
export const feedAt = () => read<FeedCache>(FEED, { at: 0, videos: [] }).at;
/** Świeże filmy (14 dni) i zawsze 2 najnowsze z każdego kanału, od najnowszych. */
export function pickVideos(all: Video[], noted: Set<string>, now = Date.now()): Video[] {
  const n = new Map<string, number>();
  return [...all].sort((a, b) => b.t - a.t).filter(v => {
    const k = (n.get(v.chId) || 0) + 1; n.set(v.chId, k);
    return k <= 2 || now - v.t < FRESH || noted.has(v.id);
  });
}
export function videos(st: AppState = getState()): Video[] {
  const ids = new Set(channels(st).map(c => c.id)), notes = getNotes();
  const by = new Map(pickVideos(read<FeedCache>(FEED, { at: 0, videos: [] }).videos.filter(v => ids.has(v.chId)), new Set(Object.keys(notes))).map(v => [v.id, v]));
  // Filmy z linku widać zawsze, także spoza obserwowanych kanałów. O miejscu decyduje dzień dodania.
  Object.values(notes).forEach(n => { if (n.v.added || (ids.has(n.v.chId) && !by.has(n.v.id))) by.set(n.v.id, n.v); });
  getLinks().forEach(l => by.set(l.v.id, l.v));
  return [...by.values()].sort((a, b) => (b.added ?? b.t) - (a.added ?? a.t));
}

// ---------- filmy z wklejonego linku (kolejka z CycleMetric) ----------
export interface VideoLink { v: Video; next?: number; n?: number }
export const MAX_PASTE = 10;
export const getLinks = (): VideoLink[] => read<VideoLink[]>(LINKS, []);
export const linkOf = (id: string) => getLinks().find(l => l.v.id === id);
export function removeLink(id: string) { write(LINKS, getLinks().filter(l => l.v.id !== id)); errors.delete(id); emit(); }
/** Wszystkie filmy z wklejonego tekstu, także z „Udostępnij” w aplikacji YouTube. */
export function parseLinks(t: string): string[] {
  const re = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^\s#]*?&)?v=|shorts\/|live\/|embed\/))([\w-]{11})(?![\w-])/gi;
  return [...new Set([...t.matchAll(re)].map(m => m[1]))].slice(0, MAX_PASTE);
}
async function linkVideo(id: string, added: number): Promise<Video> {
  const known = getNotes()[id]?.v || videos().find(v => v.id === id);
  if (known) return { ...known, added };
  const url = videoUrl(id);
  const [o, page] = await Promise.allSettled([text('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(url)), text(url)]);
  if (o.status === 'rejected' && /HTTP 40[04]/.test(String(o.reason))) throw new Error('brak');
  let m: { title?: string; author_name?: string } = {};
  // Bez sieci film i tak może czekać w kolejce, tylko bez tytułu.
  try { if (o.status === 'fulfilled') m = JSON.parse(o.value); } catch { /* bez opisu */ }
  const t = page.status === 'fulfilled' ? Date.parse(page.value.match(/"(?:publishDate|uploadDate)":"([^"]+)"/)?.[1] || '') : NaN;
  return { id, title: m.title || 'Film z YouTube', ch: m.author_name || 'YouTube', chId: '', t: t || added, added, ...(t ? {} : { noDate: true }) };
}
/** Dodaje filmy na początek listy. Film z gotową notatką tylko wraca na górę, bez drugiej analizy. */
export async function addLinks(input: string): Promise<{ queued: number; ready: number; missing: number }> {
  const ids = parseLinks(input), now = Date.now();
  const r = await Promise.allSettled(ids.map((id, i) => linkVideo(id, now - i)));
  const ok = r.flatMap(x => x.status === 'fulfilled' ? [x.value] : []), notes = getNotes();
  ok.filter(v => notes[v.id]).forEach(v => saveNote({ ...notes[v.id], v }));
  const fresh = ok.filter(v => !notes[v.id]);
  write(LINKS, [...fresh.map(v => ({ v })), ...getLinks().filter(l => !ids.includes(l.v.id))].slice(0, 100));
  fresh.forEach(v => errors.delete(v.id));
  emit();
  return { queued: fresh.length, ready: ok.length - fresh.length, missing: ids.length - ok.length };
}
const LINK_STEPS = [15, 30, 60, 120];
/** Nieudana próba tylko przesuwa następną. Zwraca jej czas. */
function delayLink(id: string, at?: number, min?: number): number {
  const l = linkOf(id), n = l?.n || 0;
  const next = at || Date.now() + 60e3 * (min || LINK_STEPS[Math.min(n, LINK_STEPS.length - 1)]);
  write(LINKS, getLinks().map(x => x.v.id === id ? { ...x, next, n: n + 1 } : x));
  return next;
}
let loading: Promise<number> | null = null;
/** Zwraca liczbę nowych filmów. Kanał, który tym razem nie odpowiedział, zostaje z poprzedniej listy. */
export function loadFeed(force = false): Promise<number> {
  if (loading) return loading;
  const c = read<FeedCache>(FEED, { at: 0, videos: [] }), list = channels();
  const missing = list.some(x => !c.videos.some(v => v.chId === x.id));
  if (!force && Date.now() - c.at < TTL && !missing) return Promise.resolve(0);
  loading = (async () => {
    const r = await Promise.allSettled(list.map(channelVideos));
    if (r.length && r.every(x => x.status === 'rejected')) throw new Error('Brak połączenia z YouTube');
    const before = new Set(c.videos.map(v => v.id));
    const out = r.flatMap((x, i) => x.status === 'fulfilled' ? x.value : c.videos.filter(v => v.chId === list[i].id));
    write(FEED, { at: Date.now(), videos: out });
    return pickVideos(out, new Set()).filter(v => !before.has(v.id)).length;
  })().finally(() => { loading = null; emit(); });
  return loading;
}

// ---------- notatki AI ----------
let memNotes: Record<string, Note> = {};
export const getNotes = (): Record<string, Note> => ({ ...read<Record<string, Note>>(NOTES, {}), ...memNotes });
function saveNote(n: Note) {
  const all = Object.values({ ...getNotes(), [n.v.id]: n }).sort((a, b) => b.at - a.at).slice(0, KEEP_NOTES);
  // Analiza kosztuje dzienny limit, więc przy pełnej pamięci najpierw znikają szczegóły starszych notatek.
  for (const full of [KEEP_NOTES, 15, 1]) {
    const o = Object.fromEntries(all.map((x, i) => [x.v.id, i < full ? x : { ...x, points: [], timeline: [] }]));
    if (write(NOTES, o)) { memNotes = {}; return; }
  }
  memNotes = Object.fromEntries(all.map(x => [x.v.id, x]));
}

const seenKey = (v: Video, notes: Record<string, Note>) => v.id + (notes[v.id] ? ':a' : ':p');
export function unseen(): number { const s = new Set(read<string[]>(SEEN, [])), n = getNotes(); return videos().filter(v => !s.has(seenKey(v, n))).length; }
export function markSeen() { const n = getNotes(); write(SEEN, [...new Set([...read<string[]>(SEEN, []), ...videos().map(v => seenKey(v, n))])].slice(-400)); emit(); }

// ---------- propozycje ----------
export const TOOL_INFO: Record<ExpertTool, { name: string; icon: string }> = {
  meditate: { name: 'Medytacja', icon: '🧘' }, breath: { name: 'Oddech', icon: '🌬️' },
  stretch: { name: 'Rozciąganie', icon: '🤸' }, strength: { name: 'Technika siłowa', icon: '💪' },
  diet: { name: 'Dieta', icon: '🍽️' }, focus: { name: 'Skupienie', icon: '⏱️' }, recovery: { name: 'Sen i regeneracja', icon: '🌙' }
};
const norm = (t: string) => t.toLowerCase().replace(/[^a-ząćęłńóśźż0-9]+/g, ' ').trim();
/** Wszystkie propozycje bez powtórek tytułu, najnowsze pierwsze, startowe na końcu. */
export function allTips(): ExpertTip[] {
  const seen = new Set<string>();
  return [...Object.values(getNotes()).sort((a, b) => b.v.t - a.v.t).flatMap(n => n.tips), ...STARTER_TIPS]
    .filter(t => { const k = t.tool + norm(t.title); if (seen.has(k)) return false; seen.add(k); return true; });
}
export const savedTips = (st: AppState, tool?: ExpertTool): ExpertTip[] => (st.experts?.saved || []).filter(t => !tool || t.tool === tool);
export function pendingTips(st: AppState, tool?: ExpertTool): ExpertTip[] {
  const out = new Set([...(st.experts?.saved || []).map(t => t.id), ...(st.experts?.no || [])]);
  const names = new Set((st.experts?.saved || []).map(t => t.tool + norm(t.title)));
  return allTips().filter(t => (!tool || t.tool === tool) && !out.has(t.id) && !names.has(t.tool + norm(t.title)));
}
export function decide(list: ExpertTip[], d: 'ok' | 'no' | null) {
  const ids = new Set(list.map(t => t.id));
  update(s => {
    const e = exp(s);
    e.saved = e.saved.filter(t => !ids.has(t.id)); e.no = e.no.filter(i => !ids.has(i));
    if (d === 'ok') e.saved.push(...list); else if (d === 'no') e.no.push(...ids);
    e.no = e.no.slice(-300);
  });
}
export const tipSession = (t: ExpertTip): MindSession => ({ id: t.id, title: t.title, sub: 'Od: ' + t.src.ch, icon: '🎓', min: 0, lines: t.steps.map(s => [s.t, s.sec]) });
export const tipBreath = (t: ExpertTip): BreathPattern => ({ id: t.id, name: t.title, sub: 'Od: ' + t.src.ch, info: [t.what, t.caution].filter(Boolean).join(' '), phases: t.phases || [] });
export const videoUrl = (id: string, at?: number) => `https://www.youtube.com/watch?v=${id}` + (at ? `&t=${Math.floor(at)}s` : '');
export const thumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const mmss = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// ---------- analiza filmu ----------
const STR = { type: 'STRING' }, NUM = { type: 'NUMBER' }, list = (items: object) => ({ type: 'ARRAY', items });
const SCHEMA = {
  type: 'OBJECT',
  properties: {
    na_temat: { type: 'BOOLEAN' }, teza: STR, streszczenie: STR, punkty: list(STR),
    os_czasu: list({ type: 'OBJECT', properties: { czas: STR, co: STR }, required: ['czas', 'co'] }),
    propozycje: list({
      type: 'OBJECT',
      properties: {
        narzedzie: { type: 'STRING', enum: ['meditate', 'breath', 'stretch', 'strength', 'diet', 'focus', 'recovery'] }, tytul: STR, co: STR, po_co: STR, uwaga: STR, czas: STR,
        kroki: list({ type: 'OBJECT', properties: { tekst: STR, sekundy: NUM }, required: ['tekst', 'sekundy'] }),
        fazy: list({ type: 'OBJECT', properties: { faza: { type: 'STRING', enum: ['Wdech', 'Zatrzymaj', 'Wydech'] }, sekundy: NUM }, required: ['faza', 'sekundy'] })
      },
      required: ['narzedzie', 'tytul', 'co', 'po_co', 'czas', 'kroki']
    })
  },
  required: ['na_temat', 'teza', 'streszczenie', 'punkty', 'os_czasu', 'propozycje']
};
function prompt(v: Video): string {
  const have = [...SESSIONS.map(s => 'medytacja: ' + s.title), ...BREATHS.map(b => 'oddech: ' + b.name + ' (' + b.phases.map(p => p[1]).join('-') + ')'), ...allTips().slice(0, 60).map(t => TOOL_INFO[t.tool].name + ': ' + t.title)];
  return `Obejrzyj CAŁY film (obraz i dźwięk) kanału ${v.ch}. Przygotuj po polsku notatkę i propozycje ćwiczeń do aplikacji treningowej GainForm.
Pisz prosto, na „Ty”, krótkimi zdaniami, bez form zależnych od płci. Opisuj tylko to, co naprawdę słychać i widać. Własnymi słowami, bez przepisywania wypowiedzi.
"teza": 1 zdanie. "streszczenie": 4-6 zdań. "punkty": 4-8 rzeczy wartych zapamiętania. "os_czasu": 4-10 momentów, czas jako mm:ss.
"propozycje": 0-4 techniki z filmu, które da się od razu zrobić. Każda trafia do jednego narzędzia:
- meditate: gotowa sesja czytana głosem. "kroki" to 8-16 zdań prowadzących, "sekundy" to cisza po zdaniu (4-40).
- breath: technika oddechu. "fazy" to jeden cykl w sekundach (każda 1-15), "kroki" puste.
- stretch: rozciąganie, mobilność, rozluźnianie. "kroki" to pozycje po kolei, "sekundy" to czas trwania (20-120). Strony lewa i prawa to osobne kroki.
- strength: technika lub zasada treningu siłowego. "kroki" to 3-6 krótkich wskazówek, "sekundy": 0.
- diet: jedzenie i nawodnienie pod trening. focus: skupienie, nauka, praca, nawyki. recovery: sen, odpoczynek, regeneracja, dni wolne. W tych trzech "kroki" to 3-6 konkretnych wskazówek, "sekundy": 0.
"tytul": do 40 znaków. "co": 1-2 zdania. "po_co": 1 zdanie. "uwaga": przeciwwskazanie albo kiedy przerwać, jeśli potrzebne. "czas": mm:ss, gdzie to widać.
Pomiń: leki, doping, peptydy, suplementy, reklamy, obietnice leczenia, głodówki i skrajne diety, długie hiperwentylacje i ćwiczenia groźne bez trenera.
Nie proponuj niczego, co już jest w aplikacji: ${have.join('; ')}.
Jeśli film nie dotyczy treningu, mobilności, regeneracji, snu, oddechu, medytacji, diety ani skupienia, ustaw "na_temat": false i puste "propozycje".`;
}
const parseTime = (s: unknown): number | undefined => { const p = String(s ?? '').split(':').map(Number); return p.length > 1 && p.every(n => n >= 0) ? p.reduce((a, n) => a * 60 + n, 0) : undefined; };
const str = (s: unknown, n: number) => String(s ?? '').trim().slice(0, n);
const arr = (a: unknown): Record<string, unknown>[] => Array.isArray(a) ? a.filter(x => x && typeof x === 'object') : [];
const clamp = (n: unknown, a: number, b: number) => Math.min(b, Math.max(a, Number(n) || 0));

/** Odpowiedź AI → notatka. Propozycje, których narzędzie nie umie odtworzyć, odpadają. */
export function toNote(v: Video, d: Record<string, unknown>): Note {
  const tips: ExpertTip[] = [];
  if (d.na_temat !== false) arr(d.propozycje).slice(0, 4).forEach((p, i) => {
    const tool = p.narzedzie as ExpertTool, title = str(p.tytul, 48);
    if (!TOOL_INFO[tool] || !title) return;
    const lim: [number, number] = tool === 'meditate' ? [2, 60] : tool === 'stretch' ? [10, 180] : [0, 0];
    const steps = tool === 'breath' ? [] : arr(p.kroki).slice(0, 20).map(k => ({ t: str(k.tekst, 240), sec: Math.round(clamp(k.sekundy, ...lim)) })).filter(k => k.t);
    const phases = arr(p.fazy).filter(f => ['Wdech', 'Zatrzymaj', 'Wydech'].includes(String(f.faza)) && Number(f.sekundy) > 0).slice(0, 6).map(f => [String(f.faza), Math.round(clamp(f.sekundy, 1, 15) * 2) / 2] as [string, number]);
    if (tool === 'breath' ? !(phases.some(f => f[0] === 'Wdech') && phases.some(f => f[0] === 'Wydech')) : steps.length < (tool === 'meditate' ? 5 : 1)) return;
    tips.push({ id: v.id + ':' + i, tool, title, what: str(p.co, 400), why: str(p.po_co, 240) || undefined, caution: str(p.uwaga, 240) || undefined, at: parseTime(p.czas), steps, ...(tool === 'breath' ? { phases } : {}), src: { id: v.id, title: v.title, ch: v.ch } });
  });
  return {
    v, at: Date.now(), thesis: str(d.teza, 300), summary: str(d.streszczenie, 1500), offTopic: d.na_temat === false || undefined, tips,
    points: Array.isArray(d.punkty) ? d.punkty.slice(0, 8).map(x => str(x, 300)) : [],
    timeline: arr(d.os_czasu).slice(0, 12).map(o => str(o.czas, 8) + ' · ' + str(o.co, 200))
  };
}

/** Limit Google odnawia się o północy czasu pacyficznego (około 9:00 w Polsce). */
export function nextReset(now = Date.now()): number { const d = new Date(now); let t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8, 5); if (t <= now) t += DAY; return t; }
export const usedToday = () => Object.values(read<Record<string, number>>(TRIES, {})).filter(t => t >= nextReset() - DAY).length;
export const pausedUntil = () => { const p = read(PAUSE, 0); return p > Date.now() ? p : 0; };
const hhmm = (t: number) => new Date(t).toTimeString().slice(0, 5);

let running: string | null = null;
const errors = new Map<string, string>();
export const runningId = () => running;
export const errorOf = (id: string) => errors.get(id);

export async function keepAwake(): Promise<() => void> {
  try { const w = await navigator.wakeLock?.request('screen'); return () => { w?.release().catch(() => {}); }; } catch { return () => {}; }
}

async function ask(v: Video, key: string): Promise<Note> {
  let last = '';
  for (const m of MODELS) for (const low of [true, false]) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 300e3);
    try {
      const res = await fetch(endpoint(m), {
        method: 'POST', signal: ctl.signal, headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ file_data: { file_uri: videoUrl(v.id) } }, { text: prompt(v) }] }],
          // Niska rozdzielczość: długie filmy zużywają około 3 razy mniej darmowego limitu.
          generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.2, ...(low ? { mediaResolution: 'MEDIA_RESOLUTION_LOW' } : {}) }
        })
      });
      if (res.ok) {
        const j = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
        return toNote(v, JSON.parse(j.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('') || ''));
      }
      const body = await res.text().catch(() => '');
      last = 'HTTP ' + res.status + ' ' + (/API key|API_KEY/i.test(body) ? 'KEY' : (body.match(/PerMinute|PerDay|media_?resolution/ig) || []).join(' '));
      if (/KEY/.test(last)) throw new Error(last);
      if (!(res.status === 400 && /resolution/i.test(last))) break;
    } finally { clearTimeout(t); }
  }
  throw new Error(last);
}

/** Analiza jednego filmu. Jeden naraz, żeby nie zużyć limitu dwa razy. Błąd zostaje na karcie filmu. */
export async function analyze(v: Video): Promise<boolean> {
  const key = getState().settings.geminiKey;
  if (!key || running || getNotes()[v.id]) return false;
  const link = !!linkOf(v.id);
  if (link && (pausedUntil() || usedToday() >= MAX_PER_DAY)) delayLink(v.id, pausedUntil() || nextReset());
  if (pausedUntil()) { errors.set(v.id, `Darmowy limit Google się skończył. Odnowi się o ${hhmm(pausedUntil())}.`); emit(); return false; }
  if (usedToday() >= MAX_PER_DAY) { errors.set(v.id, `Dziś było już ${MAX_PER_DAY} analiz. Następne od ${hhmm(nextReset())}.`); emit(); return false; }
  running = v.id; errors.delete(v.id); emit();
  const tries = Object.fromEntries(Object.entries(read<Record<string, number>>(TRIES, {})).filter(([, t]) => Date.now() - t < 3 * DAY));
  write(TRIES, { ...tries, [v.id]: Date.now() });
  const release = await keepAwake();
  try { saveNote(await ask(v, key)); if (link) removeLink(v.id); return true; } catch (e) {
    const m = String(e);
    let msg = 'Nie udało się. Sprawdź internet i spróbuj ponownie.';
    if (/HTTP 429/.test(m)) {
      if (/PerDay/i.test(m)) { write(PAUSE, nextReset()); msg = `Darmowy limit Google się skończył. Odnowi się o ${hhmm(nextReset())}.`; } else msg = 'Google ogranicza liczbę analiz na minutę. Spróbuj za 2 minuty.';
    } else if (/HTTP 50\d/.test(m)) msg = 'Serwery Google są przeciążone. Spróbuj za kilkanaście minut.';
    else if (/KEY/.test(m)) msg = 'Google nie przyjął klucza AI. Sprawdź go w zakładce Obserwowani.';
    else if (/HTTP 40\d/.test(m)) msg = 'Google nie może obejrzeć tego filmu (np. prywatny albo na żywo).';
    else if (/abort/i.test(m)) msg = 'Analiza trwała ponad 5 minut. Spróbuj ponownie.';
    else if (/JSON/i.test(m)) msg = 'AI zwróciło niepełną odpowiedź. Spróbuj ponownie.';
    if (linkOf(v.id)) { // film z linku zostaje w kolejce po każdym błędzie
      if (/HTTP (429|50\d)/.test(m)) write(TRIES, tries); // odrzucone przez Google nie liczy się do limitu
      const at = /HTTP 429/.test(m) ? (/PerDay/i.test(m) ? delayLink(v.id, nextReset()) : delayLink(v.id, 0, 5)) : /HTTP 40\d/.test(m) ? delayLink(v.id, 0, 360) : delayLink(v.id);
      msg = msg.replace(/ (Odnowi się|Spróbuj|Sprawdź internet).*$/, '') + ` Film zostaje w kolejce, następna próba po ${hhmm(at)}, gdy wejdziesz w Narzędzia.`;
    }
    errors.set(v.id, msg);
    return false;
  } finally { release(); running = null; emit(); }
}

let timer = 0;
/** Automat rusza przy pierwszym wejściu do Narzędzi i potem co minutę sprawdza kolejkę, póki aplikacja jest otwarta. */
export function startAuto() {
  loadFeed().catch(() => 0).then(() => autoAnalyze());
  if (!timer) timer = window.setInterval(() => { if (!document.hidden && getLinks().length) autoAnalyze(); }, 60e3);
}

/** Najpierw filmy z linku (do dziennego limitu, bo użytkownik sam o nie prosi), potem automat: najnowszy film bez notatki, do 3 na dobę, ponowna próba po 3 godzinach. Kolejne po kolei. */
export async function autoAnalyze(): Promise<void> {
  const st = getState();
  if (!st.settings.geminiKey || running || pausedUntil()) return;
  const due = usedToday() < MAX_PER_DAY && getLinks().filter(l => (l.next || 0) <= Date.now()).sort((a, b) => (a.next || 0) - (b.next || 0) || a.v.added! - b.v.added!)[0];
  if (due) {
    // Odrzucony film (prywatny, na żywo) nie blokuje następnych; brak sieci albo przeciążenie zatrzymuje kolejkę.
    if (await analyze(due.v) || /nie może obejrzeć/.test(errorOf(due.v.id) || '')) return autoAnalyze();
    return;
  }
  if (st.experts?.autoOff || usedToday() >= AUTO_PER_DAY) return;
  const notes = getNotes(), tries = read<Record<string, number>>(TRIES, {});
  const v = videos().find(x => !notes[x.id] && !x.added && Date.now() - x.t < FRESH && Date.now() - (tries[x.id] || 0) > 3 * 36e5);
  if (v && await analyze(v)) return autoAnalyze();
}
