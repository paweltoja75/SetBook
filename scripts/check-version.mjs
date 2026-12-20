// Pilnuje numeracji wersji: changelog.json jest jedynym źródłem numeru.
// Pierwszy wpis = bieżąca wersja, musi być równa package.json, a numery muszą maleć w dół listy.
import { readFileSync } from 'node:fs';
const log = JSON.parse(readFileSync(new URL('../src/changelog.json', import.meta.url)));
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
const re = /^(\d+)\.(\d+)\.(\d+)$/;
const parse = v => { const m = re.exec(v); if (!m) throw new Error(`Zły numer wersji "${v}" (wymagane MAJOR.MINOR.PATCH)`); return m.slice(1).map(Number); };
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
const fail = msg => { console.error('check-version: ' + msg); process.exit(1); };
if (!Array.isArray(log) || !log.length) fail('changelog.json jest pusty');
log.forEach((e, i) => {
  parse(e.version);
  if (!e.title || !Array.isArray(e.changes) || !e.changes.length) fail(`wpis ${e.version} nie ma tytułu albo listy zmian`);
  if (i > 0 && cmp(parse(log[i - 1].version), parse(e.version)) <= 0) fail(`${log[i - 1].version} musi być wyższa niż ${e.version}`);
});
if (pkg.version !== log[0].version) fail(`package.json ma ${pkg.version}, a changelog ${log[0].version}. Ustaw ten sam numer.`);
if (process.argv[2] === '--print') console.log(log[0].version);
else if (process.argv[2] === '--notes') console.log(log[0].changes.map(c => '- ' + c).join('\n'));
else console.log('check-version: OK ' + log[0].version);
