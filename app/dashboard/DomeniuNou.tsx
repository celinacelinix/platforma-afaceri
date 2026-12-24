/** @jsxImportSource @/lib/jsx */
'use client';

import { tx, continutActiv } from '@/lib/continut';
import React from 'react';
import { fmt } from './shared';
import { Pas, AmNuAm, Num, ZiSaptLuna, NIVELE, nivelDin } from './Venituri';
import { Canale, LUNI, coeficientiBruti } from '@/lib/canale';
import {
  ModelPensiune, ModelSalon, TipCamera, TipPost, NUME_POST, Serviciu, TipCladire, Nivel3,
  totalCamere, pensiuneClienti, comisionPlatformePct, totalPosturi, salonCalc,
  devizPensiune, devizSalon, pensiunePersonal, salonPersonal, GRUPURI_PENSIUNE, GRUPURI_SALON,
} from '@/lib/modeleDomenii';
import type { LinieInvestitie, PostPersonal, Program } from '@/lib/financiar';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 16 };
const nota: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 };
const inp: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };
const grid = (min = 150): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 10 });
const box: React.CSSProperties = { background: '#f8fafc', borderRadius: 12, padding: '10px 12px' };

// Pragul exact (motorul îl rotunjește în sus la număr întreg): costuri fixe / contribuția unei unități
export function pragExact(rez: Record<string, unknown>, estimat: number): number | null {
  const fixe = Number(rez.cheltuieliFixe) || 0;
  const contrib = (Number(rez.profitOperational) || 0) + fixe;
  if (estimat <= 0 || contrib <= 0) return rez.pragRupere as number | null;
  return Math.round((fixe * estimat / contrib) * 10) / 10;
}

export function Minim({ titlu, unitate, prag, estimat, pretMediu, zileSapt, zileLuna, extra }: { titlu: string; unitate: string; prag: number | null; estimat: number; pretMediu: number; zileSapt: number; zileLuna: number; extra?: React.ReactNode }) {
  const peste = prag != null ? estimat - prag : 0;
  return (
    <div style={{ ...card, borderColor: '#99f6e4', background: '#f0fdfa' }}>
      <Pas n={1} t={titlu} />
      <p style={nota}>{tx("Calculat din cheltuielile puse în pașii 1–3 și din prețurile tale. Sub acest nivel, luna se închide pe minus.")}</p>
      {prag != null ? <>
        <div style={grid(140)}>
          {[[`${unitate} pe zi`, prag.toFixed(1).replace('.', ',')], ['Încasări pe zi', lei(prag * pretMediu)], ['Pe săptămână', lei(prag * pretMediu * zileSapt)], ['Pe lună', lei(prag * pretMediu * zileLuna)]].map(([a, b]) => (
            <div key={a} style={{ background: '#fff', borderRadius: 12, padding: '10px 12px', border: '1px solid #e5e7eb' }}>
              <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{a}</div><div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{b}</div>
            </div>
          ))}
        </div>
        {extra}
        <div style={{ fontSize: '0.875rem', marginTop: 10 }}>
          Tu ai estimat <strong>{estimat.toFixed(1).replace('.', ',')} {unitate.toLowerCase()} pe zi</strong>:{' '}
          {peste >= 0 ? <span style={{ color: '#15803d', fontWeight: 600 }}>cu {peste.toFixed(1).replace('.', ',')} peste minim.</span>
            : <span style={{ color: '#b91c1c', fontWeight: 600 }}>cu {(-peste).toFixed(1).replace('.', ',')} sub minim. Așa pierzi bani în fiecare lună.</span>}
        </div>
      </> : <p style={nota}>{tx("Cu prețurile actuale, costurile pe unitate depășesc prețul. Verifică tarifele și costurile.")}</p>}
    </div>
  );
}

