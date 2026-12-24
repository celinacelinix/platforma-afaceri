/** @jsxImportSource @/lib/jsx */
'use client';

import { tx } from '@/lib/continut';
import React from 'react';
import { fmt } from './shared';
import { Pas, AmNuAm, Num, ZiSaptLuna } from './Venituri';
import { Minim, LuniCard, Misiuni, Alege, RezultatDeviz, aplicaDeviz, pragExact, type GhidProps } from './DomeniuNou';
import type { Canale } from '@/lib/canale';
import type { Program } from '@/lib/financiar';
import type { TipCladire, Nivel3 } from '@/lib/modeleDomenii';
import {
  ModelSpalatorie, TipSpalatorie, ServiciuSp, spalatorieCalc, spalatoriePersonal, devizSpalatorie, GRUPURI_SPALATORIE,
  ModelConstructii, Lucrare, constructiiCalc, constructiiPersonal, devizConstructii, GRUPURI_CONSTRUCTII,
} from '@/lib/modeleDomenii2';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 16 };
const nota: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 };
const inp: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };
const grid = (min = 150): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 10 });
const box: React.CSSProperties = { background: '#f8fafc', borderRadius: 12, padding: '10px 12px' };
const btnAdd: React.CSSProperties = { border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const btnDel: React.CSSProperties = { border: '1px solid #fecaca', background: '#fff', color: '#b91c1c', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const Kpi = ({ t, v }: { t: string; v: string }) => <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{tx(t)}</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{v}</div></div>;
const nr1 = (x: number) => x.toFixed(1).replace('.', ',');

const MIS_SPALATORIE = [
  { id: 'preturi', t: 'Notează prețurile la 5 spălătorii din zonă', d: 'Cât costă un ciclu self-service, o spălare exterior și una completă.' },
  { id: 'trafic', t: 'Numără mașinile la o spălătorie vecină', d: 'O oră vineri după-amiază și o oră sâmbătă dimineață.' },
  { id: 'apa', t: 'Cere aviz și preț de la compania de apă', d: 'Prețul pe mc pentru apă și canalizare și ce debit poți primi.' },
  { id: 'mediu', t: 'Întreabă la agenția de mediu ce cer pentru spălătorie', d: 'Separator de hidrocarburi, analize ale apei, autorizații.' },
  { id: 'flote', t: 'Vorbește cu 3 firme cu mașini de serviciu', d: 'Flotele pot aduce contracte lunare constante.' },
];
const MIS_CONSTRUCTII = [
  { id: 'preturi', t: 'Cere prețuri de la 3 firme pentru aceeași lucrare', d: 'De exemplu renovarea unei băi de 4 mp; compară manopera separat de materiale.' },
  { id: 'cerere', t: 'Vezi câte cereri de lucrări apar în zona ta', d: 'Pe site-urile de anunțuri și în grupurile locale, timp de 2 săptămâni.' },
  { id: 'furnizori', t: 'Deschide cont la 2 depozite de materiale', d: 'Întreabă de discount pentru firme și de plata la termen.' },
  { id: 'oameni', t: 'Află ce salarii cer meseriașii în orașul tău', d: 'Pentru zidar, faianțar, zugrav, instalator, electrician.' },
  { id: 'autorizari', t: 'Verifică ce autorizări cer lucrările tale', d: 'Instalațiile electrice și de gaz cer de obicei autorizare specială.' },
];

// ======================= SPĂLĂTORIE: VENITURI =======================
export function VenituriSpalatorie({ rez, m, setM, canale, setCanale, program, setProgram, zileLuna }: {
  rez: Record<string, unknown>; m: ModelSpalatorie; setM: (m: ModelSpalatorie) => void; canale: Canale; setCanale: (c: Canale) => void; program: Program; setProgram: (p: Program) => void; zileLuna: number;
}) {
  const pret = Number((rez.meniu as { pretMediu?: number })?.pretMediu) || 0;
  const calc = spalatorieCalc(m, program.ore);
  const prag = pragExact(rez, calc.spalari);
  const setS = (id: string, x: Partial<ServiciuSp>) => setM({ ...m, servicii: m.servicii.map(s => s.id === id ? { ...s, ...x } : s) });
  const tipuri: ('self' | 'personal')[] = m.tip === 'self' ? ['self'] : m.tip === 'personal' ? ['personal'] : ['self', 'personal'];
  return (
    <div>
      <Minim titlu="Câte spălări îți trebuie ca să nu pierzi bani" unitate="Spălări" prag={prag} estimat={calc.spalari} pretMediu={pret} zileSapt={program.zile} zileLuna={zileLuna} />

      <div style={card}>
        <Pas n={2} t="Boxele și programul" />
        <div style={grid(150)}>
          {m.tip !== 'personal' && <Num l="Boxe self-service" v={m.boxeSelf} on={v => setM({ ...m, boxeSelf: v })} />}
          {m.tip !== 'self' && <Num l="Boxe cu personal" v={m.boxePersonal} on={v => setM({ ...m, boxePersonal: v })} />}
          <Num l="Zile deschise pe săptămână" v={program.zile} on={v => setProgram({ ...program, zile: Math.min(7, Math.max(1, v)) })} />
          <Num l="Ore pe zi" v={program.ore} on={v => setProgram({ ...program, ore: Math.min(24, Math.max(2, v)) })} />
        </div>
      </div>

      <div style={card}>
        <Pas n={3} t="Ce speli și cât costă" />
        <p style={nota}>{tx("Costul pe spălare înseamnă apă, curent, chimicale și lavete. „Cât din spălări” arată ce parte din spălările acelui tip de boxă sunt pentru serviciul respectiv.")}</p>
        {tipuri.map(t => (
          <div key={t} style={{ marginBottom: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f766e', margin: '6px 0' }}>{t === 'self' ? 'Boxe self-service' : 'Boxe cu personal'}</div>
            {m.servicii.filter(s => s.tip === t).map(s => (
              <div key={s.id} style={{ ...grid(110), alignItems: 'end', borderTop: '1px solid #f1f5f9', padding: '6px 0' }}>
                <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Serviciu</span><input value={s.nume} onChange={e => setS(s.id, { nume: e.target.value })} style={inp} /></label>
                <Num l="Preț" unit="lei" v={s.pret} on={v => setS(s.id, { pret: v })} />
                <Num l="Ține boxa" unit="min" v={s.durata} on={v => setS(s.id, { durata: Math.max(3, v) })} />
                <Num l="Cost pe spălare" unit="lei" v={s.cost} on={v => setS(s.id, { cost: v })} />
                <Num l="Cât din spălări" unit="%" v={s.pondere} on={v => setS(s.id, { pondere: v })} />
              </div>
            ))}
            <button type="button" onClick={() => setM({ ...m, servicii: [...m.servicii, { id: 'sv' + Date.now(), tip: t, nume: 'Serviciu nou', pret: 50, durata: 20, cost: 6, pondere: 10 }] })} style={btnAdd}>+ Serviciu</button>
          </div>
        ))}
      </div>

      <div style={card}>
        <Pas n={4} t="Cât de ocupate sunt boxele" />
        <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: 6 }}>Timp ocupat: <strong>{m.ocupare}%</strong> din programul boxelor</label>
        <input type="range" min={5} max={90} step={1} value={m.ocupare} onChange={e => setM({ ...m, ocupare: Number(e.target.value) })} style={{ width: '100%', accentColor: '#0f766e' }} aria-label="Grad de ocupare a boxelor" />
        <p style={{ ...nota, margin: '6px 0 10px' }}>{tx("Boxele stau goale mare parte din zi și se umplu vinerea și în weekend; un procent mic e normal. Verifică la o spălătorie vecină.")}</p>
        <div style={{ ...grid(150), marginBottom: 10 }}>
          <Kpi t="Spălări pe zi" v={nr1(calc.spalari)} />
          <Kpi t="Cel mult încap pe zi" v={String(calc.max)} />
          <Kpi t="Încasare medie pe spălare" v={lei(pret)} />
        </div>
        <ZiSaptLuna zileSapt={program.zile} zileLuna={zileLuna} rows={[{ t: 'Încasări (cu TVA)', zi: calc.spalari * pret, bold: true }, ...(prag != null ? [{ t: 'Minimul ca să nu pierzi', zi: prag * pret, cul: '#6b7280' }] : [])]} />
      </div>

      <LuniCard n={5} c={canale} setCanale={setCanale} eticheta="pentru spălări" presete={[
        { t: 'La fel tot anul', s: Array(12).fill(1) },
        { t: 'Iarna și primăvara mai bune (sare, noroi, polen)', s: [1.15, 1.15, 1.15, 1.15, 1, 1, 0.8, 0.8, 1, 1, 1, 1.15] },
      ]} />
      <Misiuni n={6} lista={MIS_SPALATORIE} bife={m.misiuni} set={b => setM({ ...m, misiuni: b })} />
    </div>
  );
}

// ======================= CONSTRUCȚII: VENITURI =======================
export function VenituriConstructii({ rez, m, setM, canale, setCanale, program, setProgram, zileLuna }: {
  rez: Record<string, unknown>; m: ModelConstructii; setM: (m: ModelConstructii) => void; canale: Canale; setCanale: (c: Canale) => void; program: Program; setProgram: (p: Program) => void; zileLuna: number;
}) {
  const pret = Number((rez.meniu as { pretMediu?: number })?.pretMediu) || 0;
  const calc = constructiiCalc(m, zileLuna);
  // pe lună, fără rotunjirea pe zi (o lucrare pe zi e o fracție mică)
  const fixe = Number(rez.cheltuieliFixe) || 0, contrib = (Number(rez.profitOperational) || 0) + fixe;
  const pragLuna = calc.lucrariLuna > 0 && contrib > 0 ? fixe * calc.lucrariLuna / contrib : null;
  const setL = (id: string, x: Partial<Lucrare>) => setM({ ...m, lucrari: m.lucrari.map(s => s.id === id ? { ...s, ...x } : s) });
  const peste = pragLuna != null ? calc.lucrariLuna - pragLuna : 0;
  return (
    <div>
      <div style={{ ...card, borderColor: '#99f6e4', background: '#f0fdfa' }}>
        <Pas n={1} t="Câte lucrări pe lună îți trebuie ca să nu pierzi bani" />
        <p style={nota}>{tx("Calculat din cheltuielile puse în pașii 1–3 (salariile echipelor sunt cel mai mare cost și se plătesc și când nu ai lucrări) și din valoarea medie a unei lucrări.")}</p>
        {pragLuna != null ? <>
          <div style={grid(140)}>
            <Kpi t="Lucrări pe lună" v={nr1(pragLuna)} />
            <Kpi t="Facturat pe lună" v={lei(pragLuna * pret)} />
            <Kpi t="Facturat pe an" v={lei(pragLuna * pret * 12)} />
          </div>
          <div style={{ fontSize: '0.875rem', marginTop: 10 }}>
            Tu ai estimat <strong>{nr1(calc.lucrariLuna)} lucrări pe lună</strong>:{' '}
            {peste >= 0 ? <span style={{ color: '#15803d', fontWeight: 600 }}>cu {nr1(peste)} peste minim.</span>
              : <span style={{ color: '#b91c1c', fontWeight: 600 }}>cu {nr1(-peste)} sub minim. Așa pierzi bani în fiecare lună.</span>}
          </div>
        </> : <p style={nota}>{tx("Cu prețurile actuale, materialele și costurile pe lucrare depășesc prețul. Verifică valorile.")}</p>}
      </div>

      <div style={card}>
        <Pas n={2} t="Echipele și programul" />
        <div style={grid(150)}>
          <Num l="Echipe" v={m.echipe} on={v => setM({ ...m, echipe: Math.max(1, v) })} />
          <Num l="Oameni într-o echipă (cu șeful)" v={m.oameniEchipa} on={v => setM({ ...m, oameniEchipa: Math.max(1, v) })} />
          <Num l="Salariu brut muncitor" unit="lei" v={m.salariuMuncitor} on={v => setM({ ...m, salariuMuncitor: v })} />
          <Num l="Zile lucrate pe săptămână" v={program.zile} on={v => setProgram({ ...program, zile: Math.min(7, Math.max(1, v)) })} />
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Apasă „Propune echipa” din pasul 2, Personal, după ce schimbi echipele.")}</p>
      </div>

      <div style={card}>
        <Pas n={3} t="Lucrările pe care le faci" />
        <p style={nota}>{tx("Valoarea e cât facturezi clientului pentru o lucrare tipică. „Zile” înseamnă câte zile ține o echipă ocupată. „Materiale” e partea din valoare care se duce pe materiale.")}</p>
        {m.lucrari.map(s => (
          <div key={s.id} style={{ ...grid(110), alignItems: 'end', borderTop: '1px solid #f1f5f9', padding: '6px 0' }}>
            <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Lucrare</span><input value={s.nume} onChange={e => setL(s.id, { nume: e.target.value })} style={inp} /></label>
            <Num l="Valoare" unit="lei" v={s.valoare} on={v => setL(s.id, { valoare: v })} />
            <Num l="Zile echipă" v={s.zile} on={v => setL(s.id, { zile: Math.max(1, v) })} />
            <Num l="Materiale" unit="%" v={s.materialePct} on={v => setL(s.id, { materialePct: Math.min(90, v) })} />
            <Num l="Cât din lucrări" unit="%" v={s.pondere} on={v => setL(s.id, { pondere: v })} />
            {m.lucrari.length > 1 && <button type="button" onClick={() => setM({ ...m, lucrari: m.lucrari.filter(x => x.id !== s.id) })} style={btnDel} aria-label={`Șterge ${s.nume}`}>Șterge</button>}
          </div>
        ))}
        <button type="button" onClick={() => setM({ ...m, lucrari: [...m.lucrari, { id: 'lc' + Date.now(), nume: 'Lucrare nouă', valoare: 15000, zile: 8, materialePct: 40, pondere: 10 }] })} style={btnAdd}>+ Lucrare</button>
        <div style={{ marginTop: 12 }}>
          <AmNuAm val={m.materialeIncluse} on={v => setM({ ...m, materialeIncluse: v })} da="Eu cumpăr materialele" nu="Clientul le cumpără" />
          <p style={{ ...nota, margin: 0 }}>{m.materialeIncluse ? 'Valoarea lucrării include materialele; costul lor intră la marfă.' : 'Facturezi doar manopera: pune valori mai mici la lucrări (fără materiale).'}</p>
        </div>
      </div>

      <div style={card}>
        <Pas n={4} t="Cât de ocupate sunt echipele" />
        <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: 6 }}>Zile ocupate cu lucrări vândute: <strong>{m.ocupare}%</strong></label>
        <input type="range" min={10} max={95} step={1} value={m.ocupare} onChange={e => setM({ ...m, ocupare: Number(e.target.value) })} style={{ width: '100%', accentColor: '#0f766e' }} aria-label="Grad de ocupare a echipelor" />
        <p style={{ ...nota, margin: '6px 0 10px' }}>{tx("Între lucrări pierzi zile cu ofertarea, așteptarea materialelor și vremea. 100% nu se atinge în practică.")}</p>
        <div style={{ ...grid(150), marginBottom: 10 }}>
          <Kpi t="Lucrări pe lună" v={nr1(calc.lucrariLuna)} />
          <Kpi t="Cel mult, cu echipele tale" v={nr1(calc.maxLuna)} />
          <Kpi t="Valoare medie lucrare" v={lei(pret)} />
          <Kpi t="Facturat pe lună" v={lei(calc.lucrariLuna * pret)} />
        </div>
        <Num l="Lucrări date la subcontractori (din încasări)" unit="%" v={m.subcontractPct} on={v => setM({ ...m, subcontractPct: Math.min(80, v) })} />
        <p style={{ ...nota, margin: '6px 0 0' }}>{tx("De exemplu electrică sau instalații făcute de alte firme. Procentul intră automat la Cheltuieli.")}</p>
      </div>

      <LuniCard n={5} c={canale} setCanale={setCanale} eticheta="pentru lucrări" presete={[
        { t: 'La fel tot anul', s: Array(12).fill(1) },
        { t: 'Iarna slabă (lucrări exterioare)', s: [0.8, 0.8, 1, 1, 1.15, 1.15, 1.15, 1.15, 1.15, 1, 1, 0.8] },
      ]} />
      <Misiuni n={6} lista={MIS_CONSTRUCTII} bife={m.misiuni} set={b => setM({ ...m, misiuni: b })} />
    </div>
  );
}

