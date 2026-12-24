/** @jsxImportSource @/lib/jsx */
'use client';

import { tx } from '@/lib/continut';
import React from 'react';
import { fmt } from './shared';
import { Pas, AmNuAm, Num } from './Venituri';
import { Minim, LuniCard, Misiuni, Alege, RezultatDeviz, aplicaDeviz, pragExact, type GhidProps } from './DomeniuNou';
import type { Canale } from '@/lib/canale';
import type { Program } from '@/lib/financiar';
import type { Nivel3 } from '@/lib/modeleDomenii';
import {
  ModelMagazin, TipMagazin, ProdusOnline, economieComanda, magazinComenziLuna, magazinReclameLuna, magazinCAC, magazinPersonal, devizMagazin, GRUPURI_MAGAZIN,
  ModelAgentie, ActivitateAgentie, PunctAgentie, ProdusRevanzare, Excursie, EXCURSIE_NOUA, calcExcursie, agentieRezervariLuna, agentieVolumLuna, agentiePersonal, devizAgentie, GRUPURI_AGENTIE,
} from '@/lib/modeleDomenii3';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 16 };
const nota: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 };
const inp: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };
const grid = (min = 150): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 10 });
const box: React.CSSProperties = { background: '#f8fafc', borderRadius: 12, padding: '10px 12px' };
const btnAdd: React.CSSProperties = { border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const btnDel: React.CSSProperties = { border: '1px solid #fecaca', background: '#fff', color: '#b91c1c', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const btnMare: React.CSSProperties = { width: '100%', padding: '13px 16px', border: 0, borderRadius: 12, background: '#0f766e', color: '#fff', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', fontFamily: 'inherit' };
const Kpi = ({ t, v, c }: { t: string; v: string; c?: string }) => <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{tx(t)}</div><div style={{ fontWeight: 700, fontSize: '1.125rem', color: c }}>{v}</div></div>;
const nr1 = (x: number) => x.toFixed(1).replace('.', ',');
const Slider = ({ l, v, min, max, step = 1, on, unit = '%' }: { l: string; v: number; min: number; max: number; step?: number; on: (n: number) => void; unit?: string }) => (
  <label style={{ display: 'block', margin: '6px 0 10px' }}>
    <span style={{ fontSize: '0.875rem' }}>{l}: <strong>{String(v).replace('.', ',')}{unit}</strong></span>
    <input type="range" min={min} max={max} step={step} value={v} onChange={e => on(Number(e.target.value))} style={{ width: '100%', accentColor: '#0f766e' }} aria-label={l} />
  </label>
);

// ======================= MAGAZIN ONLINE: VENITURI =======================
const MIS_MAGAZIN = [
  { id: 'concurenta', t: 'Notează prețurile la 5 magazine care vând ce vrei să vinzi', d: 'Inclusiv costul livrării și pragul de livrare gratuită.' },
  { id: 'cpc', t: 'Rulează o reclamă de test cu un buget mic', d: 'Află costul real pe click și pe comandă, înainte să comanzi stoc mare.' },
  { id: 'curier', t: 'Cere oferte de la 2 firme de curierat', d: 'Prețul pe colet scade cu volumul; întreabă și de retururi și de ramburs.' },
  { id: 'furnizor', t: 'Cere mostre și condiții de la 2 furnizori', d: 'Cantitatea minimă, termenul de livrare, ce se întâmplă cu marfa defectă.' },
  { id: 'retur', t: 'Află rata de retur în nișa ta', d: 'Întreabă în grupurile de comercianți online sau la furnizor.' },
];

export function VenituriMagazin({ rez, m, setM, canale, setCanale, program, zileLuna }: {
  rez: Record<string, unknown>; m: ModelMagazin; setM: (m: ModelMagazin) => void; canale: Canale; setCanale: (c: Canale) => void; program: Program; zileLuna: number;
}) {
  const e = economieComanda(m);
  const comenziZi = magazinComenziLuna(m) / Math.max(1, zileLuna);
  const prag = pragExact(rez, comenziZi);
  const setP = (id: string, x: Partial<ProdusOnline>) => setM({ ...m, produse: m.produse.map(p => p.id === id ? { ...p, ...x } : p) });
  const rand = (t: string, n: number, semn: '+' | '−', d?: string) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '7px 0', borderTop: '1px solid #f1f5f9' }}>
      <span>{t}{d && <span style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280' }}>{d}</span>}</span>
      <strong style={{ whiteSpace: 'nowrap', color: semn === '+' ? '#111827' : '#b91c1c' }}>{semn} {lei(n)}</strong>
    </div>
  );
  return (
    <div>
      <div style={{ ...card, borderColor: e.ramane >= 0 ? '#99f6e4' : '#fecaca', background: e.ramane >= 0 ? '#f0fdfa' : '#fef2f2' }}>
        <Pas n={1} t="Ce rămâne dintr-o comandă" />
        <p style={nota}>{tx("Aici se vede capcana în care cad mulți: marja produsului pare bună, dar reclama, curierul și retururile o mănâncă. Cifrele sunt pentru o comandă medie.")}</p>
        {rand('Valoarea coșului', e.pret, '+', `${nr1(m.articoleComanda)} produse în medie, marjă ${Math.round(e.marjaPct)}%`)}
        {rand('Bani dați înapoi la retururi', e.pret - e.incasat, '−', `${m.returPct}% din comenzi se returnează`)}
        {rand('Costul produselor', e.costProdus, '−', m.pierdereReturPct > 0 ? `inclusiv ${m.pierdereReturPct}% din produsele returnate, care nu se mai pot vinde` : undefined)}
        {rand('Curier, ambalaj și retururi', e.livrare, '−')}
        {rand('Reclamă pentru o comandă', e.reclama, '−', `costul unei comenzi din reclame e ${lei(magazinCAC(m))}; ${m.platitPct}% din vizitatori vin din reclame`)}
        {rand('Comisioane de plată și marketplace', e.comisioane, '−')}
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #0f766e', padding: '10px 0 4px', fontWeight: 700, fontSize: '1.0625rem' }}>
          <span>Îți rămâne pe comandă</span><span style={{ color: e.ramane >= 0 ? '#15803d' : '#b91c1c' }}>{lei(e.ramane)}</span>
        </div>
        <p style={{ ...nota, margin: '6px 0 0' }}>
          {e.ramane < 0
            ? <>Pe fiecare comandă <strong>pierzi {lei(-e.ramane)}</strong>, înainte de chirie, salarii și abonamente. Cu cât vinzi mai mult, cu atât pierzi mai mult.</>
            : <>Din acești bani plătești salariile, contabilitatea și abonamentele.</>}
          {' '}O comandă din reclame îți poate costa cel mult <strong>{lei(e.cacMaxim)}</strong> ca să nu pierzi pe ea.
        </p>
        <div style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: 6 }}>Ce schimbă rezultatul pe comandă</div>
          {[
            { t: 'Conversia crește cu 0,5 puncte', x: { conversiePct: m.conversiePct + 0.5 } },
            { t: m.curierPlatitClient ? 'Livrare gratuită (o plătești tu)' : 'Clientul plătește livrarea', x: { curierPlatitClient: !m.curierPlatitClient } },
            { t: 'Prețurile cresc cu 10%', x: { produse: m.produse.map(p => ({ ...p, pret: Math.round(p.pret * 1.1) })) } },
            { t: 'Retururile scad la jumătate', x: { returPct: m.returPct / 2 } },
          ].map(o => { const r = economieComanda({ ...m, ...o.x } as ModelMagazin).ramane; return (
            <button key={o.t} type="button" onClick={() => setM({ ...m, ...o.x } as ModelMagazin)} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, width: '100%', textAlign: 'left', border: '1px solid #e5e7eb', background: '#fff', borderRadius: 10, padding: '8px 10px', marginBottom: 6, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem', minHeight: 0 }}>
              <span>{o.t}</span><strong style={{ color: r >= 0 ? '#15803d' : '#b91c1c', whiteSpace: 'nowrap' }}>{lei(r)} pe comandă</strong>
            </button>); })}
          <p style={{ ...nota, margin: '2px 0 0' }}>{tx("Apasă pe o variantă ca s-o aplici; o poți schimba înapoi din pașii de mai jos.")}</p>
        </div>
      </div>

      <Minim titlu="Câte comenzi îți trebuie ca să nu pierzi bani" unitate="Comenzi" prag={prag} estimat={comenziZi} pretMediu={e.incasat} zileSapt={program.zile} zileLuna={zileLuna} />

      <div style={card}>
        <Pas n={3} t="Produsele și marja" />
        <p style={nota}>{tx("Costul e cât dai tu pe produs, cu transportul de la furnizor. „Cât din vânzări” arată ce parte din produsele vândute e din acel produs.")}</p>
        {m.produse.map(p => (
          <div key={p.id} style={{ ...grid(110), alignItems: 'end', borderTop: '1px solid #f1f5f9', padding: '6px 0' }}>
            <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Produs</span><input value={p.nume} onChange={ev => setP(p.id, { nume: ev.target.value })} style={inp} /></label>
            <Num l="Preț de vânzare" unit="lei" v={p.pret} on={v => setP(p.id, { pret: v })} />
            <Num l="Cost de achiziție" unit="lei" v={p.cost} on={v => setP(p.id, { cost: v })} />
            <div style={{ ...box, padding: '8px 10px' }}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Marjă</div><strong style={{ color: p.pret > 0 && (1 - p.cost / p.pret) < 0.3 ? '#b45309' : undefined }}>{p.pret > 0 ? Math.round((1 - p.cost / p.pret) * 100) : 0}%</strong></div>
            <Num l="Cât din vânzări" unit="%" v={p.pondere} on={v => setP(p.id, { pondere: v })} />
            {m.produse.length > 1 && <button type="button" onClick={() => setM({ ...m, produse: m.produse.filter(x => x.id !== p.id) })} style={btnDel} aria-label={`Șterge ${p.nume}`}>Șterge</button>}
          </div>
        ))}
        <button type="button" onClick={() => setM({ ...m, produse: [...m.produse, { id: 'p' + Date.now(), nume: 'Produs nou', pret: 100, cost: 55, pondere: 10 }] })} style={btnAdd}>+ Produs</button>
        <div style={{ ...grid(160), marginTop: 10 }}><Num l="Produse într-o comandă, în medie" step={0.1} v={m.articoleComanda} on={v => setM({ ...m, articoleComanda: Math.max(1, v) })} /></div>
      </div>

      <div style={card}>
        <Pas n={4} t="Vizitatori, conversie și reclame" />
        <div style={grid(160)}>
          <Num l="Vizitatori pe lună" v={m.vizitatoriLuna} on={v => setM({ ...m, vizitatoriLuna: v })} />
          <Num l="Cost pe click în reclame" unit="lei" step={0.1} v={m.cpc} on={v => setM({ ...m, cpc: v })} />
        </div>
        <Slider l="Din 100 de vizitatori, câți cumpără (conversie)" v={m.conversiePct} min={0.2} max={5} step={0.1} on={v => setM({ ...m, conversiePct: v })} />
        <Slider l="Vizitatori aduși din reclame plătite" v={m.platitPct} min={0} max={100} on={v => setM({ ...m, platitPct: v })} />
        <p style={{ ...nota, margin: '-4px 0 10px' }}>{tx("Restul vin gratuit: căutări, rețele sociale, clienți care revin. La început, aproape totul vine din reclame.")}</p>
        <div style={grid(150)}>
          <Kpi t="Comenzi pe lună" v={nr1(magazinComenziLuna(m))} />
          <Kpi t="Cost reclame pe lună" v={lei(magazinReclameLuna(m))} />
          <Kpi t="Cost pe comandă din reclame" v={lei(magazinCAC(m))} c={magazinCAC(m) > e.cacMaxim ? '#b91c1c' : undefined} />
        </div>
      </div>

      <div style={card}>
        <Pas n={5} t="Livrare și retururi" />
        <Slider l="Comenzi returnate" v={m.returPct} min={0} max={40} on={v => setM({ ...m, returPct: v })} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {[{ t: 'Cosmetice (2–5%)', v: 4 }, { t: 'Electronice (cam 8%)', v: 8 }, { t: 'Haine (15–30%)', v: 22 }].map(x =>
            <button key={x.t} type="button" onClick={() => setM({ ...m, returPct: x.v })} style={{ padding: '6px 12px', borderRadius: 999, border: '1px solid #d1d5db', background: '#fff', fontSize: '0.8125rem', cursor: 'pointer', fontFamily: 'inherit' }}>{x.t}</button>)}
        </div>
        <p style={{ ...nota, margin: '-4px 0 10px' }}>{tx("Valorile pe categorii sunt orientative. În România, clientul online are, în general, 14 zile să renunțe la comandă fără motiv.")}</p>
        <div style={grid(150)}>
          <Num l="Produse returnate care nu se mai pot vinde" unit="%" v={m.pierdereReturPct} on={v => setM({ ...m, pierdereReturPct: Math.min(100, v) })} />
          <Num l="Curier pe colet" unit="lei" v={m.curier} on={v => setM({ ...m, curier: v })} />
          <Num l="Curier la retur" unit="lei" v={m.curierRetur} on={v => setM({ ...m, curierRetur: v })} />
          <Num l="Ambalaj pe comandă" unit="lei" v={m.ambalare} on={v => setM({ ...m, ambalare: v })} />
        </div>
        <div style={{ marginTop: 10 }}><AmNuAm val={m.curierPlatitClient} on={v => setM({ ...m, curierPlatitClient: v })} da="Clientul plătește livrarea" nu="Livrare gratuită (o plătesc eu)" /></div>
      </div>

      <div style={card}>
        <Pas n={6} t="Comisioane" />
        <div style={grid(170)}>
          <Num l="Plăți cu cardul / ramburs" unit="%" step={0.1} v={m.comisionPlataPct} on={v => setM({ ...m, comisionPlataPct: v })} />
          <Num l="Comision marketplace (0 dacă nu vinzi acolo)" unit="%" v={m.marketplacePct} on={v => setM({ ...m, marketplacePct: v })} />
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Comisioanele intră automat în Cheltuieli. Reclamele intră în costul fiecărei comenzi (pasul 6, Marfă), pentru că cresc odată cu vânzările.")}</p>
      </div>

      <LuniCard n={7} c={canale} setCanale={setCanale} eticheta="pentru comenzi" presete={[
        { t: 'La fel tot anul', s: Array(12).fill(1) },
        { t: 'Vârf în noiembrie–decembrie (reduceri, Crăciun)', s: [0.8, 0.8, 1, 1, 1, 0.8, 0.8, 1, 1, 1, 1.15, 1.15] },
      ]} />
      <Misiuni n={8} lista={MIS_MAGAZIN} bife={m.misiuni} set={b => setM({ ...m, misiuni: b })} />
    </div>
  );
}

