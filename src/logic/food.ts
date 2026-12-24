// Analiza posiłków przez Gemini (darmowy klucz z Google AI Studio, wpisany w Profilu).
// Zdjęcie talerza albo opis słowny → nazwa, kalorie, białko, tłuszcze, węglowodany.
import type { Meal } from '../types';

export interface FoodEstimate {
  name: string; kcal: number; protein: number; fat: number; carbs: number;
  confidence: 'niska' | 'średnia' | 'wysoka'; note?: string;
  items: { name: string; grams?: number; kcal: number }[];
}

export const MODELS = ['gemini-flash-latest', 'gemini-3.6-flash', 'gemini-3.5-flash-lite'];
export const endpoint = (m: string) => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
export const KEY_URL = 'https://aistudio.google.com/apikey';

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING', description: 'krótka nazwa posiłku po polsku' },
    items: { type: 'ARRAY', items: { type: 'OBJECT', properties: { name: { type: 'STRING' }, grams: { type: 'NUMBER' }, kcal: { type: 'NUMBER' } }, required: ['name', 'kcal'] } },
    kcal: { type: 'NUMBER' }, protein: { type: 'NUMBER' }, fat: { type: 'NUMBER' }, carbs: { type: 'NUMBER' },
    confidence: { type: 'STRING', enum: ['niska', 'średnia', 'wysoka'] },
    note: { type: 'STRING', description: 'jedno krótkie zdanie po polsku, np. co założyłeś o porcji' }
  },
  required: ['name', 'items', 'kcal', 'protein', 'fat', 'carbs', 'confidence']
};

const PROMPT = `Jesteś dietetykiem. Oszacuj wartości odżywcze CAŁEGO posiłku (wszystko, co widać lub co opisano).
Rozpoznaj składniki i ich gramaturę (porównuj z talerzem, sztućcami, dłonią). Uwzględnij tłuszcz do smażenia i sosy.
Jeśli opis podaje produkty marki (np. Nutella, masło orzechowe), użyj ich typowych wartości.
Podawaj liczby: kcal, białko (g), tłuszcze (g), węglowodany (g). Nazwy po polsku. Bez komentarzy poza JSON.`;

export class FoodError extends Error {}

async function call(key: string, parts: unknown[]): Promise<FoodEstimate> {
  return clean(await gemini(key, parts, SCHEMA, 0.2) as Partial<FoodEstimate>);
}

/** Wywołanie Gemini z odpowiedzią JSON wg schematu. Próbuje kolejnych darmowych modeli. */
export async function gemini(key: string, parts: unknown[], schema: object, temperature = 0.3): Promise<unknown> {
  let last = '';
  for (const m of MODELS) {
    const res = await fetch(endpoint(m), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature } })
    }).catch(() => null);
    if (!res) throw new FoodError('Brak internetu albo serwer AI nie odpowiada.');
    if (res.status === 404) { last = 'model ' + m + ' niedostępny'; continue; }
    if (res.status === 400 || res.status === 401 || res.status === 403) {
      const t = await res.text();
      if (/API key|API_KEY|permission/i.test(t)) throw new FoodError('Klucz AI jest nieprawidłowy. Sprawdź go w Profilu.');
      last = t.slice(0, 160); continue;
    }
    if (res.status === 429) throw new FoodError('Limit darmowych analiz na teraz się skończył. Spróbuj za minutę.');
    if (!res.ok) { last = 'błąd ' + res.status; continue; }
    const j = await res.json();
    const text: string = j?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || '').join('') || '';
    try { return JSON.parse(text); } catch { throw new FoodError('AI nie zwróciło wyniku. Spróbuj jeszcze raz.'); }
  }
  throw new FoodError('Nie udało się połączyć z AI (' + last + ').');
}

function clean(o: Partial<FoodEstimate>): FoodEstimate {
  const n = (v: unknown) => Math.max(0, Math.round(Number(v) || 0));
  return {
    name: String(o.name || 'Posiłek').slice(0, 60), kcal: n(o.kcal), protein: n(o.protein), fat: n(o.fat), carbs: n(o.carbs),
    confidence: (['niska', 'średnia', 'wysoka'].includes(String(o.confidence)) ? o.confidence : 'średnia') as FoodEstimate['confidence'],
    note: o.note ? String(o.note).slice(0, 200) : undefined,
    items: Array.isArray(o.items) ? o.items.slice(0, 12).map(i => ({ name: String(i.name || '').slice(0, 40), grams: i.grams ? n(i.grams) : undefined, kcal: n(i.kcal) })) : []
  };
}

export function analyzePhoto(key: string, jpegBase64: string, hint = ''): Promise<FoodEstimate> {
  return call(key, [{ text: PROMPT + (hint ? `\nDopisek użytkownika: ${hint}` : '') }, { inline_data: { mime_type: 'image/jpeg', data: jpegBase64 } }]);
}

export function analyzeText(key: string, description: string): Promise<FoodEstimate> {
  return call(key, [{ text: PROMPT + `\nOpis posiłku od użytkownika: ${description}` }]);
}

/** Zmniejsza zdjęcie do ok. 1024 px i zwraca JPEG w base64 (bez nagłówka). */
export function shrinkImage(file: File, max = 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.82).split(',')[1]);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new FoodError('Nie udało się wczytać zdjęcia.')); };
    img.src = url;
  });
}

export function dayTotals(meals: Meal[], date: string) {
  return meals.filter(m => m.date === date).reduce((t, m) => ({ kcal: t.kcal + m.kcal, protein: t.protein + m.protein, fat: t.fat + m.fat, carbs: t.carbs + m.carbs }), { kcal: 0, protein: 0, fat: 0, carbs: 0 });
}

export interface WeekReview { summary: string; good: string[]; gaps: string[]; swaps: string[] }
const REVIEW_SCHEMA = {
  type: 'OBJECT',
  properties: {
    summary: { type: 'STRING', description: '2-3 zdania podsumowania tygodnia po polsku' },
    good: { type: 'ARRAY', items: { type: 'STRING' }, description: 'max 3 rzeczy, które idą dobrze' },
    gaps: { type: 'ARRAY', items: { type: 'STRING' }, description: 'max 3 braki, np. białko, warzywa, za mało kalorii' },
    swaps: { type: 'ARRAY', items: { type: 'STRING' }, description: '2 konkretne zamiany produktów' }
  },
  required: ['summary', 'good', 'gaps', 'swaps']
};
/** Tygodniowa analiza diety pod cel treningowy. */
export async function reviewWeek(key: string, context: string): Promise<WeekReview> {
  const o = await gemini(key, [{ text: `Jesteś dietetykiem sportowym. Oceń tydzień jedzenia osoby trenującej siłowo. Pisz krótko, konkretnie, po polsku, na "Ty". Odnoś się do celu i liczb.\n${context}` }], REVIEW_SCHEMA, 0.4) as Partial<WeekReview>;
  const arr = (a: unknown) => Array.isArray(a) ? a.slice(0, 3).map(x => String(x).slice(0, 220)) : [];
  return { summary: String(o.summary || '').slice(0, 600), good: arr(o.good), gaps: arr(o.gaps), swaps: arr(o.swaps) };
}