// ======================= GHIDURI (Pas 0) =======================
const pastratDin = (inv: GhidProps<unknown>['investitie']) => inv.filter(l => String(l.id).startsWith('nou_') || l.id === 'depozit_chirie').reduce((a, l) => a + l.valoare, 0);

export function GhidSpalatorie(p: GhidProps<ModelSpalatorie> & { program: Program }) {
  const { m, setM } = p;
  const [aplicat, setAplicat] = React.useState(false);
  const set = (x: Partial<ModelSpalatorie>) => { setAplicat(false); setM({ ...m, ...x }); };
  const gen = devizSpalatorie(m);
  const echipa = spalatoriePersonal(m, p.program);
  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>{tx("Spălătoria ta")}</h2><p style={{ ...nota, margin: 0 }}>{tx("Câteva întrebări despre teren și boxe; platforma face devizul, echipa și costurile. Cam 3 minute.")}</p></div>
      <div style={card}><Pas n={1} t="Ce fel de spălătorie" />
        <Alege<TipSpalatorie> val={m.tip} on={v => set({ tip: v })} opt={[
          { v: 'self', t: 'Self-service', d: 'Clientul spală singur, plătește pe minute. Puțin personal.' },
          { v: 'personal', t: 'Cu personal', d: 'Spălători, interior, detailing.' },
          { v: 'mixt', t: 'Mixt', d: 'Boxe self-service și boxe cu personal.' },
        ]} />
      </div>
      <div style={card}><Pas n={2} t="Terenul și construcția" />
        <Alege<TipCladire> val={m.cladire} on={v => set({ cladire: v })} opt={[{ v: 'nou', t: 'Construiesc de la zero' }, { v: 'renovare', t: 'Transform un spațiu existent' }, { v: 'amenajat', t: 'Preiau o spălătorie funcțională', d: 'Fără platformă și construcții noi.' }]} />
        <div style={{ marginTop: 10 }}><AmNuAm val={m.teren === 'propriu'} on={v => { set({ teren: v ? 'propriu' : 'inchiriat' }); p.setChirieZero(v); }} da="Terenul e al meu" nu="Îl închiriez" /></div>
        <p style={{ ...nota, margin: 0 }}>Suprafața terenului: {Math.round(p.suprafata)} mp (din datele de început).</p>
      </div>
      <div style={card}><Pas n={3} t="Boxele" />
        <div style={grid(150)}>
          {m.tip !== 'personal' && <Num l="Boxe self-service" v={m.boxeSelf} on={v => set({ boxeSelf: v })} />}
          {m.tip !== 'self' && <Num l="Boxe cu personal" v={m.boxePersonal} on={v => set({ boxePersonal: v })} />}
          <Num l="Aspiratoare pentru clienți" v={m.aspiratoare} on={v => set({ aspiratoare: v })} />
        </div>
      </div>
      <div style={card}><Pas n={4} t="Apa" />
        <AmNuAm val={m.reciclareApa} on={v => set({ reciclareApa: v })} da="Reciclez apa" nu="Fără reciclare" />
        <p style={{ ...nota, margin: 0 }}>{tx("Reciclarea costă la început, dar scade factura la apă. Separatorul de hidrocarburi e inclus oricum.")}</p>
      </div>
      <div style={card}><Pas n={5} t="Nivelul construcției" />
        <Alege<Nivel3> val={m.nivel} on={v => set({ nivel: v })} opt={[{ v: 0, t: 'Simplu' }, { v: 1, t: 'Mediu' }, { v: 2, t: 'Premium' }]} />
      </div>
      <RezultatDeviz linii={gen} grupuri={GRUPURI_SPALATORIE} pastrat={pastratDin(p.investitie)} aplicat={aplicat} echipa={echipa} mergiLa={p.mergiLa}
        onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie)); p.setPersonal(echipa); p.onCompletat(); setAplicat(true); }} />
      <Misiuni n={10} lista={[
        { id: 'oferte_e', t: 'Cere oferte de la 2 producători de echipamente', d: 'Pe numărul tău de boxe, cu montaj și service inclus.' },
        { id: 'urbanism', t: 'Cere certificatul de urbanism', d: 'Îți spune dacă pe teren se poate face spălătorie și ce avize trebuie.' },
        { id: 'curent', t: 'Verifică puterea electrică disponibilă', d: 'Pompele de înaltă presiune cer multă putere; întreabă furnizorul.' },
      ]} bife={m.misiuni} set={b => set({ misiuni: b })} />
    </div>
  );
}