export function LuniCard({ c, setCanale, n, eticheta, presete }: { c: Canale; setCanale: (c: Canale) => void; n: number; eticheta: string; presete: { t: string; s: number[] }[] }) {
  const set = (s: number[]) => setCanale({ ...c, sezon: s });
  return (
    <div style={card}>
      <Pas n={n} t="Lunile mai slabe și mai bune" />
      <p style={nota}>Apasă pe o lună: <strong>slabă</strong> (−20%), normală, <strong>bună</strong> (+15%) {eticheta}. Sau alege un model.</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
        {presete.map(x => <button key={x.t} type="button" onClick={() => set([...x.s])} style={{ padding: '6px 12px', borderRadius: 999, border: '1px solid #d1d5db', background: '#fff', fontSize: '0.8125rem', cursor: 'pointer', fontFamily: 'inherit' }}>{x.t}</button>)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }}>
        {LUNI.map((l, i) => {
          const nv = nivelDin(c.sezon[i]);
          return <button key={l} type="button" aria-label={`${l}: ${nv.t}`} onClick={() => { const s = [...c.sezon]; s[i] = NIVELE[(NIVELE.indexOf(nv) + 1) % 3].v; set(s); }}
            style={{ padding: '8px 2px', borderRadius: 10, border: '1px solid #e5e7eb', background: nv.bg, color: nv.c, cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>
            <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{l}</div><div style={{ fontSize: '0.6875rem' }}>{nv.t}</div>
          </button>;
        })}
      </div>
    </div>
  );
}

export function Misiuni({ n, lista: listaCod, bife, set }: { n: number; lista: { id: string; t: string; d: string }[]; bife: Record<string, boolean>; set: (b: Record<string, boolean>) => void }) {
  // misiunile ascunse sau adăugate din panou (cele din ghid au n = 10)
  const lista = [...listaCod.filter(m => tx(m.t) !== ''), ...(n !== 10 ? continutActiv().misiuni ?? [] : [])];
  return (
    <div style={card}>
      <Pas n={n} t="Misiuni: verifică cifrele pe teren" />
      <div style={{ display: 'grid', gap: 8 }}>
        {lista.map(m => (
          <label key={m.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px', background: bife[m.id] ? '#f0fdf4' : '#fff', cursor: 'pointer' }}>
            <input type="checkbox" checked={!!bife[m.id]} onChange={e => set({ ...bife, [m.id]: e.target.checked })} style={{ width: 20, height: 20, marginTop: 2, accentColor: '#0f766e' }} />
            <span><strong style={{ fontSize: '0.9375rem' }}>{tx(m.t)}</strong><br /><span style={{ fontSize: '0.8125rem', color: '#4b5563' }}>{tx(m.d)}</span></span>
          </label>
        ))}
      </div>
      <p style={{ ...nota, margin: '10px 0 0' }}>Făcute: <strong>{lista.filter(m => bife[m.id]).length} din {lista.length}</strong>.</p>
    </div>
  );
}

const MIS_PENSIUNE = [
  { id: 'tarife', t: 'Verifică tarifele a 5 pensiuni din zonă', d: 'Pe platformele de rezervări, pentru un weekend și o zi din săptămână, vara și iarna.' },
  { id: 'ocupare', t: 'Întreabă 2 proprietari de pensiuni cum stau cu ocuparea', d: 'Care sunt lunile pline și cele goale, cât stau oaspeții în medie.' },
  { id: 'comision', t: 'Verifică comisionul platformelor de rezervări', d: 'Comisionul diferă după platformă și după vizibilitatea aleasă.' },
  { id: 'taxa', t: 'Află la primărie taxa de cazare și regulile locale', d: 'Unele localități au taxă pe noapte de cazare, încasată de la oaspeți.' },
  { id: 'clasificare', t: 'Citește cerințele pentru clasificarea dorită', d: 'Numărul de stele sau flori depinde de dotări (băi, suprafața camerelor, mic dejun).' },
];
const MIS_SALON = [
  { id: 'preturi', t: 'Notează prețurile la 5 saloane din zonă', d: 'Pentru serviciile tale principale; uită-te și la ce aplicații de programări folosesc.' },
  { id: 'programari', t: 'Vezi cât de pline sunt saloanele vecine', d: 'Încearcă să faci o programare pentru mâine și pentru sâmbătă.' },
  { id: 'comision', t: 'Întreabă cât comision cer stiliștii în orașul tău', d: 'Mulți lucrează la procent; unii preferă salariu fix plus bonus.' },
  { id: 'furnizori', t: 'Cere oferte de la 2 distribuitori de produse', d: 'Întreabă de prețuri pentru saloane și de livrare.' },
  { id: 'dsp', t: 'Află ce aviz sanitar îți trebuie', d: 'Întreabă la DSP-ul județului ce documente cer pentru salon.' },
];

// ======================= PENSIUNE: VENITURI =======================
export function VenituriPensiune({ rez, m, setM, canale, setCanale, program, zileLuna }: {
  rez: Record<string, unknown>; m: ModelPensiune; setM: (m: ModelPensiune) => void; canale: Canale; setCanale: (c: Canale) => void; program: Program; zileLuna: number;
}) {
  const cam = totalCamere(m);
  const pret = Number((rez.meniu as { pretMediu?: number })?.pretMediu) || 0;
  const noptiZi = pensiuneClienti(m);
  const prag = pragExact(rez, noptiZi);
  const setCam = (id: string, x: Partial<TipCamera>) => setM({ ...m, camere: m.camere.map(c => c.id === id ? { ...c, ...x } : c) });
  const bruti = coeficientiBruti(canale, 1); const medie = bruti.reduce((a, x) => a + x, 0) / 12 || 1;
  const fixe = Number(rez.cheltuieliFixe) || 0; const contrib = (Number(rez.profitOperational) || 0) + fixe;
  const luni = LUNI.map((l, i) => { const f = bruti[i] / medie; return { l, ocup: Math.min(100, m.ocupare * bruti[i]), prof: contrib * f - fixe }; });
  return (
    <div>
      <Minim titlu="Câte camere trebuie să ocupi ca să nu pierzi bani" unitate="Camere ocupate" prag={prag} estimat={noptiZi} pretMediu={pret} zileSapt={7} zileLuna={zileLuna}
        extra={prag != null && cam > 0 ? <div style={{ ...box, marginTop: 10, fontSize: '0.875rem' }}>Adică un grad de ocupare de cel puțin <strong>{Math.round((prag / cam) * 100)}%</strong> din cele {cam} camere, pe tot anul.</div> : null} />

      <div style={card}>
        <Pas n={2} t="Camerele tale și tariful pe noapte" />
        <p style={nota}>{tx("Tariful e prețul unei nopți pentru toată camera, cu TVA, cum îl vede oaspetele.")}</p>
        {m.camere.map(c => (
          <div key={c.id} style={{ ...grid(120), alignItems: 'end', borderTop: '1px solid #f1f5f9', padding: '8px 0' }}>
            <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Tip</span><input value={c.nume} onChange={e => setCam(c.id, { nume: e.target.value })} style={inp} /></label>
            <Num l="Număr camere" v={c.nr} on={v => setCam(c.id, { nr: v })} />
            <Num l="Persoane" v={c.persoane} on={v => setCam(c.id, { persoane: Math.max(1, v) })} />
            <Num l="Tarif / noapte" unit="lei" v={c.tarif} on={v => setCam(c.id, { tarif: v })} />
            <button type="button" onClick={() => setM({ ...m, camere: m.camere.filter(x => x.id !== c.id) })} style={{ border: 0, background: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '0.8125rem' }}>Șterge</button>
          </div>
        ))}
        <button type="button" onClick={() => setM({ ...m, camere: [...m.camere, { id: 'c' + Date.now(), nume: 'Tip nou de cameră', nr: 1, persoane: 2, tarif: 250 }] })}
          style={{ marginTop: 8, border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '6px 12px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>+ Adaugă un tip de cameră</button>
        <div style={{ ...box, marginTop: 10, fontSize: '0.875rem' }}>Total: <strong>{cam} camere</strong>, {m.camere.reduce((a, c) => a + c.nr * c.persoane, 0)} locuri de cazare. Tarif mediu pe noapte ocupată: <strong>{lei(pret)}</strong>.</div>
      </div>

      <div style={card}>
        <Pas n={3} t="Cât de plină e pensiunea" />
        <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: 6 }}>Grad de ocupare mediu pe an: <strong>{m.ocupare}%</strong></label>
        <input type="range" min={10} max={95} step={1} value={m.ocupare} onChange={e => setM({ ...m, ocupare: Number(e.target.value) })} style={{ width: '100%', accentColor: '#0f766e' }} aria-label="Grad de ocupare" />
        <div style={{ ...grid(150), marginTop: 10 }}>
          <Num l="Nopți pe rezervare (medie)" v={m.sejur} step={0.5} on={v => setM({ ...m, sejur: Math.max(1, v) })} />
          <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Camere ocupate pe noapte</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{noptiZi.toFixed(1).replace('.', ',')}</div></div>
          <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Sosiri pe lună (check-in)</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{Math.round((noptiZi * zileLuna) / Math.max(1, m.sejur))}</div></div>
        </div>
        <ZiSaptLuna zileSapt={7} zileLuna={zileLuna} rows={[{ t: 'Încasări din cazare (cu TVA)', zi: noptiZi * pret, bold: true }, ...(prag != null ? [{ t: 'Minimul ca să nu pierzi', zi: prag * pret, cul: '#6b7280' }] : [])]} />
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Un reper des citat pentru pensiuni e un grad de ocupare de 40–60% pe an, dar diferă mult după zonă. Verifică prin misiuni.")}</p>
      </div>

      <div style={card}>
        <Pas n={4} t="Mic dejun" />
        <AmNuAm val={m.micDejun.activ} on={v => setM({ ...m, micDejun: { ...m.micDejun, activ: v } })} da="Ofer mic dejun" nu="Fără mic dejun" />
        {m.micDejun.activ && <>
          <AmNuAm val={m.micDejun.inclus} on={v => setM({ ...m, micDejun: { ...m.micDejun, inclus: v } })} da="Inclus în tarif" nu="Se plătește separat" />
          <div style={grid(150)}>
            {!m.micDejun.inclus && <Num l="Preț pe persoană" unit="lei" v={m.micDejun.pret} on={v => setM({ ...m, micDejun: { ...m.micDejun, pret: v } })} />}
            <Num l="Cost ingrediente pe persoană" unit="lei" v={m.micDejun.cost} on={v => setM({ ...m, micDejun: { ...m.micDejun, cost: v } })} />
          </div>
          <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Bucătăria pentru mic dejun intră în investiție, iar bucătarul în personal.")}</p>
        </>}
      </div>

      <div style={card}>
        <Pas n={5} t="Costuri pe fiecare noapte ocupată" />
        <div style={grid(150)}>
          <Num l="Curățenie și lenjerii" unit="lei" v={m.costNoapte.curatenie} on={v => setM({ ...m, costNoapte: { ...m.costNoapte, curatenie: v } })} />
          <Num l="Cosmetice și consumabile" unit="lei" v={m.costNoapte.consumabile} on={v => setM({ ...m, costNoapte: { ...m.costNoapte, consumabile: v } })} />
          <Num l="Curent, apă, încălzire în plus" unit="lei" v={m.costNoapte.utilitati} on={v => setM({ ...m, costNoapte: { ...m.costNoapte, utilitati: v } })} />
        </div>
      </div>

      <div style={card}>
        <Pas n={6} t="Rezervări prin platforme" />
        <div style={grid(170)}>
          <Num l="Rezervări venite prin platforme" unit="%" v={m.platforme.pondere} on={v => setM({ ...m, platforme: { ...m.platforme, pondere: Math.min(100, v) } })} />
          <Num l="Comisionul platformei" unit="%" v={m.platforme.comision} on={v => setM({ ...m, platforme: { ...m.platforme, comision: v } })} />
        </div>
        <div style={{ ...box, marginTop: 10, fontSize: '0.875rem' }}>Comisionul mediu pe toate încasările: <strong>{String(comisionPlatformePct(m)).replace('.', ',')}%</strong>. Intră automat în Cheltuieli. Rezervările directe (site, telefon) nu au comision.</div>
      </div>

      <LuniCard n={7} c={canale} setCanale={setCanale} eticheta="pentru ocupare" presete={[
        { t: 'La fel tot anul', s: Array(12).fill(1) },
        { t: 'Munte (iarna și vara)', s: [1.15, 1.15, 0.8, 0.8, 1, 1, 1.15, 1.15, 1, 0.8, 0.8, 1.15] },
        { t: 'Mare (doar vara)', s: [0.8, 0.8, 0.8, 0.8, 1, 1.15, 1.15, 1.15, 1, 0.8, 0.8, 0.8] },
        { t: 'Oraș (mai slab iarna)', s: [0.8, 0.8, 1, 1, 1.15, 1, 1, 1, 1.15, 1, 1, 0.8] },
      ]} />
      <div style={{ ...card, marginTop: -8 }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="nu-carduri" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', minWidth: 300 }}>
            <thead><tr style={{ color: '#6b7280', textAlign: 'right' }}><th style={{ textAlign: 'left', padding: 6 }}>Luna</th><th style={{ padding: 6 }}>Ocupare</th><th style={{ padding: 6 }}>Rezultat*</th></tr></thead>
            <tbody>{luni.map(x => (
              <tr key={x.l} style={{ borderTop: '1px solid #f1f5f9', textAlign: 'right' }}>
                <td style={{ textAlign: 'left', padding: 6, fontWeight: 600 }}>{x.l}</td>
                <td style={{ padding: 6, color: x.ocup >= 99 ? '#b91c1c' : undefined }}>{Math.round(x.ocup)}%{x.ocup >= 99 ? ' (plin)' : ''}</td>
                <td style={{ padding: 6, fontWeight: 700, color: x.prof >= 0 ? '#15803d' : '#dc2626' }}>{x.prof >= 0 ? '+' : ''}{fmt(Math.round(x.prof))}</td>
              </tr>))}</tbody>
          </table>
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("* Profit sau pierdere înainte de impozit. Peste 100% ocupare nu se poate: dacă o lună apare „plin”, scade gradul mediu sau lunile bune.")}</p>
      </div>
      <Misiuni n={8} lista={MIS_PENSIUNE} bife={m.misiuni} set={b => setM({ ...m, misiuni: b })} />
      <p style={{ fontSize: '0.75rem', color: '#6b7280' }}>Program: deschis {program.zile} zile pe săptămână.</p>
    </div>
  );
}

// ======================= SALON: VENITURI =======================
export function VenituriSalon({ rez, m, setM, canale, setCanale, program, setProgram, zileLuna }: {
  rez: Record<string, unknown>; m: ModelSalon; setM: (m: ModelSalon) => void; canale: Canale; setCanale: (c: Canale) => void; program: Program; setProgram: (p: Program) => void; zileLuna: number;
}) {
  const pret = Number((rez.meniu as { pretMediu?: number })?.pretMediu) || 0;
  const calc = salonCalc(m, program.ore);
  const prag = pragExact(rez, calc.programari);
  const tipuri = Object.keys(NUME_POST) as TipPost[];
  const setS = (id: string, x: Partial<Serviciu>) => setM({ ...m, servicii: m.servicii.map(s => s.id === id ? { ...s, ...x } : s) });
  return (
    <div>
      <Minim titlu="Câte programări îți trebuie ca să nu pierzi bani" unitate="Programări" prag={prag} estimat={calc.programari} pretMediu={pret} zileSapt={program.zile} zileLuna={zileLuna} />

      <div style={card}>
        <Pas n={2} t="Posturile tale și programul" />
        <div style={grid(140)}>
          {tipuri.map(t => <Num key={t} l={NUME_POST[t]} v={m.posturi[t]} on={v => setM({ ...m, posturi: { ...m.posturi, [t]: v } })} />)}
        </div>
        <div style={{ ...grid(150), marginTop: 10 }}>
          <Num l="Zile deschise pe săptămână" v={program.zile} on={v => setProgram({ ...program, zile: Math.min(7, Math.max(1, v)) })} />
          <Num l="Ore pe zi" v={program.ore} on={v => setProgram({ ...program, ore: Math.min(16, Math.max(2, v)) })} />
        </div>
      </div>

      <div style={card}>
        <Pas n={3} t="Serviciile și prețurile" />
        <p style={nota}>{tx("„Cât din programări” arată ce parte din programările acelui post sunt pentru serviciul respectiv. Costul e cel al produselor folosite (vopsea, ojă, creme).")}</p>
        {tipuri.filter(t => m.posturi[t] > 0).map(t => (
          <div key={t} style={{ marginBottom: 10 }}>
            <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#0f766e', margin: '6px 0' }}>{NUME_POST[t]}</div>
            {m.servicii.filter(s => s.post === t).map(s => (
              <div key={s.id} style={{ ...grid(110), alignItems: 'end', borderTop: '1px solid #f1f5f9', padding: '6px 0' }}>
                <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Serviciu</span><input value={s.nume} onChange={e => setS(s.id, { nume: e.target.value })} style={inp} /></label>
                <Num l="Preț" unit="lei" v={s.pret} on={v => setS(s.id, { pret: v })} />
                <Num l="Durată" unit="min" v={s.durata} on={v => setS(s.id, { durata: Math.max(5, v) })} />
                <Num l="Cost produse" unit="lei" v={s.cost} on={v => setS(s.id, { cost: v })} />
                <Num l="Cât din programări" unit="%" v={s.pondere} on={v => setS(s.id, { pondere: v })} />
              </div>
            ))}
            <button type="button" onClick={() => setM({ ...m, servicii: [...m.servicii, { id: 'sv' + Date.now(), post: t, nume: 'Serviciu nou', pret: 100, durata: 45, cost: 10, pondere: 10 }] })}
              style={{ border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' }}>+ Serviciu la {NUME_POST[t].toLowerCase()}</button>
          </div>
        ))}
      </div>

      <div style={card}>
        <Pas n={4} t="Cât de pline sunt programările" />
        <label style={{ display: 'block', fontSize: '0.875rem', marginBottom: 6 }}>Timp ocupat cu clienți: <strong>{m.ocupare}%</strong> din programul posturilor</label>
        <input type="range" min={10} max={95} step={1} value={m.ocupare} onChange={e => setM({ ...m, ocupare: Number(e.target.value) })} style={{ width: '100%', accentColor: '#0f766e' }} aria-label="Grad de ocupare" />
        <div style={{ ...grid(150), margin: '10px 0' }}>
          <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Programări pe zi</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{calc.programari.toFixed(1).replace('.', ',')}</div></div>
          <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Cel mult încap pe zi</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{calc.maxProgramari}</div></div>
          <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Bon mediu</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{lei(pret)}</div></div>
        </div>
        <ZiSaptLuna zileSapt={program.zile} zileLuna={zileLuna} rows={[{ t: 'Încasări din servicii (cu TVA)', zi: calc.programari * pret, bold: true }, ...(prag != null ? [{ t: 'Minimul ca să nu pierzi', zi: prag * pret, cul: '#6b7280' }] : [])]} />
      </div>

      <div style={card}>
        <Pas n={5} t="Cum plătești echipa" />
        <AmNuAm val={m.plata === 'comision'} on={v => setM({ ...m, plata: v ? 'comision' : 'salariu' })} da="Comision din servicii" nu="Salariu fix" />
        {m.plata === 'comision'
          ? <Num l="Comisionul specialiștilor (din încasări)" unit="%" v={m.comision} on={v => setM({ ...m, comision: Math.min(80, v) })} />
          : <Num l="Salariu brut pe specialist" unit="lei" v={m.salariuStilist} on={v => setM({ ...m, salariuStilist: v })} />}
        <p style={{ ...nota, margin: '8px 0 0' }}>{m.plata === 'comision' ? 'Comisionul intră automat în Cheltuieli; în Personal rămân contractele de bază. Verifică cu un contabil forma de plată corectă.' : 'Salariile apar în Personal.'} Apasă „Propune echipa” din pasul 2, Personal, după ce schimbi.</p>
      </div>

      <LuniCard n={6} c={canale} setCanale={setCanale} eticheta="pentru programări" presete={[
        { t: 'La fel tot anul', s: Array(12).fill(1) },
        { t: 'Sărbători și nunți (vara, decembrie)', s: [0.8, 0.8, 1, 1, 1.15, 1.15, 1, 0.8, 1.15, 1, 1, 1.15] },
      ]} />
      <Misiuni n={7} lista={MIS_SALON} bife={m.misiuni} set={b => setM({ ...m, misiuni: b })} />
    </div>
  );
}

// ======================= GHIDURI (Pas 0) =======================
export function Alege<T extends string | number>({ val, on, opt }: { val: T; on: (v: T) => void; opt: { v: T; t: string; d?: string }[] }) {
  return (
    <div style={grid(170)}>
      {opt.map(o => <button key={String(o.v)} type="button" onClick={() => on(o.v)} aria-pressed={o.v === val}
        style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: `1.5px solid ${o.v === val ? '#0f766e' : '#e5e7eb'}`, background: o.v === val ? '#f0fdfa' : '#fff', cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>
        <div style={{ fontWeight: 600, color: o.v === val ? '#0f766e' : '#111827' }}>{tx(o.t)}</div>{o.d && <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: 2 }}>{tx(o.d)}</div>}
      </button>)}
    </div>
  );
}

export function RezultatDeviz({ linii, grupuri, pastrat, onAplica, aplicat, echipa, mergiLa }: { linii: LinieInvestitie[]; grupuri: { id: string; nume: string }[]; pastrat: number; onAplica: () => void; aplicat: boolean; echipa: PostPersonal[]; mergiLa: () => void }) {
  const tot = linii.reduce((a, l) => a + l.valoare, 0);
  return (
    <div style={{ ...card, borderColor: '#0f766e' }}>
      <Pas n={9} t="Investiția estimată" />
      {grupuri.map(g => { const ls = linii.filter(l => l.grup === g.id); if (!ls.length) return null; return (
        <details key={g.id} style={{ borderTop: '1px solid #f1f5f9', padding: '8px 0' }}>
          <summary style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 8 }}><span>{g.nume} <span style={{ color: '#9ca3af', fontSize: '0.75rem' }}>({ls.length})</span></span><strong>{lei(ls.reduce((a, l) => a + l.valoare, 0))}</strong></summary>
          {ls.map(l => <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '3px 0 3px 12px', fontSize: '0.8125rem' }}><span>{l.nume}</span><span style={{ whiteSpace: 'nowrap' }}>{l.cant} {l.unitate} × {fmt(l.pu ?? 0)} = <strong>{fmt(l.valoare)}</strong></span></div>)}
        </details>); })}
      {pastrat > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #e5e7eb', padding: '8px 0' }}><span>Ce ai adăugat tu și garanția de chirie (rămân)</span><strong>{lei(pastrat)}</strong></div>}
      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #0f766e', padding: '10px 0', fontWeight: 700, fontSize: '1.0625rem' }}><span>Total investiție</span><span>{lei(tot + pastrat)}</span></div>
      <div style={{ fontSize: '0.8125rem', marginBottom: 10 }}>Echipa recomandată: {echipa.map(x => `${x.nr} ${x.nume.toLowerCase()}`).join(', ')}.</div>
      <button type="button" onClick={onAplica} style={{ width: '100%', padding: '14px 16px', border: 0, borderRadius: 12, background: '#0f766e', color: '#fff', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', fontFamily: 'inherit' }}>
        {aplicat ? '✓ Am pus totul în Planul financiar' : 'Pune totul în Planul financiar'}
      </button>
      {aplicat && <button type="button" onClick={mergiLa} style={{ marginTop: 8, width: '100%', padding: '12px 16px', border: '1px solid #0f766e', borderRadius: 12, background: '#fff', color: '#0f766e', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Vezi lista în Investiție →</button>}
      <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Toate prețurile sunt estimări orientative; cere oferte. Butonul înlocuiește lista generată din Investiție și echipa; rândurile adăugate de tine și ofertele reale rămân.")}</p>
    </div>
  );
}

export function aplicaDeviz(gen: LinieInvestitie[], investitie: LinieInvestitie[]) {
  const oferte = investitie.filter(l => String(l.id).startsWith('oferta_'));
  const cuOferta = new Set(oferte.map(l => l.grup));
  const pastrat = investitie.filter(l => String(l.id).startsWith('nou_') || l.id === 'depozit_chirie');
  return [...gen.filter(l => !cuOferta.has(l.grup)), ...oferte, ...pastrat];
}

export type GhidProps<M> = { m: M; setM: (m: M) => void; suprafata: number; investitie: LinieInvestitie[]; setInvestitie: (i: LinieInvestitie[]) => void; setPersonal: (p: PostPersonal[]) => void; onCompletat: () => void; mergiLa: () => void; setChirieZero: (zero: boolean) => void };

export function GhidPensiune(p: GhidProps<ModelPensiune>) {
  const { m, setM } = p;
  const [aplicat, setAplicat] = React.useState(false);
  const set = (x: Partial<ModelPensiune>) => { setAplicat(false); setM({ ...m, ...x }); };
  const gen = devizPensiune(m, p.suprafata);
  const pastrat = p.investitie.filter(l => String(l.id).startsWith('nou_') || l.id === 'depozit_chirie').reduce((a, l) => a + l.valoare, 0);
  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>{tx("Pensiunea ta")}</h2><p style={{ ...nota, margin: 0 }}>{tx("Câteva întrebări despre clădire și camere; platforma face devizul, echipa și costurile. Cam 5 minute.")}</p></div>
      <div style={card}><Pas n={1} t="Clădirea" />
        <Alege<TipCladire> val={m.cladire} on={v => set({ cladire: v })} opt={[{ v: 'nou', t: 'Construiesc de la zero' }, { v: 'renovare', t: 'Renovez o casă sau o clădire' }, { v: 'amenajat', t: 'Preiau o pensiune funcțională' }]} />
        <div style={{ marginTop: 10 }}><AmNuAm val={m.proprie} on={v => { set({ proprie: v }); p.setChirieZero(v); }} da="Clădirea e a mea" nu="O închiriez" /></div>
        <p style={{ ...nota, margin: 0 }}>Suprafața construită: {Math.round(p.suprafata)} mp (din datele de început).</p>
      </div>
      <div style={card}><Pas n={2} t="Camerele" />
        {m.camere.map(c => <div key={c.id} style={{ ...grid(130), borderTop: '1px solid #f1f5f9', padding: '6px 0' }}>
          <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Tip</span><input value={c.nume} onChange={e => set({ camere: m.camere.map(x => x.id === c.id ? { ...x, nume: e.target.value } : x) })} style={inp} /></label>
          <Num l="Câte" v={c.nr} on={v => set({ camere: m.camere.map(x => x.id === c.id ? { ...x, nr: v } : x) })} />
          <Num l="Persoane" v={c.persoane} on={v => set({ camere: m.camere.map(x => x.id === c.id ? { ...x, persoane: Math.max(1, v) } : x) })} />
        </div>)}
        <p style={{ ...nota, margin: '6px 0 0' }}>{tx("Tarifele le pui în Planul financiar → Venituri.")}</p>
      </div>
      <div style={card}><Pas n={3} t="Nivelul de confort" />
        <Alege<Nivel3> val={m.nivel} on={v => set({ nivel: v })} opt={[{ v: 0, t: 'Simplu (2 stele/flori)' }, { v: 1, t: 'Confortabil (3)' }, { v: 2, t: 'Superior (4)' }]} />
      </div>
      <div style={card}><Pas n={4} t="Mic dejun și spații comune" />
        <AmNuAm val={m.micDejun.activ} on={v => set({ micDejun: { ...m.micDejun, activ: v } })} da="Ofer mic dejun" nu="Fără mic dejun" />
        {m.micDejun.activ && <Num l="Locuri în sala de mic dejun" v={m.locuriMicDejun} on={v => set({ locuriMicDejun: v })} />}
      </div>
      <div style={card}><Pas n={5} t="Exterior" />
        <AmNuAm val={m.curte} on={v => set({ curte: v })} da="Am curte de amenajat" nu="Fără curte" />
        <Num l="Locuri de parcare" v={m.parcare} on={v => set({ parcare: v })} />
      </div>
      <RezultatDeviz linii={gen} grupuri={GRUPURI_PENSIUNE} pastrat={pastrat} aplicat={aplicat} echipa={pensiunePersonal(m)} mergiLa={p.mergiLa}
        onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie)); p.setPersonal(pensiunePersonal(m)); p.onCompletat(); setAplicat(true); }} />
      <Misiuni n={10} lista={[
        { id: 'oferte_c', t: 'Cere 3 oferte de la constructori', d: 'Pe lista de lucrări de mai sus, cu materiale și manoperă separat.' },
        { id: 'mobilier', t: 'Cere oferte pentru mobilierul camerelor', d: 'De la 2 producători; întreabă de pachet pentru toate camerele.' },
        { id: 'isu', t: 'Întreabă ce cere ISU pentru numărul tău de camere', d: 'Cerințele de siguranță la incendiu cresc cu numărul de locuri de cazare.' },
      ]} bife={m.misiuni} set={b => set({ misiuni: b })} />
    </div>
  );
}

