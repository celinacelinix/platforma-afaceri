// Trece prin toate ecranele fiecărui domeniu și adună tot ce citește utilizatorul: titluri, subtitluri, butoane, note, exemple din câmpuri.
// Adună și toate rândurile de cheltuieli, investiție și echipă, inclusiv cele care apar doar la anumite răspunsuri.
// Rulează cu site-ul pornit: node scripts/admin/aduna-texte.js http://localhost:3000 baza-cod.json baza.json [id domeniu ...]
const fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const [, , B, IN, OUT, ...DOAR] = process.argv;
const R = path.join(__dirname, '../..');
const plat = s => s.replace(/\\'/g, "'").replace(/\s+/g, ' ');
const citeste = d => fs.readdirSync(path.join(R, d), { withFileTypes: true }).flatMap(f => f.isDirectory() ? citeste(d + '/' + f.name) : /\.(tsx?|json)$/.test(f.name) ? [plat(fs.readFileSync(path.join(R, d, f.name), 'utf8'))] : []);
const SURSA = [...citeste('app/dashboard'), ...citeste('app/components'), ...citeste('lib'), ...citeste('configs')].join('\n');
const NR = /\d+(?:[.,]\d+)*/g;
const FILE7 = ['Investiție', 'Personal', 'Cheltuieli', 'Venituri', 'Taxe', 'Marfă', 'Simulare', 'Cash flow'];
const siruri = (x, r = new Set()) => { if (typeof x === 'string') r.add(x.trim()); else if (x && typeof x === 'object') for (const k in x) siruri(x[k], r); return r; };
(async () => {
  const baza = JSON.parse(fs.readFileSync(IN, 'utf8')); if (DOAR.length) baza.domenii = baza.domenii.filter(d => DOAR.includes(d.id));
  const b = await chromium.launch(); const coada = [...baza.domenii];
  const intrebari = siruri([baza.capitoleGeneric, baza.pasiGeneric]);
  const unul = async d => {
    const T = new Map(), inv = {}, ech = {}, ch = {}; let tot = 0; const ecrane = new Map();
    const conc = d.core === 'agro' ? [...new Set(Object.keys(d.variante).map(k => k.split('/')[0]))] : ['restaurant', 'retail', 'digital', 'b2b', 'atelier'].includes(d.core) ? Object.keys(d.variante) : [''];
    for (const [ci, c] of conc.entries()) {
      const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); const p = await ctx.newPage(); p.setDefaultTimeout(4000);
      await p.addInitScript(() => { window.__TXREC = { on: true, inv: {}, ech: {}, ch: {} }; });
      await p.goto(`${B}/dashboard?tip_afacere=${d.id}&concept=${encodeURIComponent(c)}&buget=500000&suprafata=120&localitate=Sibiu&oameni=2`, { waitUntil: 'networkidle' }); await p.waitForTimeout(700);
      const ia = async loc => {
        const { t, rec } = await p.evaluate(() => {
          document.querySelectorAll('details:not([open])').forEach(x => { x.open = true; });
          const t = []; let sub = '';
          for (const e of document.querySelectorAll('[data-tx],[data-txa]')) {
            const tag = e.tagName.toLowerCase(), up = e.parentElement;
            const k = JSON.parse(e.dataset.tx || '[]'), a = JSON.parse(e.dataset.txa || '[]');
            if (/^(strong|b|em)$/.test(tag) && up?.dataset.tx && JSON.parse(up.dataset.tx).some(x => x.includes('**' + k[0] + '**'))) continue;
            const inChrome = !e.closest('main') && !e.closest('#plan-print-root');
            const fel = e.closest('button,a') ? 'buton' : /^h\d$/.test(tag) ? 'titlu' : e.closest('summary') ? 'pliabil' : tag === 'option' ? 'opțiune' : e.closest('th') ? 'cap de tabel' : tag === 'label' || up?.tagName === 'LABEL' ? 'etichetă' : 'text';
            if (fel === 'titlu' && k[0]) sub = k[0];
            for (const x of k) t.push([x, fel, sub, inChrome]);
            for (const x of a) t.push([x, 'în câmp', sub, inChrome]);
          }
          const { inv, ech, ch } = window.__TXREC; return { t, rec: { inv, ech, ch } };
        });
        for (const [s0, fel, sub, meniu] of t) {
          const s = s0.trim().replace(/\s*[▼▲▾▸✓]+$/u, ''); if (!s || /^Include: |^(\d+\. )?(Ian|Feb|Mar|Apr|Mai|Iun|Iul|Aug|Sep|Oct|Noi|Nov|Dec)\b/.test(s) || /Sibiu/.test(s) || !/\p{L}[\s\S]*\p{L}[\s\S]*\p{L}/u.test(s) || /^(lei|buc|luni|an|zi|mp)$/i.test(s)) continue;
          const fix = !/\d/.test(s) || SURSA.includes(plat(s)); let i = 0; const k = fix ? s : s.replace(NR, () => `{${++i}}`);
          if (!/\p{L}{3}/u.test(k)) continue;
          if (!T.has(k)) T.set(k, { fel, loc: meniu ? 'Meniu și antet' : loc, sub: sub.trim() === s ? '' : sub.trim(), ex: fix ? '' : s });
          (ecrane.get(k) ?? ecrane.set(k, new Set()).get(k)).add(loc);
        }
        for (const x of Object.values(rec.inv)) inv[x.id] ??= { nume: x.nume, grup: x.grup, cant: x.cant ?? 1, pu: x.pu ?? x.valoare, nota: x.nota || '' };
        for (const x of Object.values(rec.ech)) ech[x.id] ??= { nume: x.nume, nr: x.nr, brut: x.brut, nota: x.nota || '' };
        for (const x of Object.values(rec.ch)) ch[x.id] ??= { nume: x.nume, valoare: x.valoare, tip: x.tip, nota: x.nota || '' };
      };
      const apasa = f => p.evaluate(f);
      // fiecare grup de alegeri, pe rând, cu toate variantele lui
      const alege = async loc => {
        await ia(loc);
        for (let tura = 0; tura < 2; tura++) for (let g = 0; g < 60; g++) {
          const n = await p.evaluate(g => { const G = [...new Set([...document.querySelectorAll('main button[aria-pressed]')].map(x => x.parentElement))]; const x = G[g]; return x ? [...x.children].filter(y => y.hasAttribute('aria-pressed')).length : 0; }, g);
          if (!n) break; if (n > 12) continue;
          for (let i = n - 1; i >= 0; i--) { await p.evaluate(([g, i]) => { const G = [...new Set([...document.querySelectorAll('main button[aria-pressed]')].map(x => x.parentElement))]; [...G[g].children].filter(y => y.hasAttribute('aria-pressed'))[i]?.click(); }, [g, i]); await p.waitForTimeout(25); await ia(loc); }
        }
      };
      const deschide = async () => { await apasa(() => [...document.querySelectorAll('main button')].filter(x => /▼|▾|▸|De ce contează|Vezi |Arată/.test(x.innerText) && !/→/.test(x.innerText)).forEach(x => x.click())); await p.waitForTimeout(120); };
      const nav = async n => { await p.evaluate(n => [...document.querySelectorAll('nav button')].find(x => x.innerText.replace(/\n/g, ' ').trim().startsWith(n))?.click(), n); await p.waitForTimeout(350); };
      await alege('Primul pas'); await deschide(); await ia('Primul pas');
      const pune = p.getByText('Pune totul în Planul financiar'); if (await pune.count()) { await pune.first().click(); await p.waitForTimeout(300); await ia('Primul pas'); }
      await nav('7.');
      for (const [i, n] of FILE7.entries()) { const x = p.locator('.t7grid .t7').nth(i); if (!await x.count()) break; await x.click(); await p.waitForTimeout(250); if (n === 'Venituri') await alege('Plan financiar: ' + n); else await ia('Plan financiar: ' + n); await deschide(); await ia('Plan financiar: ' + n); }
      if (ci === 0) {
        for (const [n, l] of [['1.', 'Rezumat executiv'], ['2.', 'Descrierea afacerii'], ['3.', 'Piața și locația'], ['4.', 'Analiza concurenței'], ['5.', 'Plan operațional'], ['6.', 'Autorizații'], ['8.', 'Marketing'], ['9.', 'Risc și exit'], ['10.', 'Plan de acțiune']]) { await nav(n); await ia(l); await deschide(); await ia(l); }
        await p.evaluate(() => [...document.querySelectorAll('button')].find(x => /Previzualizare/.test(x.innerText))?.click()); await p.waitForTimeout(500); await ia('Planul în PDF');
      }
      await ctx.close();
    }
    const scoate = siruri([d.variante, d.capitole, d.pasi, d.titlu, d.pas0, '{1}. ' + d.pas0]); intrebari.forEach(x => d.capitole || scoate.add(x));
    for (const l of [inv, ech, ch]) for (const x of Object.values(l)) { scoate.add(x.nume); if (x.nota) scoate.add(x.nota); } // se schimbă la Costuri
    d.texte = [];
    for (const [k, x] of T) { if (scoate.has(k) || (x.ex && scoate.has(x.ex))) continue; if (ecrane.get(k).size >= 5) x.loc = 'Meniu și antet'; d.texte.push([k, x.loc, x.fel, x.sub, x.ex]); }
    Object.assign(d, { cheltuieli: ch, investitie: inv, echipa: ech });
    console.log(d.id, d.texte.length, 'texte,', Object.keys(ch).length, 'cheltuieli,', Object.keys(inv).length, 'investiții,', Object.keys(ech).length, 'posturi');
  };
  await Promise.all([0, 1].map(async () => { while (coada.length) await unul(coada.shift()); }));
  // textele comune se scriu o singură dată
  const poz = new Map(), dict = []; const ix = s => { if (!poz.has(s)) { poz.set(s, dict.length); dict.push(s); } return poz.get(s); };
  for (const d of baza.domenii) d.texte = d.texte.map(t => t.map(ix));
  baza.dict = dict; fs.writeFileSync(OUT, JSON.stringify(baza)); await b.close();
})();