export function GhidConstructii(p: GhidProps<ModelConstructii>) {
  const { m, setM } = p;
  const [aplicat, setAplicat] = React.useState(false);
  const set = (x: Partial<ModelConstructii>) => { setAplicat(false); setM({ ...m, ...x }); };
  const gen = devizConstructii(m);
  const echipa = constructiiPersonal(m);
  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>{tx("Firma ta de construcții")}</h2><p style={{ ...nota, margin: 0 }}>{tx("Câteva întrebări despre echipe și dotări; platforma face lista de scule, mașini și echipa. Cam 3 minute.")}</p></div>
      <div style={card}><Pas n={1} t="Echipele" />
        <div style={grid(150)}>
          <Num l="Câte echipe" v={m.echipe} on={v => set({ echipe: Math.max(1, v) })} />
          <Num l="Oameni într-o echipă (cu șeful)" v={m.oameniEchipa} on={v => set({ oameniEchipa: Math.max(1, v) })} />
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>În total: {m.echipe * m.oameniEchipa} oameni pe șantier.</p>
      </div>
      <div style={card}><Pas n={2} t="Mașinile" />
        <Num l="Autoutilitare" v={m.autoutilitare} on={v => set({ autoutilitare: v })} />
        <p style={{ ...nota, margin: '6px 0 0' }}>{tx("Orientativ, una pe echipă. Dacă le iei în leasing, la investiție rămâne doar avansul: schimbă suma în Planul financiar.")}</p>
      </div>
      <div style={card}><Pas n={3} t="Spațiul" />
        <AmNuAm val={m.depozit} on={v => set({ depozit: v })} da="Am depozit pentru scule și materiale" nu="Fără depozit" />
        <AmNuAm val={m.birou} on={v => set({ birou: v })} da="Am birou" nu="Lucrez fără birou" />
        <p style={{ ...nota, margin: 0 }}>{tx("Chiria depozitului sau a biroului o pui la Cheltuieli. Dacă nu ai niciunul, pune 0 acolo.")}</p>
      </div>
      <RezultatDeviz linii={gen} grupuri={GRUPURI_CONSTRUCTII} pastrat={pastratDin(p.investitie)} aplicat={aplicat} echipa={echipa} mergiLa={p.mergiLa}
        onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie)); p.setPersonal(echipa); p.onCompletat(); if (!m.depozit && !m.birou) p.setChirieZero(true); setAplicat(true); }} />
      <Misiuni n={10} lista={[
        { id: 'scule', t: 'Cere oferte pentru setul de scule', d: 'De la 2 magazine profesionale; întreabă de pachete pentru firme.' },
        { id: 'leasing', t: 'Cere o ofertă de leasing pentru autoutilitare', d: 'Avansul, rata lunară și asigurările.' },
        { id: 'asigurare', t: 'Cere o ofertă de asigurare de răspundere civilă', d: 'Mulți clienți o cer înainte de a semna contractul.' },
      ]} bife={m.misiuni} set={b => set({ misiuni: b })} />
    </div>
  );
}
