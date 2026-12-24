// Pune în configs/continut.json ce s-a schimbat în panou. Rulează: node scripts/admin/aplica.js documente.json [id ...]
// documente.json = { "<id>": { ...documentul din panou } }. Verifică datele și se oprește la prima problemă.
const fs = require('fs'), path = require('path');
const F = path.join(__dirname, '../../configs/continut.json');
const [, , IN, ...doar] = process.argv;
const docs = JSON.parse(fs.readFileSync(IN, 'utf8')), c = JSON.parse(fs.readFileSync(F, 'utf8'));
const CORE = ['restaurant', 'pensiune', 'salon', 'spalatorie', 'constructii', 'magazin', 'agentie', 'retail', 'agro', 'digital', 'b2b', 'atelier'];
const CORE_DIN = { restaurant: 'restaurant', pensiune: 'pensiune', salon: 'salon', spalatorie_auto: 'spalatorie', constructii: 'constructii', magazin_online: 'magazin', agentie_turism: 'agentie', retail: 'retail', agro: 'agro', software: 'digital', servicii_b2b: 'b2b', atelier: 'atelier' };
const PERMISE = ['id', 'nou', 'core', 'stare', 'nume', 'grup', 'descriere', 'hint', 'titlu', 'pas0', 'texte', 'misiuni', 'variante', 'capitole', 'pasi', 'cheltuieli', 'investitie', 'echipa', 'formular'];
const pr = [];
const numere = (x, unde) => { if (typeof x === 'number' && (!Number.isFinite(x) || x < 0)) pr.push(`${unde}: număr greșit (${x})`); else if (Array.isArray(x)) x.forEach((y, i) => numere(y, `${unde}[${i}]`)); else if (x && typeof x === 'object') for (const k in x) numere(x[k], `${unde}.${k}`); };
for (const [id, d] of Object.entries(docs)) {
  if (doar.length && !doar.includes(id)) continue;
  if (d.sters) { delete c.domenii[id]; console.log('scos:', id); continue; }
  if (!/^[a-z0-9_]+$/.test(id) || id.includes('__')) pr.push(`${id}: id nepotrivit`);
  if (d.nou && !CORE.includes(d.core)) pr.push(`${id}: core necunoscut ${d.core}`);
  if (d.nou && CORE_DIN[id]) pr.push(`${id}: există deja în cod`);
  if (d.nou && !Object.values(d.variante ?? {}).some(v => !v.ascuns)) pr.push(`${id}: nu are nicio variantă vizibilă`);
  numere(d.variante, `${id}.variante`); numere(d.cheltuieli, `${id}.cheltuieli`); numere(d.investitie, `${id}.investitie`); numere(d.echipa, `${id}.echipa`);
  for (const [n, l] of Object.entries(d.capitole ?? {})) { const ids = l.map(q => q.id); if (new Set(ids).size !== ids.length) pr.push(`${id}: întrebări cu același id la capitolul ${n}`); for (const q of l) if (/^alege/.test(q.tip) && !q.ascuns && !(q.optiuni ?? []).length) pr.push(`${id}: întrebarea „${q.label}” nu are răspunsuri`); }
  const x = Object.fromEntries(PERMISE.filter(k => d[k] !== undefined).map(k => [k, d[k]]));
  if (!d.nou) { x.core = CORE_DIN[id]; delete x.nou; }
  if (x.texte && !Object.keys(x.texte).length) delete x.texte;
  c.domenii[id] = x; console.log('pus:', id, Object.keys(x).join(', '));
}
if (pr.length) { console.error('PROBLEME, nu am scris nimic:\n' + pr.join('\n')); process.exit(1); }
fs.writeFileSync(F, JSON.stringify(c, null, 1) + '\n');