export function GhidMagazin(p: GhidProps<ModelMagazin>) {
  const { m, setM } = p;
  const [aplicat, setAplicat] = React.useState(false);
  const set = (x: Partial<ModelMagazin>) => { setAplicat(false); setM({ ...m, ...x }); };
  const gen = devizMagazin(m);
  const echipa = magazinPersonal(m);
  const pastrat = p.investitie.filter(l => String(l.id).startsWith('nou_') || l.id === 'depozit_chirie').reduce((a, l) => a + l.valoare, 0);
  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>{tx("Magazinul tău online")}</h2><p style={{ ...nota, margin: 0 }}>{tx("Câteva întrebări despre cum vinzi; platforma face lista de investiții și echipa. Cam 2 minute.")}</p></div>
      <div style={card}><Pas n={1} t="Cum vinzi" />
        <Alege<TipMagazin> val={m.tip} on={v => set({ tip: v, ...(v === 'dropshipping' ? { produse: m.produse.map(x => ({ ...x, cost: Math.round(x.pret * 0.7) })) } : {}) })} opt={[
          { v: 'stoc', t: 'Revând produse cu stoc', d: 'Cumperi de la furnizori, ții marfa, o trimiți tu.' },
          { v: 'dropshipping', t: 'Dropshipping', d: 'Furnizorul trimite direct clientului. Fără stoc, dar marjă mai mică și mai puțin control.' },
          { v: 'brand', t: 'Brand propriu', d: 'Produse cu numele tău: marjă mai mare, investiție mai mare.' },
        ]} />
        {m.tip === 'dropshipping' && <p style={{ ...nota, margin: '10px 0 0' }}>{tx("Am pus costurile la 70% din preț, cât e de obicei marja mică din dropshipping. Pune prețurile reale ale furnizorului în Venituri.")}</p>}
      </div>
      <div style={card}><Pas n={2} t="Site-ul" />
        <Alege<Nivel3> val={m.nivel} on={v => set({ nivel: v })} opt={[{ v: 0, t: 'Simplu', d: 'Platformă cu abonament, temă gata făcută.' }, { v: 1, t: 'Mediu', d: 'Temă adaptată, integrări.' }, { v: 2, t: 'Avansat', d: 'Făcut la comandă.' }]} />
      </div>
      {m.tip !== 'dropshipping' && <div style={card}><Pas n={3} t="Unde ții marfa" />
        <AmNuAm val={m.depozit} on={v => { set({ depozit: v }); p.setChirieZero(!v); }} da="Închiriez un depozit" nu="Acasă / în spațiul meu" />
        <p style={{ ...nota, margin: 0 }}>{tx("Chiria o găsești la Cheltuieli.")}</p>
      </div>}
      <RezultatDeviz linii={gen} grupuri={GRUPURI_MAGAZIN} pastrat={pastrat} aplicat={aplicat} echipa={echipa} mergiLa={p.mergiLa}
        onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie)); p.setPersonal(echipa); p.onCompletat(); if (m.tip === 'dropshipping' || !m.depozit) p.setChirieZero(true); setAplicat(true); }} />
      <Misiuni n={10} lista={[
        { id: 'anpc', t: 'Citește regulile pentru magazine online', d: 'Informațiile obligatorii pe site, dreptul de retragere, garanția; pe site-ul ANPC.' },
        { id: 'platforme', t: 'Compară 2 platforme de magazin', d: 'Abonamentul lunar, comisionul pe vânzare, integrările cu curierii.' },
        { id: 'contabil', t: 'Întreabă un contabil de TVA și de facturare', d: 'Mai ales dacă vinzi și în alte țări.' },
      ]} bife={m.misiuni} set={b => set({ misiuni: b })} />
    </div>
  );
}