export function GhidSalon(p: GhidProps<ModelSalon>) {
  const { m, setM } = p;
  const [aplicat, setAplicat] = React.useState(false);
  const set = (x: Partial<ModelSalon>) => { setAplicat(false); setM({ ...m, ...x }); };
  const gen = devizSalon(m);
  const tipuri = Object.keys(NUME_POST) as TipPost[];
  const pastrat = p.investitie.filter(l => String(l.id).startsWith('nou_') || l.id === 'depozit_chirie').reduce((a, l) => a + l.valoare, 0);
  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>Salonul tău</h2><p style={{ ...nota, margin: 0 }}>{tx("Câteva întrebări despre spațiu și posturi; platforma face devizul și echipa. Cam 3 minute.")}</p></div>
      <div style={card}><Pas n={1} t="Spațiul" />
        <Alege<TipCladire> val={m.cladire} on={v => set({ cladire: v })} opt={[{ v: 'renovare', t: 'Amenajez un spațiu gol', d: 'Instalații, finisaje, toaletă.' }, { v: 'amenajat', t: 'Preiau un salon funcțional', d: 'Cumpăr doar echipamentele lipsă.' }]} />
        <p style={{ ...nota, margin: '8px 0 0' }}>Suprafața: {Math.round(p.suprafata)} mp. Un post are nevoie, orientativ, de 6–10 mp cu tot cu circulație ({totalPosturi(m)} posturi ≈ {totalPosturi(m) * 8} mp).</p>
      </div>
      <div style={card}><Pas n={2} t="Posturile" />
        <div style={grid(140)}>{tipuri.map(t => <Num key={t} l={NUME_POST[t]} v={m.posturi[t]} on={v => set({ posturi: { ...m.posturi, [t]: v } })} />)}</div>
        <div style={{ marginTop: 10 }}><AmNuAm val={m.receptie} on={v => set({ receptie: v })} da="Am recepție" nu="Fără recepție" /></div>
      </div>
      <div style={card}><Pas n={3} t="Nivelul finisajelor" />
        <Alege<Nivel3> val={m.nivel} on={v => set({ nivel: v })} opt={[{ v: 0, t: 'Economic' }, { v: 1, t: 'Mediu' }, { v: 2, t: 'Premium' }]} />
      </div>
      <RezultatDeviz linii={gen} grupuri={GRUPURI_SALON} pastrat={pastrat} aplicat={aplicat} echipa={salonPersonal(m)} mergiLa={p.mergiLa}
        onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie)); p.setPersonal(salonPersonal(m)); p.onCompletat(); setAplicat(true); }} />
      <Misiuni n={10} lista={[
        { id: 'oferte_e', t: 'Cere oferte pentru echipamente', d: 'De la 2 furnizori pentru saloane; întreabă de pachete pentru tot salonul.' },
        { id: 'amenajare', t: 'Cere o ofertă pentru amenajare', d: 'Instalații, finisaje și toaletă, cu manopera separat.' },
        { id: 'dsp_g', t: 'Întreabă la DSP ce cer pentru spațiu', d: 'Spălătoare, ventilație, sterilizare, suprafețe lavabile.' },
      ]} bife={m.misiuni} set={b => set({ misiuni: b })} />
    </div>
  );
}
