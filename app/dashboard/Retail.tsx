/** @jsxImportSource @/lib/jsx */
'use client';

import { tx, cheiVizibile } from '@/lib/continut';
import React from 'react';
import { fmt } from './shared';
import { Pas, AmNuAm, Num } from './Venituri';
import { Minim, LuniCard, Misiuni, Alege, RezultatDeviz, aplicaDeviz, pragExact, type GhidProps } from './DomeniuNou';
import type { Canale } from '@/lib/canale';
import type { Program } from '@/lib/financiar';
import type { Nivel3 } from '@/lib/modeleDomenii';
import {
  ModelRetail, TipRetail, CategorieRetail, INTREBARI, NUME_TIP, PROGRAM_TIP, GRUPURI_RETAIL,
  bazaTip, retailNou, categoriiPentru, retailCalc, retailPersonal, devizRetail,
} from '@/lib/retail';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 16 };
const nota: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 };
const inp: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };
const grid = (min = 150): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 10 });
const box: React.CSSProperties = { background: '#f8fafc', borderRadius: 12, padding: '10px 12px' };
const btnAdd: React.CSSProperties = { border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const btnDel: React.CSSProperties = { border: '1px solid #fecaca', background: '#fff', color: '#b91c1c', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const Kpi = ({ t, v, c, s }: { t: string; v: string; c?: string; s?: string }) => <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{tx(t)}</div><div style={{ fontWeight: 700, fontSize: '1.125rem', color: c }}>{v}</div>{s && <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{s}</div>}</div>;
const nr1 = (x: number) => x.toFixed(1).replace('.', ',');

const PIERDERI = [
  'produse expirate sau alterate (lactate, pâine, legume)',
  'furturi din magazin și din partea angajaților',
  'produse sparte, strivite, cu ambalaj deteriorat',
  'greșeli la recepția mărfii și la casă (cantități, prețuri)',
  'diferențe găsite la inventar',
  'mostre, degustări, produse folosite în magazin',
];

const MISIUNI_TIP: Record<TipRetail, { id: string; t: string; d: string }[]> = {
  proximitate: [
    { id: 'trafic', t: 'Numără oamenii care trec prin fața spațiului', d: 'O oră dimineața, una la prânz și una seara, într-o zi de lucru și sâmbătă.' },
    { id: 'concurenta', t: 'Vezi ce magazine sunt la 5 minute de mers', d: 'Programul, prețurile la 10 produse de bază, cât de pline sunt.' },
    { id: 'alcool', t: 'Întreabă la primărie ce îți trebuie pentru alcool și tutun', d: 'Acordul sau autorizația de funcționare și taxele.' },
    { id: 'furnizori', t: 'Cere condiții de la 3 distribuitori', d: 'Comanda minimă, termenul de plată, cât de des livrează.' },
  ],
  bacanie: [
    { id: 'clienti', t: 'Vezi cine locuiește și lucrează în zonă', d: 'Băcăniile merg unde oamenii plătesc pentru calitate.' },
    { id: 'producatori', t: 'Vorbește cu 5 producători locali', d: 'Prețul de achiziție, cantitatea minimă, dacă au acte pentru vânzare.' },
    { id: 'dsv', t: 'Întreabă la DSVSA ce cer pentru tejghea', d: 'Feliatul și vânzarea la kilogram au reguli de igienă.' },
  ],
  petshop: [
    { id: 'clinici', t: 'Vezi câte cabinete veterinare sunt în zonă', d: 'Pot fi parteneri: îți trimit clienți.' },
    { id: 'furnizori', t: 'Cere liste de prețuri de la 2 distribuitori de hrană', d: 'Marjele la hrană sunt mici; contează discountul de volum.' },
    { id: 'dsvsa', t: 'Întreabă la DSVSA de înregistrare', d: 'Pentru hrană pentru animale și, mai ales, pentru animale vii.' },
  ],
  plafar: [
    { id: 'concurenta', t: 'Vezi farmaciile și plafarele din zonă', d: 'Ce branduri au, ce prețuri, dacă au consultant.' },
    { id: 'suplimente', t: 'Verifică dacă suplimentele sunt notificate', d: 'Cere furnizorului dovada; vânzarea fără notificare e o problemă.' },
    { id: 'furnizori', t: 'Cere condiții de la 3 furnizori', d: 'Termenul de valabilitate la livrare și dacă primesc retur la produsele expirate.' },
  ],
  neperisabile: [
    { id: 'pret', t: 'Compară prețurile cu hipermarketurile', d: 'Clienții de aici caută prețul; vezi la ce produse poți concura.' },
    { id: 'furnizori', t: 'Cere condiții de la 3 distribuitori', d: 'Discount pe volum, termen de plată, transport.' },
    { id: 'depozit', t: 'Verifică dacă spațiul are loc de descărcare', d: 'Paleții vin cu camionul; ai nevoie de acces și de rampă sau transpalet.' },
  ],
};

// ======================= VENITURI =======================
export function VenituriRetail({ rez, m, setM, canale, setCanale, program, setProgram, zileLuna, suprafata }: {
  rez: Record<string, unknown>; m: ModelRetail; setM: (m: ModelRetail) => void; canale: Canale; setCanale: (c: Canale) => void; program: Program; setProgram: (p: Program) => void; zileLuna: number; suprafata: number;
}) {
  const k = retailCalc(m, zileLuna, suprafata);
  const prag = pragExact(rez, m.bonuriZi);
  const setC = (id: string, x: Partial<CategorieRetail>) => setM({ ...m, categorii: m.categorii.map(c => c.id === id ? { ...c, ...x } : c) });
  const sumaPond = m.categorii.reduce((a, c) => a + c.pondere, 0);
  return (
    <div>
      <Minim titlu="Câte bonuri pe zi îți trebuie ca să nu pierzi bani" unitate="Bonuri" prag={prag} estimat={m.bonuriZi} pretMediu={m.bonMediu} zileSapt={program.zile} zileLuna={zileLuna} />

      <div style={card}>
        <Pas n={2} t="Rulajul și marja" />
        <div style={grid(150)}>
          <Num l="Bonuri pe zi" v={m.bonuriZi} on={v => setM({ ...m, bonuriZi: v })} />
          <Num l="Bon mediu" unit="lei" v={m.bonMediu} on={v => setM({ ...m, bonMediu: v })} />
          <Num l="Zile deschise pe săptămână" v={program.zile} on={v => setProgram({ ...program, zile: Math.min(7, Math.max(1, v)) })} />
          <Num l="Ore pe zi" v={program.ore} on={v => setProgram({ ...program, ore: Math.min(24, Math.max(2, v)) })} />
        </div>
        <div style={{ ...grid(150), marginTop: 12 }}>
          <Kpi t="Rulaj (vânzări) pe lună" v={lei(k.vanzariLuna)} />
          <Kpi t="Marjă brută medie" v={`${nr1(k.marja)}%`} />
          <Kpi t="Marjă brută pe lună" v={lei(k.profitBrutLuna)} c="#0f766e" s="din ea plătești chiria, salariile, utilitățile" />
          <Kpi t="Vânzări pe mp de vânzare" v={lei(k.vanzariMp)} s="pe lună" />
        </div>
      </div>

      <div style={card}>
        <Pas n={3} t="Categoriile de produse" />
        <p style={nota}>Fiecare categorie are marja ei, cât stă pe raft și cât se pierde. Valorile de pornire sunt estimări; pune-le pe ale tale după ce primești listele de prețuri de la furnizori.
          {Math.abs(sumaPond - 100) > 0.5 && <strong style={{ color: '#b45309' }}> Ponderile însumează {Math.round(sumaPond)}%; le socotesc proporțional.</strong>}</p>
        {m.categorii.map(c => (
          <div key={c.id} style={{ ...grid(105), alignItems: 'end', borderTop: '1px solid #f1f5f9', padding: '8px 0' }}>
            <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Categorie</span><input value={c.nume} onChange={e => setC(c.id, { nume: e.target.value })} style={inp} /></label>
            <Num l="Din vânzări" unit="%" v={c.pondere} on={v => setC(c.id, { pondere: v })} />
            <Num l="Marjă brută" unit="%" v={c.marja} on={v => setC(c.id, { marja: Math.min(95, v) })} />
            <Num l="Zile de stoc" v={c.zileStoc} on={v => setC(c.id, { zileStoc: v })} />
            <Num l="Pierderi" unit="%" step={0.5} v={c.pierderi} on={v => setC(c.id, { pierderi: v })} />
            <Num l="Produse diferite (SKU)" v={c.sku} on={v => setC(c.id, { sku: v })} />
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8125rem', paddingBottom: 8 }}><input type="checkbox" checked={c.tva21} onChange={e => setC(c.id, { tva21: e.target.checked })} style={{ width: 18, height: 18, accentColor: '#0f766e' }} />TVA standard</label>
            <button type="button" onClick={() => setM({ ...m, categorii: m.categorii.filter(x => x.id !== c.id) })} style={btnDel} aria-label={`Șterge ${c.nume}`}>Șterge</button>
          </div>
        ))}
        <button type="button" onClick={() => setM({ ...m, categorii: [...m.categorii, { id: 'cat_' + Date.now(), nume: 'Categorie nouă', pondere: 5, marja: 25, zileStoc: 30, pierderi: 1, sku: 50, tva21: true }] })} style={btnAdd}>+ Categorie</button>
        <p style={{ ...nota, margin: '10px 0 0' }}>„TVA standard” se bifează la ce nu e aliment (băuturi alcoolice, curățenie, cosmetice, accesorii). Cotele de TVA se schimbă des: verifică-le cu un contabil. Ponderea la cota standard intră automat în fila Taxe ({k.pondere21}% din vânzări).</p>
      </div>

      <div style={card}>
        <Pas n={4} t="Stocul și furnizorii" />
        <Num l="Termenul de plată la furnizori" unit="zile" v={m.termenFurnizori} on={v => setM({ ...m, termenFurnizori: v })} />
        <div style={{ ...grid(150), marginTop: 12 }}>
          <Kpi t="Produse diferite (SKU active)" v={fmt(k.sku)} />
          <Kpi t="Zile de stoc, în medie" v={nr1(k.zileStoc)} s={`stocul se întoarce de ${nr1(k.rotatie)} ori pe an`} />
          <Kpi t="Bani ținuți în marfă" v={lei(k.stoc)} s="la preț de achiziție" />
          <Kpi t="Cât îți „împrumută” furnizorii" v={lei(k.creditFurnizori)} s={`marfa plătită după ${m.termenFurnizori} zile`} />
          <Kpi t="Bani proprii blocați în stoc" v={lei(k.banStoc)} c={k.banStoc > 0 ? '#b45309' : '#15803d'} s={k.banStoc > 0 ? 'stocul stă mai mult decât termenul de plată' : 'vinzi marfa înainte s-o plătești'} />
          <Kpi t="Pierderi, în medie" v={`${nr1(k.pierderi)}%`} s={`circa ${lei(k.costLuna * k.pierderi / 100)} pe lună`} />
        </div>
        <details style={{ marginTop: 12 }}>
          <summary style={{ cursor: 'pointer', fontWeight: 600, color: '#0f766e' }}>Ce intră la pierderi</summary>
          <ul style={{ margin: '8px 0 0', paddingLeft: 20, fontSize: '0.875rem', lineHeight: 1.6 }}>{PIERDERI.map(x => <li key={x}>{x}</li>)}</ul>
          <p style={{ ...nota, margin: '6px 0 0' }}>{tx("Pierderile cresc costul mărfii: pentru 100 lei de marfă vândută, cumperi 100 lei plus pierderile.")}</p>
        </details>
      </div>

      <LuniCard n={5} c={canale} setCanale={setCanale} eticheta="pentru vânzări" presete={[
        { t: 'La fel tot anul', s: Array(12).fill(1) },
        { t: 'Sărbători mai bune (Paște, Crăciun)', s: [0.8, 1, 1, 1.15, 1, 1, 1, 1, 1, 1, 1, 1.15] },
        { t: 'Vara mai slabă (oamenii pleacă)', s: [1, 1, 1, 1, 1, 1, 0.8, 0.8, 1, 1, 1, 1.15] },
      ]} />
      <Misiuni n={6} lista={MISIUNI_TIP[bazaTip(m.tip)]} bife={m.misiuni} set={b => setM({ ...m, misiuni: b })} />
    </div>
  );
}

// ======================= GHID (Pas 0) =======================
export function GhidRetail(p: GhidProps<ModelRetail> & { program: Program; setProgram: (p: Program) => void; zileLuna: number }) {
  const { m, setM } = p;
  const [aplicat, setAplicat] = React.useState(false);
  const set = (x: Partial<ModelRetail>) => { setAplicat(false); setM({ ...m, ...x }); };
  const k = retailCalc(m, p.zileLuna, p.suprafata);
  const gen = devizRetail(m, p.suprafata, p.zileLuna, p.program);
  const echipa = retailPersonal(m, p.program);
  const pastrat = p.investitie.filter(l => String(l.id).startsWith('nou_') || l.id === 'depozit_chirie').reduce((a, l) => a + l.valoare, 0);
  const raspunde = (id: string, v: boolean) => {
    const r = { ...m.raspunsuri, [id]: v };
    set({ raspunsuri: r, categorii: categoriiPentru(m.tip, r, m.categorii) });
    if (id === 'nonstop') p.setProgram(v ? { zile: 7, ore: 24 } : PROGRAM_TIP[m.tip]);
  };
  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>{tx("Magazinul tău")}</h2><p style={{ ...nota, margin: 0 }}>{tx("Întrebările se schimbă după ce vinzi. Platforma face lista de investiții, stocul inițial și echipa. Cam 3 minute.")}</p></div>
      <div style={card}><Pas n={1} t="Ce fel de magazin" />
        <Alege<TipRetail> val={m.tip} on={v => { setAplicat(false); setM(retailNou(v, p.suprafata)); p.setProgram(PROGRAM_TIP[v]); }} opt={cheiVizibile(Object.keys(NUME_TIP) as TipRetail[]).map(t => ({ v: t, t: NUME_TIP[t] }))} />
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Dacă schimbi tipul, categoriile și răspunsurile pornesc de la zero.")}</p>
      </div>
      <div style={card}><Pas n={2} t={`Ce vinzi (${NUME_TIP[m.tip].toLowerCase()})`} />
        <div style={{ display: 'grid', gap: 10 }}>
          {INTREBARI[m.tip].map(q => (
            <div key={q.id} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px' }}>
              <div style={{ fontWeight: 600, marginBottom: 2 }}>{tx(q.t)}</div>
              <div style={{ fontSize: '0.8125rem', color: '#4b5563', marginBottom: 8 }}>{tx(q.d)}</div>
              <AmNuAm val={!!m.raspunsuri[q.id]} on={v => raspunde(q.id, v)} da="Da" nu="Nu" />
            </div>
          ))}
        </div>
      </div>
      <div style={card}><Pas n={3} t="Spațiul" />
        <Alege<'gol' | 'amenajat'> val={m.cladire} on={v => set({ cladire: v })} opt={[{ v: 'gol', t: 'Amenajez un spațiu gol' }, { v: 'amenajat', t: 'Preiau un magazin amenajat', d: 'Fără lucrări de amenajare.' }]} />
        <div style={{ ...grid(160), marginTop: 10 }}>
          <Num l="Din suprafață, zona de vânzare" unit="%" v={m.pctVanzare} on={v => set({ pctVanzare: Math.min(100, Math.max(10, v)) })} />
          <Num l="Vitrine și frigidere comerciale" v={m.vitrineFrig} on={v => set({ vitrineFrig: v })} />
        </div>
        <div style={{ marginTop: 10 }}><Alege<Nivel3> val={m.nivel} on={v => set({ nivel: v })} opt={[{ v: 0, t: 'Economic' }, { v: 1, t: 'Mediu' }, { v: 2, t: 'Premium' }]} /></div>
      </div>
      <div style={card}><Pas n={4} t="Încap produsele?" />
        <div style={grid(150)}>
          <Kpi t="Produse diferite (SKU)" v={fmt(k.sku)} />
          <Kpi t="Metri de raft necesari" v={`${k.mlRaft} m`} s="circa 30 de produse pe metru, pe 5 polițe" />
          <Kpi t="Zona de vânzare" v={`${Math.round(k.mpVanzare)} mp`} s={`din ${Math.round(p.suprafata)} mp`} />
          <Kpi t="Loc necesar pentru rafturi" v={`~${k.mpNecesar} mp`} c={k.mpNecesar > k.mpVanzare ? '#b91c1c' : '#15803d'} s="gondole pe două fețe și culoare" />
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{k.mpNecesar > k.mpVanzare ? 'Nu încap toate produsele: scade numărul de produse diferite în Venituri, pas 3, sau caută un spațiu mai mare.' : 'Produsele încap în zona de vânzare.'} Calculul e orientativ: depinde de mărimea produselor.</p>
      </div>
      <RezultatDeviz linii={gen} grupuri={GRUPURI_RETAIL} pastrat={pastrat} aplicat={aplicat} echipa={echipa} mergiLa={p.mergiLa}
        onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie)); p.setPersonal(echipa); p.onCompletat(); setAplicat(true); }} />
      <Misiuni n={10} lista={[
        { id: 'oferte_mobilier', t: 'Cere oferte pentru rafturi și frigidere', d: 'De la 2 firme de mobilier comercial; întreabă de second-hand.' },
        { id: 'avize', t: 'Întreabă la primărie, DSP și DSVSA ce avize îți trebuie', d: 'Depind de ce vinzi: alimente, alcool, hrană pentru animale.' },
        { id: 'contract', t: 'Verifică în contractul de chirie destinația spațiului', d: 'Spațiul trebuie să permită comerțul cu ce vrei să vinzi.' },
      ]} bife={m.misiuni} set={b => set({ misiuni: b })} />
    </div>
  );
}
