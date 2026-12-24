// Deschide fiecare domeniu în browser și adună textele care pot fi schimbate, plus listele de cheltuieli, investiție și echipă.
// Rulează cu site-ul pornit: node scripts/admin/aduna-texte.js http://localhost:3000 baza-cod.json baza.json
const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const [, , B, IN, OUT] = process.argv;
(async () => {
  const baza = JSON.parse(fs.readFileSync(IN, 'utf8'));
  const b = await chromium.launch();
  for (const d of baza.domenii) {
    const texte = {}, ch = {}, inv = {}, ech = {}, grupuri = {};
    const conc = d.core === 'agro' ? [...new Set(Object.keys(d.variante).map(k => k.split('/')[0]))] : d.core === 'restaurant' ? ['bistro'] : ['retail', 'digital', 'b2b', 'atelier'].includes(d.core) ? Object.keys(d.variante) : [''];
    for (const c of conc) {
      const ctx = await b.newContext({ viewport: { width: 1200, height: 900 } }); const p = await ctx.newPage();
      await p.addInitScript(() => { window.__TX = new Set(); });
      await p.goto(`${B}/dashboard?tip_afacere=${d.id}&concept=${encodeURIComponent(c)}&buget=500000&suprafata=120&localitate=Sibiu&oameni=2`, { waitUntil: 'networkidle' }); await p.waitForTimeout(900);
      const ia = async loc => { for (const t of await p.evaluate(() => { const r = [...window.__TX]; window.__TX.clear(); return r; })) if (t.trim().length > 1 && !texte[t]) texte[t] = loc; };
      const comuta = async loc => { // apasă pe rând butoanele Da/Nu ca să apară toate întrebările
        await ia(loc);
        for (const k of [0, 1, 0]) { const g = p.locator('main [role=group]'); const n = await g.count(); for (let i = 0; i < n; i++) { const x = p.locator('main [role=group]').nth(i).locator('button').nth(k); if (await x.count()) await x.click({ timeout: 1500 }).catch(() => {}); } await p.waitForTimeout(150); await ia(loc); }
      };
      await comuta('Pasul 0');
      const pune = p.getByText('Pune totul în Planul financiar'); if (await pune.count()) { await pune.first().click(); await p.waitForTimeout(300); }
      await ia('Pasul 0');
      await p.locator('nav button', { hasText: 'Plan financiar' }).first().click(); await p.waitForTimeout(400);
      await p.locator('.t7grid .t7').nth(3).click(); await p.waitForTimeout(400); await comuta('Venituri');
      await p.waitForTimeout(3600);
      const st = await p.evaluate(() => { const m = JSON.parse(localStorage.getItem('proiecte_locale') || '{}'); return Object.values(m)[0]?.state; });
      if (st) { for (const x of st.cheltuieli) ch[x.id] ??= { nume: x.nume, valoare: x.valoare, tip: x.tip, nota: x.nota || '' }; for (const x of st.investitie) if (String(x.id).startsWith('g_')) inv[x.id] ??= { nume: x.nume, grup: x.grup, cant: x.cant, pu: x.pu, nota: x.nota || '' }; for (const x of st.personal) ech[x.id] ??= { nume: x.nume, nr: x.nr, brut: x.brut, nota: x.nota || '' }; }
      await ctx.close();
    }
    Object.assign(d, { texte, cheltuieli: ch, investitie: inv, echipa: ech });
    console.log(d.id, Object.keys(texte).length, 'texte,', Object.keys(ch).length, 'cheltuieli,', Object.keys(inv).length, 'investiții,', Object.keys(ech).length, 'posturi');
  }
  fs.writeFileSync(OUT, JSON.stringify(baza)); await b.close();
})();