// ======================= AGENȚIE DE TURISM: VENITURI =======================
const MIS_AGENTIE = [
  { id: 'comisioane', t: 'Cere condițiile de colaborare de la 3 touroperatori', d: 'Comisionul pe pachete, bonusul la volum, cum se plătește. Comisioanele de aici sunt doar estimări.' },
  { id: 'concurenta', t: 'Notează prețurile la 3 agenții pentru aceeași vacanță', d: 'Vezi dacă cer taxă de serviciu la bilete și cât.' },
  { id: 'asigurare', t: 'Cere o ofertă pentru asigurarea de insolvență', d: 'Doar dacă organizezi pachete proprii; prima depinde de volum.' },
  { id: 'registru', t: 'Caută agențiile din orașul tău în registrul licențelor', d: 'Registrul public al ministerului; vezi câte sunt și ce tip au.' },
];

function ExcursieCalc({ e, set, onAdauga, eticheta }: { e: Excursie; set: (e: Excursie) => void; onAdauga?: () => void; eticheta?: string }) {
  const c = calcExcursie(e);
  const s = (x: Partial<Excursie>) => set({ ...e, ...x });
  return (
    <div>
      <label style={{ display: 'block', marginBottom: 8 }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Destinația / numele excursiei</span><input value={e.nume} onChange={ev => s({ nume: ev.target.value })} style={inp} /></label>
      <div style={grid(130)}>
        <Num l="Nopți" v={e.nopti} on={v => s({ nopti: Math.max(0, v) })} />
        <Num l="Participanți" v={e.participanti} on={v => s({ participanti: Math.max(1, v) })} />
        <Num l="Plecări pe an" v={e.pePan} on={v => s({ pePan: Math.max(0, v) })} />
        <Num l="Adaosul tău" unit="%" v={e.adaosPct} on={v => s({ adaosPct: v })} />
      </div>
      <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f766e', margin: '12px 0 6px' }}>Costuri pe persoană</div>
      <div style={grid(130)}>
        <Num l="Transport (avion, tren)" unit="lei" v={e.transportPers} on={v => s({ transportPers: v })} />
        <Num l="Cazare pe noapte" unit="lei" v={e.cazareNoapte} on={v => s({ cazareNoapte: v })} />
        <Num l="Masă pe zi" unit="lei" v={e.masaZi} on={v => s({ masaZi: v })} />
        <Num l="Intrări, bilete" unit="lei" v={e.intrariPers} on={v => s({ intrariPers: v })} />
        <Num l="Asigurare" unit="lei" v={e.asigurarePers} on={v => s({ asigurarePers: v })} />
      </div>
      <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f766e', margin: '12px 0 6px' }}>Costuri pe tot grupul</div>
      <div style={grid(130)}>
        <Num l="Autocar / microbuz" unit="lei" v={e.autocarTotal} on={v => s({ autocarTotal: v })} />
        <Num l="Ghid / însoțitor" unit="lei" v={e.ghidTotal} on={v => s({ ghidTotal: v })} />
        <Num l="Alte costuri" unit="lei" v={e.alteTotal} on={v => s({ alteTotal: v })} />
      </div>
      <div style={{ ...grid(140), marginTop: 12 }}>
        <Kpi t="Cost pe persoană" v={lei(c.costPers)} />
        <Kpi t="Preț de vânzare pe persoană" v={lei(c.pretPers)} />
        <Kpi t="Câștigi pe excursie" v={lei(c.castigExcursie)} c={c.castigExcursie >= 0 ? '#15803d' : '#b91c1c'} />
        <Kpi t="Participanți minimi ca să nu pierzi" v={c.minParticipanti != null ? String(c.minParticipanti) : '–'} c={c.minParticipanti != null && c.minParticipanti > e.participanti ? '#b91c1c' : undefined} />
      </div>
      <p style={{ ...nota, margin: '8px 0 10px' }}>Prețul e rotunjit în sus la 10 lei. Costurile de grup (autocar, ghid) se împart la participanți: dacă se înscriu mai puțini, câștigul scade repede. Pe an: {e.pePan} plecări, {lei(c.castigExcursie * e.pePan)} câștig.</p>
      {onAdauga && <button type="button" onClick={onAdauga} style={btnMare}>{eticheta ?? 'Adaugă la venituri'}</button>}
    </div>
  );
}

export function VenituriAgentie({ rez, m, setM, canale, setCanale, zileLuna }: {
  rez: Record<string, unknown>; m: ModelAgentie; setM: (m: ModelAgentie) => void; canale: Canale; setCanale: (c: Canale) => void; zileLuna: number;
}) {
  const [ciorna, setCiorna] = React.useState<Excursie>(EXCURSIE_NOUA());
  const pret = Number((rez.meniu as { pretMediu?: number })?.pretMediu) || 0;
  const rezLuna = agentieRezervariLuna(m);
  const fixe = Number(rez.cheltuieliFixe) || 0, contrib = (Number(rez.profitOperational) || 0) + fixe;
  const pragLuna = rezLuna > 0 && contrib > 0 ? fixe * rezLuna / contrib : null;
  const setR = (id: string, x: Partial<ProdusRevanzare>) => setM({ ...m, revanzare: m.revanzare.map(r => r.id === id ? { ...r, ...x } : r) });
  const castigRevanzare = m.revanzare.reduce((a, r) => a + r.valoare * r.comisionPct / 100 * r.luna, 0);
  const adauga = () => { setM({ ...m, activitate: 'organizatoare', excursii: [...m.excursii, ciorna] }); setCiorna(EXCURSIE_NOUA()); };
  return (
    <div>
      <div style={{ ...card, borderColor: '#99f6e4', background: '#f0fdfa' }}>
        <Pas n={1} t="Câte rezervări pe lună îți trebuie ca să nu pierzi bani" />
        <p style={nota}>{tx("O rezervare înseamnă un pachet, un bilet sau o cazare vândută, ori un participant la o excursie de-a ta. Venitul agenției e comisionul sau adaosul, nu toată suma plătită de client.")}</p>
        {pragLuna != null ? <>
          <div style={grid(140)}>
            <Kpi t="Rezervări pe lună" v={nr1(pragLuna)} />
            <Kpi t="Câștig mediu pe rezervare" v={lei(pret)} />
            <Kpi t="Câștig necesar pe lună" v={lei(pragLuna * pret)} />
          </div>
          <div style={{ fontSize: '0.875rem', marginTop: 10 }}>
            Tu ai estimat <strong>{nr1(rezLuna)} rezervări pe lună</strong>:{' '}
            {rezLuna >= pragLuna ? <span style={{ color: '#15803d', fontWeight: 600 }}>cu {nr1(rezLuna - pragLuna)} peste minim.</span>
              : <span style={{ color: '#b91c1c', fontWeight: 600 }}>cu {nr1(pragLuna - rezLuna)} sub minim. Așa pierzi bani în fiecare lună.</span>}
          </div>
        </> : <p style={nota}>{tx("Adaugă produse vândute în pasul 2.")}</p>}
      </div>

      <div style={card}>
        <Pas n={2} t="Comisioanele din revânzare" />
        <p style={nota}>Ce vinzi de la alții (touroperatori, companii aeriene, hoteluri, asigurători) și ce comision primești. <strong>Comisioanele puse aici sunt estimări</strong>, nu date verificate: diferă după partener, volum și contract. Pune-le pe cele din contractele tale.</p>
        {m.revanzare.map(r => (
          <div key={r.id} style={{ ...grid(110), alignItems: 'end', borderTop: '1px solid #f1f5f9', padding: '6px 0' }}>
            <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Ce vinzi</span><input value={r.nume} onChange={ev => setR(r.id, { nume: ev.target.value })} style={inp} /></label>
            <Num l="Valoare medie" unit="lei" v={r.valoare} on={v => setR(r.id, { valoare: v })} />
            <Num l="Comision" unit="%" step={0.5} v={r.comisionPct} on={v => setR(r.id, { comisionPct: v })} />
            <Num l="Câte pe lună" v={r.luna} on={v => setR(r.id, { luna: v })} />
            <div style={{ ...box, padding: '8px 10px' }}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Câștig pe lună</div><strong>{lei(r.valoare * r.comisionPct / 100 * r.luna)}</strong></div>
            <button type="button" onClick={() => setM({ ...m, revanzare: m.revanzare.filter(x => x.id !== r.id) })} style={btnDel} aria-label={`Șterge ${r.nume}`}>Șterge</button>
          </div>
        ))}
        <button type="button" onClick={() => setM({ ...m, revanzare: [...m.revanzare, { id: 'rv' + Date.now(), nume: 'Produs nou', valoare: 1000, comisionPct: 8, luna: 5 }] })} style={btnAdd}>+ Ce mai vinzi</button>
        <p style={{ ...nota, margin: '10px 0 0' }}>Câștig din revânzare: <strong>{lei(castigRevanzare)} pe lună</strong>, din vânzări de {lei(m.revanzare.reduce((a, r) => a + r.valoare * r.luna, 0))}.</p>
      </div>

      <div style={card}>
        <Pas n={3} t="Calculează-ți propria excursie" />
        <p style={nota}>Pune costurile, alege adaosul, vezi prețul pe persoană și câți participanți îți trebuie. Apoi o adaugi la venituri.
          {m.activitate === 'intermediara' && <> Atenție: ca să vinzi pachete proprii, agenția trebuie să fie <strong>organizatoare</strong> și să aibă garanție pentru insolvență. Butonul de jos schimbă tipul agenției.</>}</p>
        <ExcursieCalc e={ciorna} set={setCiorna} onAdauga={adauga} eticheta={m.activitate === 'intermediara' ? 'Devin agenție organizatoare și adaug excursia' : 'Adaugă excursia la venituri'} />
      </div>

      {m.excursii.length > 0 && (
        <div style={card}>
          <Pas n={4} t="Excursiile tale, în venituri" />
          {m.excursii.map(ex => (
            <details key={ex.id} style={{ borderTop: '1px solid #f1f5f9', padding: '8px 0' }}>
              <summary style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                <span><strong>{ex.nume}</strong> · {ex.participanti} participanți · {ex.pePan} plecări pe an</span>
                <strong>{lei(calcExcursie(ex).castigExcursie * ex.pePan)} pe an</strong>
              </summary>
              <div style={{ paddingTop: 10 }}>
                <ExcursieCalc e={ex} set={x => setM({ ...m, excursii: m.excursii.map(y => y.id === ex.id ? x : y) })} />
                <button type="button" onClick={() => setM({ ...m, excursii: m.excursii.filter(y => y.id !== ex.id) })} style={btnDel}>Scoate excursia din venituri</button>
              </div>
            </details>
          ))}
        </div>
      )}

      <div style={card}>
        <Pas n={m.excursii.length > 0 ? 5 : 4} t="Banii care trec prin agenție" />
        <div style={grid(150)}>
          <Kpi t="Rezervări pe lună" v={nr1(rezLuna)} />
          <Kpi t="Vânzări (cât plătesc clienții)" v={lei(agentieVolumLuna(m))} />
          <Kpi t="Venitul agenției (comisioane și adaos)" v={lei(rezLuna * pret)} c="#0f766e" />
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Diferența ajunge la touroperatori, hoteluri și transportatori. Planul financiar socotește doar venitul agenției. TVA-ul la agențiile de turism se calculează de obicei pe marjă, nu pe toată suma; verifică regimul cu un contabil.")}</p>
      </div>

      <LuniCard n={m.excursii.length > 0 ? 6 : 5} c={canale} setCanale={setCanale} eticheta="pentru rezervări" presete={[
        { t: 'La fel tot anul', s: Array(12).fill(1) },
        { t: 'Rezervări timpurii și vară', s: [1.15, 1.15, 1, 1, 1.15, 1.15, 1, 0.8, 0.8, 0.8, 0.8, 1] },
      ]} />
      <Misiuni n={m.excursii.length > 0 ? 7 : 6} lista={MIS_AGENTIE} bife={m.misiuni} set={b => setM({ ...m, misiuni: b })} />
    </div>
  );
}

export function GhidAgentie(p: GhidProps<ModelAgentie>) {
  const { m, setM } = p;
  const [aplicat, setAplicat] = React.useState(false);
  const set = (x: Partial<ModelAgentie>) => { setAplicat(false); setM({ ...m, ...x }); };
  const gen = devizAgentie(m);
  const echipa = agentiePersonal(m);
  const pastrat = p.investitie.filter(l => String(l.id).startsWith('nou_') || l.id === 'depozit_chirie').reduce((a, l) => a + l.valoare, 0);
  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>{tx("Agenția ta de turism")}</h2><p style={{ ...nota, margin: 0 }}>{tx("Câteva întrebări despre tipul agenției și spațiu; platforma face lista de investiții și echipa. Cam 2 minute.")}</p></div>
      <div style={card}><Pas n={1} t="Ce fel de agenție" />
        <Alege<ActivitateAgentie> val={m.activitate} on={v => set({ activitate: v })} opt={[
          { v: 'intermediara', t: 'Intermediară (detailistă)', d: 'Vinzi pachetele altora și primești comision.' },
          { v: 'organizatoare', t: 'Organizatoare (touroperator)', d: 'Îți faci pachetele proprii. Ai nevoie de garanție pentru insolvență.' },
        ]} />
        <p style={{ ...nota, margin: '10px 0 0' }}>{tx("Ambele au nevoie de licență de turism și de un director cu brevet. Agenția organizatoare trebuie să garanteze banii clienților dacă intră în insolvență (poliță de asigurare, scrisoare de garanție bancară sau alt instrument) și repatrierea, dacă pachetul include transport. Regulile se schimbă: verifică pe site-ul ministerului de resort înainte să depui actele.")}</p>
      </div>
      <div style={card}><Pas n={2} t="Unde lucrezi" />
        <Alege<PunctAgentie> val={m.punct} on={v => set({ punct: v })} opt={[
          { v: 'stradal', t: 'Spațiu cu vitrină', d: 'Clienții intră de pe stradă. Chirie mai mare, încredere mai ușor de câștigat.' },
          { v: 'birou', t: 'Online, doar cu birou', d: 'Vinzi prin site și telefon. Chirie mică, dar ai nevoie de mai mult marketing.' },
        ]} />
        <p style={{ ...nota, margin: '10px 0 0' }}>{tx("Și o agenție care vinde doar online are nevoie de licență; site-urile agențiilor fără licență pot fi închise. Ce se cere pentru sediu verifici la minister.")}</p>
      </div>
      <div style={card}><Pas n={3} t="Echipa" />
        <Num l="Agenți de vânzări (pe lângă director)" v={m.agenti} on={v => set({ agenti: Math.max(0, v) })} />
      </div>
      <RezultatDeviz linii={gen} grupuri={GRUPURI_AGENTIE} pastrat={pastrat} aplicat={aplicat} echipa={echipa} mergiLa={p.mergiLa}
        onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie)); p.setPersonal(echipa); p.onCompletat(); setAplicat(true); }} />
      <Misiuni n={10} lista={[
        { id: 'licenta', t: 'Citește procedura de licențiere a ministerului', d: 'Documentele cerute și unde se depun (online sau la sediu).' },
        { id: 'brevet', t: 'Verifică dacă îndeplinești condițiile pentru brevet', d: 'Studii, experiență, eventual o limbă străină. Altfel angajezi un director cu brevet.' },
        { id: 'contabil', t: 'Întreabă un contabil de regimul de TVA pentru agenții', d: 'Regimul special pe marjă schimbă mult calculul.' },
      ]} bife={m.misiuni} set={b => set({ misiuni: b })} />
    </div>
  );
}
