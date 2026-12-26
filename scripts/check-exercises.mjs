// Pilnuje bazy ćwiczeń: unikalne id, opis wykonania przy każdym ćwiczeniu, istniejące ćwiczenia w gotowych planach
// i plan „Dom bez sprzętu” wyłącznie z ćwiczeń z masą ciała.
import { readFileSync } from 'node:fs';
const read = f => readFileSync(new URL('../src/data/' + f, import.meta.url), 'utf8');
const fail = msg => { console.error('check-exercises: ' + msg); process.exit(1); };
const rows = [...read('exercises.ts').matchAll(/^ {4}\['(\w+)', (?:'[^']*'|"[^"]*"), '(\w+)', '([^']+)'/gm)];
const equip = new Map(rows.map(r => [r[1], r[3]]));
if (equip.size < 700 || equip.size !== rows.length) fail(`powtórzone id albo nieczytelna lista (${rows.length} wierszy, ${equip.size} id)`);
const how = [...read('exerciseHow.ts').matchAll(/^(\w+)\|(.+)$/gm)];
const howIds = new Set(how.map(h => h[1]));
if (howIds.size !== how.length) fail('powtórzony opis w exerciseHow.ts');
const missing = [...equip.keys()].filter(id => !howIds.has(id));
if (missing.length) fail('brak opisu wykonania: ' + missing.join(', '));
const extra = [...howIds].filter(id => !equip.has(id));
if (extra.length) fail('opis bez ćwiczenia: ' + extra.join(', '));
const presets = read('presets.ts');
const used = s => [...s.matchAll(/\bex\('(\w+)'/g)].map(m => m[1]);
const unknown = used(presets).filter(id => !equip.has(id));
if (unknown.length) fail('nieznane ćwiczenie w planie: ' + unknown.join(', '));
const home = presets.slice(presets.indexOf("id: 'preset_home',"));
const gear = used(home.slice(0, home.indexOf("id: 'preset_", 10))).filter(id => equip.get(id) !== 'masa');
if (gear.length) fail('„Dom bez sprzętu” wymaga sprzętu: ' + gear.join(', '));
const plans = [...presets.matchAll(/\bid: '(preset_\w+)'/g)].map(m => m[1]);
if (new Set(plans).size !== plans.length) fail('powtórzone id planu');
const groups = presets.slice(presets.indexOf('PRESET_GROUPS'));
const lost = plans.filter(id => !groups.includes(`'${id}'`));
if (lost.length) fail('plan bez grupy: ' + lost.join(', '));
console.log(`check-exercises: OK ${equip.size} ćwiczeń z opisem, ${plans.length} planów`);
