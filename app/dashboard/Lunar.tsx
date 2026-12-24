/** @jsxImportSource @/lib/jsx */
'use client';

import { tx, cheiVizibile } from '@/lib/continut';
import React from 'react';
import { fmt } from './shared';
import { Pas, AmNuAm, Num } from './Venituri';
import { LuniCard, Misiuni, Alege, RezultatDeviz, aplicaDeviz, type GhidProps } from './DomeniuNou';
import { normalizeazaCanale } from '@/lib/canale';
import type { PostPersonal } from '@/lib/financiar';
import {
  CtxLunar, RezLunar, GRUPURI_LUNAR,
  ModelDigital, VarDigital, VAR_DIGITAL, digitalNou, digitalSerie, digitalIndicatori, digitalRezultat, digitalPersonal, devizDigital, PlanPret,
  ModelB2b, VarB2b, VAR_B2B, b2bNou, b2bSerie, b2bRezultat, b2bPersonal, devizB2b, ContractLunar, ProiectB2b,
  ModelAtelier, VarAtelier, VAR_ATELIER, atelierNou, atelierCapacitate, atelierRezultat, atelierPersonal, devizAtelier, ProdusAtelier,
} from '@/lib/lunar';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const nr1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString('ro-RO');
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 16 };
const nota: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 };
const inp: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };
const grid = (min = 150): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 10, alignItems: 'end' });
const box: React.CSSProperties = { background: '#f8fafc', borderRadius: 12, padding: '10px 12px', alignSelf: 'stretch' };
const btnAdd: React.CSSProperties = { border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const btnDel: React.CSSProperties = { border: '1px solid #fecaca', background: '#fff', color: '#b91c1c', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const rand: React.CSSProperties = { borderTop: '1px solid #f1f5f9', padding: '8px 0' };
const VERDE = '#15803d', ROSU = '#b91c1c';
const Kpi = ({ t, v, c, s }: { t: string; v: string; c?: string; s?: string }) => <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{tx(t)}</div><div style={{ fontWeight: 700, fontSize: '1.125rem', color: c }}>{v}</div>{s && <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{s}</div>}</div>;
const Nume = ({ v, on, l }: { v: string; on: (s: string) => void; l: string }) => <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{tx(l)}</span><input value={v} onChange={e => on(e.target.value)} style={inp} /></label>;
const Sterge = ({ on, n }: { on: () => void; n: string }) => <button type="button" onClick={on} style={btnDel} aria-label={`Șterge ${n}`}>Șterge</button>;

type CuCtx = { ctx: CtxLunar };
type VProps<M> = { m: M; setM: (m: M) => void } & CuCtx;

// rezultatul lunii obișnuite (media anului 2), la fel pentru toate trei
function Rezultat({ r, titlu, intro, unitate, extra }: { r: RezLunar; titlu: string; intro: string; unitate: string; extra?: React.ReactNode }) {
  const ok = r.profitNet >= 0; const diff = r.pragLuna != null ? r.volumLuna - r.pragLuna : null;
  return (
    <div style={{ ...card, borderColor: ok ? '#99f6e4' : '#fecaca', background: ok ? '#f0fdfa' : '#fef2f2' }}>
      <Pas n={1} t={titlu} />
      <p style={nota}>{intro} „Pe lună” înseamnă aici media anului 2, după pornire.</p>
      <div style={grid(140)}>
        <Kpi t={`${unitate} ca să nu pierzi`} v={r.pragLuna != null ? nr1(r.pragLuna) : 'nu există'} />
        <Kpi t={`${unitate}, estimarea ta`} v={nr1(r.volumLuna)} />
        <Kpi t={ok ? 'Profit net pe lună' : 'Pierdere pe lună'} v={lei(Math.abs(r.profitNet))} c={ok ? VERDE : ROSU} />
        <Kpi t="Cel mai jos în cont" v={lei(r.cashMinim)} c={r.cashMinim < 0 ? ROSU : undefined} s={`în luna ${r.lunaCashMinim + 1}, fără credit`} />
      </div>
      <p style={{ fontSize: '0.875rem', margin: '10px 0 0' }}>
        {diff == null ? 'Fiecare vânzare costă mai mult decât aduce: verifică prețul și costurile.'
          : diff >= 0 ? <span style={{ color: VERDE, fontWeight: 600 }}>Ești cu {nr1(diff)} peste minim.</span>
            : <span style={{ color: ROSU, fontWeight: 600 }}>Ești cu {nr1(-diff)} sub minim: pierzi bani în fiecare lună.</span>}
      </p>
      {extra}
    </div>
  );
}
function Scenarii({ n, x }: { n: number; x: { t: string; d: string; r: RezLunar }[] }) {
  return (
    <div style={card}>
      <Pas n={n} t="Dacă merge prost sau bine" />
      <div style={{ ...grid(180), alignItems: 'stretch' }}>
        {x.map(s => <div key={s.t} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{s.t}</div>
          <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: 6 }}>{s.d}</div>
          <div style={{ fontWeight: 700, color: s.r.profitNet >= 0 ? VERDE : ROSU }}>{s.r.profitNet >= 0 ? 'profit ' : 'pierdere '}{lei(Math.abs(s.r.profitNet))}<span style={{ fontWeight: 400, fontSize: '0.75rem', color: '#6b7280' }}> / lună</span></div>
          <div style={{ fontSize: '0.75rem', marginTop: 2 }}>Cel mai jos în cont: {lei(s.r.cashMinim)}</div>
        </div>)}
      </div>
      <p style={{ ...nota, margin: '10px 0 0' }}>{tx("Procentele sunt ipoteze ale platformei, nu date măsurate.")}</p>
    </div>
  );
}
function PeAni({ n, r }: { n: number; r: RezLunar }) {
  const ani = [0, 1, 2, 3, 4].map(a => { const s = r.luniProiectie.slice(a * 12, a * 12 + 12); return { an: a + 1, v: s.reduce((x, l) => x + l.venit, 0), p: s.reduce((x, l) => x + l.profitNet, 0), c: r.serieCash[a * 12 + 11].cash }; });
  const th: React.CSSProperties = { padding: 4, textAlign: 'right' };
  return (
    <div style={card}>
      <Pas n={n} t="Pe ani" />
      <div style={{ overflowX: 'auto' }}>
        <table className="nu-carduri" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem' }}>
          <thead><tr style={{ color: '#6b7280' }}><th style={{ ...th, textAlign: 'left' }}>Anul</th><th style={th}>Venituri</th><th style={th}>Profit net</th><th style={th}>În cont</th></tr></thead>
          <tbody>{ani.map(a => <tr key={a.an} style={{ borderTop: '1px solid #f1f5f9' }}><td style={{ padding: 4 }}>{a.an}</td><td style={th}>{fmt(Math.round(a.v))}</td><td style={{ ...th, fontWeight: 600, color: a.p >= 0 ? VERDE : ROSU }}>{fmt(Math.round(a.p))}</td><td style={{ ...th, color: a.c < 0 ? ROSU : undefined }}>{fmt(Math.round(a.c))}</td></tr>)}</tbody>
        </table>
      </div>
      <p style={{ ...nota, margin: '8px 0 0' }}>Lei, fără TVA la venituri. {r.lunaRecuperare != null ? `Investiția se recuperează în circa ${r.lunaRecuperare + 1} luni.` : 'Investiția nu se recuperează în 5 ani.'}</p>
    </div>
  );
}
function Bare({ v, et, c = '#0f766e', limita }: { v: number[]; et: (i: number) => string; c?: string; limita?: number }) {
  const max = Math.max(1, ...v, limita ?? 0);
  return (
    <div style={{ position: 'relative', height: 120, display: 'grid', gridTemplateColumns: `repeat(${v.length}, minmax(0, 1fr))`, gap: 2, alignItems: 'end' }}>
      {v.map((x, i) => <div key={i} title={et(i)} style={{ height: `${x / max * 100}%`, background: c, borderRadius: '3px 3px 0 0', minHeight: x > 0 ? 2 : 0 }} />)}
      {limita != null && <div style={{ position: 'absolute', left: 0, right: 0, bottom: `${limita / max * 100}%`, borderTop: '2px dashed #b45309' }} />}
    </div>
  );
}
const scen = <M,>(f: (m: M, c: CtxLunar) => RezLunar, m: M, ctx: CtxLunar, prost: string, bun: string) => [
  { t: 'Dacă merge prost', d: prost, r: f(m, { ...ctx, scen: 'pesimist' }) }, { t: 'Estimarea ta', d: 'cifrele de mai sus', r: f(m, ctx) }, { t: 'Dacă merge bine', d: bun, r: f(m, { ...ctx, scen: 'optimist' }) }];

// ======================= DIGITAL =======================
export function VenituriDigital({ m, setM, ctx }: VProps<ModelDigital>) {
  const set = (x: Partial<ModelDigital>) => setM({ ...m, ...x });
  const setP = (id: string, x: Partial<PlanPret>) => set({ planuri: m.planuri.map(p => p.id === id ? { ...p, ...x } : p) });
  const r = digitalRezultat(m, ctx), i = digitalIndicatori(m), s = digitalSerie(m, {});
  const cum = m.oData ? 'cumpărători' : 'abonați';
  return (
    <div>
      <Rezultat r={r} titlu={m.oData ? 'Câți cumpărători îți trebuie pe lună' : 'Câți abonați activi îți trebuie'} unitate={m.oData ? 'Cumpărători pe lună' : 'Abonați activi'}
        intro={m.oData ? 'Fiecare client cumpără o dată, deci în fiecare lună o iei de la zero.' : 'Abonații se adună lună de lună, dar o parte renunță.'} />

      <div style={card}>
        <Pas n={2} t="Ce vinzi și cu cât" />
        <p style={nota}>{tx("Prețuri fără TVA. Dacă treci de plafonul de TVA, persoanele fizice plătesc TVA-ul peste prețul tău.")}</p>
        <AmNuAm val={!m.oData} on={v => set({ oData: !v, churn: v && !m.churn ? 6 : m.churn })} da="Abonament lunar" nu="Se cumpără o dată" />
        {m.planuri.map(p => <div key={p.id} style={{ ...grid(110), ...rand }}>
          <Nume l="Plan / produs" v={p.nume} on={v => setP(p.id, { nume: v })} />
          <Num l={m.oData ? 'Preț' : 'Preț pe lună'} unit="lei" v={p.pret} on={v => setP(p.id, { pret: v })} />
          <Num l="Din clienți" unit="%" v={p.pondere} on={v => setP(p.id, { pondere: v })} />
          {m.planuri.length > 1 && <Sterge n={p.nume} on={() => set({ planuri: m.planuri.filter(x => x.id !== p.id) })} />}
        </div>)}
        <button type="button" style={btnAdd} onClick={() => set({ planuri: [...m.planuri, { id: 'pl' + Date.now(), nume: 'Plan nou', pret: 99, pondere: 10 }] })}>+ Plan</button>
      </div>

      <div style={card}>
        <Pas n={3} t="De unde vin clienții" />
        <div style={grid(150)}>
          <Num l="Vizitatori gratuiți în prima lună" v={m.vizitatori} on={v => set({ vizitatori: v })} />
          <Num l="Creșterea lor pe lună" unit="%" v={m.crestere} on={v => set({ crestere: Math.min(50, v) })} />
          <Num l="Se opresc la (vizitatori pe lună)" v={m.plafonVizitatori} on={v => set({ plafonVizitatori: v })} />
          <Num l="Din 100 de vizitatori plătesc" step={0.1} v={m.conversie} on={v => set({ conversie: Math.min(100, v) })} />
          <Num l="Reclame pe lună" unit="lei" v={m.reclame} on={v => set({ reclame: v })} />
          <Num l="Cât te costă un client din reclame" unit="lei" v={m.costClientReclame} on={v => set({ costClientReclame: v })} />
          <Num l="Luni de lucru până la lansare" v={m.luniDezvoltare} on={v => set({ luniDezvoltare: Math.min(24, Math.round(v)) })} />
        </div>
      </div>

      {!m.oData && <div style={card}>
        <Pas n={4} t="Capcana: câți pleacă în fiecare lună" />
        <div style={grid(160)}><Num l="Renunță pe lună" unit="%" step={0.5} v={m.churn} on={v => set({ churn: Math.min(100, v) })} /><Kpi t="Un abonat rămâne, în medie" v={`${nr1(i.luniRamane)} luni`} /></div>
        <p style={{ ...nota, margin: '10px 0' }}>
          {i.plafon != null && <>Cu {nr1(s[59].noi)} abonați noi pe lună și {nr1(m.churn)}% care renunță, creșterea <strong>se oprește singură la circa {fmt(Math.round(i.plafon))} de abonați</strong>: atunci pleacă atâția câți vin. Dacă renunță pe jumătate, plafonul se dublează.</>}
        </p>
        <Bare v={s.slice(0, 36).map(x => x.activi)} et={t => `Luna ${t + 1}: ${fmt(Math.round(s[t].activi))} abonați`} />
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#6b7280', marginTop: 4 }}><span>luna 1</span><span>abonați activi, 3 ani</span><span>luna 36: {fmt(Math.round(s[35].activi))}</span></div>
      </div>}

      <div style={card}>
        <Pas n={m.oData ? 4 : 5} t="Merită să plătești reclame?" />
        <div style={grid(150)}>
          <Num l={m.oData ? 'Cost pe client (acces, livrare)' : 'Cost pe abonat pe lună (servere, AI)'} unit="lei" step={0.5} v={m.costClient} on={v => set({ costClient: v })} />
          <Num l="Comision plăți cu cardul" unit="%" step={0.1} v={m.comisionPlati} on={v => set({ comisionPlati: Math.min(50, v) })} />
        </div>
        <div style={{ ...grid(150), marginTop: 12 }}>
          <Kpi t={m.oData ? 'Îți lasă un client' : 'Îți lasă un abonat, cât stă'} v={lei(i.ltv)} s={m.oData ? undefined : `${lei(i.peClient)} pe lună`} />
          <Kpi t="Te costă să-l aduci" v={lei(i.cac)} s="din reclame" />
          <Kpi t="Raport" v={i.raport != null ? `${nr1(i.raport)} la 1` : '–'} c={i.raport != null ? (i.raport < 1 ? ROSU : i.raport < 3 ? '#b45309' : VERDE) : undefined} s={m.oData ? 'peste 1 câștigi pe reclamă' : 'reper des folosit: 3 la 1'} />
          {!m.oData && <Kpi t="Îți recuperezi reclama în" v={i.luniRecuperareClient != null ? `${nr1(i.luniRecuperareClient)} luni` : 'niciodată'} s="până atunci plătești din buget" />}
        </div>
        {i.raport != null && i.raport < 1 && <p style={{ ...nota, margin: '10px 0 0', color: ROSU }}>{tx("Fiecare client din reclame te costă mai mult decât îți aduce. Cu cât pui mai mult în reclame, cu atât pierzi mai mult.")}</p>}
      </div>

      <div style={card}>
        <Pas n={m.oData ? 5 : 6} t="Suportul" />
        <div style={grid(170)}><Num l={`Un om de suport la fiecare … ${cum}`} v={m.clientiPeSuport} on={v => set({ clientiPeSuport: Math.max(1, v) })} /><Num l="Cost lunar pentru un om de suport" unit="lei" v={m.costSuport} on={v => set({ costSuport: v })} /></div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Până la primul prag răspunzi tu. Costul apare singur când treci de el.")}</p>
      </div>
      <Scenarii n={m.oData ? 6 : 7} x={scen(digitalRezultat, m, ctx, m.oData ? 'cu 30% mai puțini clienți noi' : 'cu 30% mai puțini abonați noi, renunță cu 30% mai mulți', m.oData ? 'cu 25% mai mulți clienți noi' : 'cu 25% mai mulți abonați noi, renunță cu 20% mai puțini')} />
      <PeAni n={m.oData ? 7 : 8} r={r} />
      <Misiuni n={m.oData ? 8 : 9} bife={m.misiuni} set={b => set({ misiuni: b })} lista={[
        { id: 'prevanzare', t: 'Vinde înainte să construiești', d: 'Convinge 5 oameni să plătească sau să se înscrie pe o listă, doar cu o pagină de prezentare.' },
        { id: 'concurenta', t: 'Notează prețurile a 5 concurenți', d: 'Ce plan e scos în față și ce primești gratis.' },
        { id: 'reclama', t: 'Rulează o reclamă de test cu buget mic', d: 'Află cât te costă de fapt un client; e cifra care schimbă cel mai mult planul.' },
        { id: 'tva', t: 'Întreabă un contabil de vânzările în alte țări', d: 'La servicii digitale vândute persoanelor din UE, TVA-ul are reguli speciale.' },
      ]} />
    </div>
  );
}
export function GhidDigital(p: GhidProps<ModelDigital>) {
  const { m, setM } = p; const [ap, setAp] = React.useState(false);
  const set = (x: Partial<ModelDigital>) => { setAp(false); setM({ ...m, ...x }); };
  const gen = devizDigital(m), echipa = digitalPersonal();
  return (
    <div>
      <Intro t="Produsul tău digital" d="Alegi ce vinzi și cine îl face; platforma pregătește investiția." />
      <div style={card}><Pas n={1} t="Ce vinzi" /><Alege<VarDigital> val={m.varianta} on={v => { setAp(false); setM(digitalNou(v)); }} opt={cheiVizibile(Object.keys(VAR_DIGITAL) as VarDigital[]).map(v => ({ v, t: VAR_DIGITAL[v].nume, d: VAR_DIGITAL[v].d }))} /><Reset /></div>
      <div style={card}><Pas n={2} t="Cine îl face" />
        <AmNuAm val={m.oreDezvoltare > 0} on={v => set({ oreDezvoltare: v ? VAR_DIGITAL[m.varianta].model.oreDezvoltare : 0 })} da="Plătesc pe cineva" nu="Îl fac eu" />
        {m.oreDezvoltare > 0 && <div style={grid(150)}><Num l="Ore de lucru" v={m.oreDezvoltare} on={v => set({ oreDezvoltare: v })} /><Num l="Tarif pe oră" unit="lei" v={m.tarifDezvoltare} on={v => set({ tarifDezvoltare: v })} /></div>}
        <div style={{ ...grid(150), marginTop: 10 }}><Num l="Luni până la lansare" v={m.luniDezvoltare} on={v => set({ luniDezvoltare: Math.min(24, Math.round(v)) })} /></div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("În lunile astea plătești, dar nu încasezi nimic.")}</p>
      </div>
      <Final p={p} gen={gen} echipa={echipa} ap={ap} setAp={setAp} />
    </div>
  );
}

// ======================= B2B =======================
export function VenituriB2b({ m, setM, ctx, setOameni }: VProps<ModelB2b> & { setOameni: (n: number) => void }) {
  const set = (x: Partial<ModelB2b>) => setM({ ...m, ...x });
  const setC = (id: string, x: Partial<ContractLunar>) => set({ contracte: m.contracte.map(c => c.id === id ? { ...c, ...x } : c) });
  const setP = (id: string, x: Partial<ProiectB2b>) => set({ proiecte: m.proiecte.map(c => c.id === id ? { ...c, ...x } : c) });
  const r = b2bRezultat(m, ctx), s = b2bSerie(m, ctx);
  const an2 = s.luni.slice(12, 24), med = (f: (x: typeof an2[0]) => number) => an2.reduce((a, x) => a + f(x), 0) / 12;
  const ore = med(x => x.oreContracte + x.oreProiecte), free = med(x => x.oreFreelanceri), clienti = med(x => x.clienti.reduce((a, b) => a + b, 0));
  const inc = s.cap > 0 ? ore / s.cap * 100 : 0;
  const tarif = ore > 0 ? r.venitLunar / ore : 0;
  const costOra = r.pragLuna != null && ore > 0 ? (r.venitLunar - r.profitOperational) / ore : null;
  const peOra = [...m.contracte.map(c => ({ n: c.nume, v: c.ore > 0 ? c.pret / c.ore : 0 })), ...m.proiecte.map(c => ({ n: c.nume, v: c.ore > 0 ? c.pret / c.ore : 0 }))].sort((a, b) => b.v - a.v);
  return (
    <div>
      <Rezultat r={r} titlu="Câte ore trebuie să vinzi pe lună" unitate="Ore facturate pe lună" intro="Vinzi timpul oamenilor tăi: tot ce nu ajunge pe o factură plătești din buzunar." />

      <div style={card}>
        <Pas n={2} t="Orele pe care le poți vinde" />
        <div style={grid(150)}>
          <Num l="Oameni care lucrează pentru clienți" v={ctx.oameni} on={v => setOameni(Math.round(v))} />
          <Num l="Ore pe om pe lună" v={m.oreOm} on={v => set({ oreOm: Math.min(250, v) })} />
          <Num l="Din ele ajung pe facturi" unit="%" v={m.utilizare} on={v => set({ utilizare: Math.min(100, v) })} />
        </div>
        <p style={{ ...nota, margin: '8px 0 10px' }}>{tx("Restul se duce pe ședințe, oferte, învățat, corecturi nefacturate, concedii.")}</p>
        <div style={grid(150)}>
          <Kpi t="Ore de vândut pe lună" v={nr1(s.cap)} />
          <Kpi t="Ore cerute de clienți" v={nr1(ore)} s="media anului 2" />
          <Kpi t="Cât de plină e echipa" v={`${Math.round(inc)}%`} c={inc > 100 ? ROSU : inc < 60 ? '#b45309' : VERDE} />
        </div>
        <div style={{ marginTop: 12 }}><AmNuAm val={m.freelanceri} on={v => set({ freelanceri: v })} da="Peste capacitate, iau colaboratori" nu="Peste capacitate, refuz" />
          {m.freelanceri && <div style={grid(150)}><Num l="Cost colaborator pe oră" unit="lei" v={m.tarifFreelancer} on={v => set({ tarifFreelancer: v })} /><Kpi t="Ore date la colaboratori" v={nr1(free)} s="pe lună, media anului 2" /></div>}
        </div>
      </div>

      <div style={card}>
        <Pas n={3} t="Contractele lunare" />
        {m.contracte.map(c => <div key={c.id} style={{ ...grid(105), ...rand }}>
          <Nume l="Serviciu" v={c.nume} on={v => setC(c.id, { nume: v })} />
          <Num l="Preț pe lună" unit="lei" v={c.pret} on={v => setC(c.id, { pret: v })} />
          <Num l="Ore pe lună" v={c.ore} on={v => setC(c.id, { ore: v })} />
          <Num l="Clienți la început" v={c.start} on={v => setC(c.id, { start: v })} />
          <Num l="Clienți noi pe lună" step={0.1} v={c.noi} on={v => setC(c.id, { noi: v })} />
          <Sterge n={c.nume} on={() => set({ contracte: m.contracte.filter(x => x.id !== c.id) })} />
        </div>)}
        <button type="button" style={btnAdd} onClick={() => set({ contracte: [...m.contracte, { id: 'c' + Date.now(), nume: 'Serviciu nou', pret: 1500, ore: 10, start: 0, noi: 0.3 }] })}>+ Contract lunar</button>
        <div style={{ ...grid(150), marginTop: 12 }}><Num l="Clienți care renunță pe lună" unit="%" step={0.5} v={m.churn} on={v => set({ churn: Math.min(100, v) })} /><Kpi t="Clienți activi, media anului 2" v={nr1(clienti)} s={m.churn > 0 ? `unul rămâne circa ${nr1(100 / m.churn)} luni` : undefined} /></div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("0,5 clienți noi pe lună înseamnă unul la două luni.")}</p>
      </div>

      <div style={card}>
        <Pas n={4} t="Proiectele" />
        {m.proiecte.map(c => <div key={c.id} style={{ ...grid(105), ...rand }}>
          <Nume l="Proiect" v={c.nume} on={v => setP(c.id, { nume: v })} />
          <Num l="Preț" unit="lei" v={c.pret} on={v => setP(c.id, { pret: v })} />
          <Num l="Ore de lucru" v={c.ore} on={v => setP(c.id, { ore: v })} />
          <Num l="Câte pe lună" step={0.1} v={c.peLuna} on={v => setP(c.id, { peLuna: v })} />
          <Sterge n={c.nume} on={() => set({ proiecte: m.proiecte.filter(x => x.id !== c.id) })} />
        </div>)}
        <button type="button" style={btnAdd} onClick={() => set({ proiecte: [...m.proiecte, { id: 'p' + Date.now(), nume: 'Proiect nou', pret: 5000, ore: 40, peLuna: 0.5 }] })}>+ Proiect</button>
      </div>

      <div style={card}>
        <Pas n={5} t="Cât câștigi pe oră, de fapt" />
        <div style={grid(150)}>
          <Kpi t="Încasezi pe oră lucrată" v={lei(tarif)} />
          {costOra != null && <Kpi t="Te costă o oră, cu tot" v={lei(costOra)} c={costOra > tarif ? ROSU : undefined} s="salarii, programe, birou, marketing" />}
        </div>
        <div style={{ marginTop: 10 }}>{peOra.map(x => <div key={x.n} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, ...rand, fontSize: '0.875rem' }}><span>{x.n}</span><strong style={{ color: costOra != null && x.v < costOra ? ROSU : VERDE, whiteSpace: 'nowrap' }}>{lei(x.v)} pe oră</strong></div>)}</div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Cu roșu: serviciile care aduc mai puțin pe oră decât te costă. Le scumpești, le faci mai repede sau renunți la ele.")}</p>
      </div>

      <div style={card}>
        <Pas n={6} t="Capcana: când îți intră banii" />
        <div style={grid(150)}>
          <Num l="Clienții plătesc după" unit="zile" v={m.zileIncasare} on={v => set({ zileIncasare: Math.min(180, v) })} />
          <Num l="Avans la proiecte" unit="%" v={m.avans} on={v => set({ avans: Math.min(100, v) })} />
          <Num l="Facturi neplătite niciodată" unit="%" step={0.5} v={m.neplata} on={v => set({ neplata: Math.min(100, v) })} />
        </div>
        <div style={{ ...grid(170), marginTop: 12 }}><Kpi t="Bani blocați în facturi" v={lei(r.deIncasat)} s="în medie, anul 2" c={r.deIncasat > 0 ? '#b45309' : undefined} /><Kpi t="Cel mai mult blocat" v={lei(r.maxDeIncasat)} s="în 5 ani" /></div>
        <p style={{ ...nota, margin: '10px 0' }}>{tx("Salariile pleacă la zi, facturile intră mai târziu. Poți avea profit pe hârtie și contul gol.")}</p>
        <TvaIncasare v={m.tvaLaIncasare} on={v => set({ tvaLaIncasare: v })} platitor={ctx.platitorTva} />
      </div>

      <div style={card}>
        <Pas n={7} t="Programe și licențe" />
        <div style={grid(150)}><Num l="Pe om, pe lună" unit="lei" v={m.licenteOm} on={v => set({ licenteOm: v })} /><Num l="Pe client, pe lună" unit="lei" v={m.licenteClient} on={v => set({ licenteClient: v })} /></div>
      </div>
      <Scenarii n={8} x={scen(b2bRezultat, m, ctx, 'cu 30% mai puțini clienți noi și proiecte, plata cu 30 de zile mai târziu', 'cu 25% mai mulți clienți noi și proiecte')} />
      <PeAni n={9} r={r} />
      <Misiuni n={10} bife={m.misiuni} set={b => set({ misiuni: b })} lista={[
        { id: 'client', t: 'Găsește primul client înainte să angajezi', d: 'Un contract semnat valorează mai mult decât orice estimare de aici.' },
        { id: 'preturi', t: 'Cere oferte de la 3 firme ca a ta', d: 'Pentru același serviciu; vezi ce includ și cum se plătește.' },
        { id: 'ore', t: 'Cronometrează o lucrare reală', d: 'Mulți subestimează orele; compară cu ce ai pus la pașii 3 și 4.' },
        { id: 'contract', t: 'Pune în contract termenul de plată și penalitățile', d: 'Și ce se întâmplă cu lucrările în plus.' },
      ]} />
    </div>
  );
}
export function GhidB2b(p: GhidProps<ModelB2b> & { oameni: number; setOameni: (n: number) => void }) {
  const { m, setM } = p; const [ap, setAp] = React.useState(false);
  const set = (x: Partial<ModelB2b>) => { setAp(false); setM({ ...m, ...x }); };
  const gen = devizB2b(m, p.oameni), echipa = b2bPersonal(m, p.oameni);
  return (
    <div>
      <Intro t="Firma ta de servicii" d="Alegi ce servicii vinzi și cu câți oameni; platforma pregătește prețurile de pornire, echipa și investiția." />
      <div style={card}><Pas n={1} t="Ce servicii vinzi firmelor" /><Alege<VarB2b> val={m.varianta} on={v => { setAp(false); setM({ ...b2bNou(v), birou: m.birou }); p.setPersonal(b2bPersonal(b2bNou(v), p.oameni)); }} opt={cheiVizibile(Object.keys(VAR_B2B) as VarB2b[]).map(v => ({ v, t: VAR_B2B[v].nume, d: VAR_B2B[v].d }))} /><Reset /></div>
      <div style={card}><Pas n={2} t="Echipa și locul" />
        <div style={{ ...grid(180), marginBottom: 10 }}><Num l="Oameni care lucrează pentru clienți" v={p.oameni} on={v => { setAp(false); p.setOameni(Math.round(v)); }} /></div>
        <AmNuAm val={m.birou} on={v => { set({ birou: v }); p.setChirieZero(!v); }} da="Închiriem birou" nu="Lucrăm de acasă" />
      </div>
      <Final p={p} gen={gen} echipa={echipa} ap={ap} setAp={setAp} />
    </div>
  );
}

// ======================= ATELIER =======================
export function VenituriAtelier({ m, setM, ctx, setOameni }: VProps<ModelAtelier> & { setOameni: (n: number) => void }) {
  const set = (x: Partial<ModelAtelier>) => setM({ ...m, ...x });
  const setP = (id: string, x: Partial<ProdusAtelier>) => set({ produse: m.produse.map(c => c.id === id ? { ...c, ...x } : c) });
  const r = atelierRezultat(m, ctx), k = atelierCapacitate(m, ctx.oameni, ctx.zileLuna);
  const plin = Math.max(k.incU, k.incO), top = [...k.pe].filter(x => x.peOra != null).sort((a, b) => (b.peOra ?? 0) - (a.peOra ?? 0));
  const oreFolosite = Math.min(k.capO, k.oreO) || 1;
  const costOra = (ctx.personalLuna + ctx.fixeLuna) / oreFolosite;
  const bara = (t: string, x: number, o: number, c: number) => <div style={{ marginBottom: 10 }}>
    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', gap: 8 }}><span>{t}: {nr1(o)} din {nr1(c)} ore</span><strong style={{ color: x > 1 ? ROSU : x > 0.85 ? '#b45309' : VERDE }}>{x > 9 ? 'fără capacitate' : `${Math.round(x * 100)}%`}</strong></div>
    <div style={{ height: 10, background: '#e5e7eb', borderRadius: 999, overflow: 'hidden' }}><div style={{ height: '100%', width: `${Math.min(100, x * 100)}%`, background: x > 1 ? '#ef4444' : x > 0.85 ? '#f59e0b' : '#0f766e' }} /></div></div>;
  return (
    <div>
      <Rezultat r={r} titlu="Câte bucăți trebuie să livrezi pe lună" unitate="Bucăți livrate pe lună" intro="Bucățile sunt socotite în combinația de produse de la pasul 2." />

      <div style={card}>
        <Pas n={2} t="Ce faci și cât durează" />
        <p style={nota}>{tx("Prețuri și materiale fără TVA, pe bucată. „Ore om” e munca totală a tuturor, inclusiv montajul.")}</p>
        {m.produse.map(c => <div key={c.id} style={{ ...grid(100), ...rand }}>
          <Nume l="Produs / lucrare" v={c.nume} on={v => setP(c.id, { nume: v })} />
          <Num l="Preț" unit="lei" v={c.pret} on={v => setP(c.id, { pret: v })} />
          <Num l="Materiale" unit="lei" v={c.materiale} on={v => setP(c.id, { materiale: v })} />
          <Num l="Ore utilaj" step={0.1} v={c.oreUtilaj} on={v => setP(c.id, { oreUtilaj: v })} />
          <Num l="Ore om" step={0.1} v={c.oreOm} on={v => setP(c.id, { oreOm: v })} />
          <Num l="Cerute pe lună" step={0.1} v={c.peLuna} on={v => setP(c.id, { peLuna: v })} />
          {m.produse.length > 1 && <Sterge n={c.nume} on={() => set({ produse: m.produse.filter(x => x.id !== c.id) })} />}
        </div>)}
        <button type="button" style={btnAdd} onClick={() => set({ produse: [...m.produse, { id: 'a' + Date.now(), nume: 'Produs nou', pret: 1000, materiale: 350, oreUtilaj: 2, oreOm: 8, peLuna: 2 }] })}>+ Produs</button>
      </div>

      <div style={card}>
        <Pas n={3} t="Încap comenzile în program?" />
        <div style={grid(140)}>
          <Num l="Oameni în producție" v={ctx.oameni} on={v => setOameni(Math.round(v))} />
          <Num l="Utilaje principale (lucrează în paralel)" v={m.utilaje} on={v => set({ utilaje: v })} />
          <Num l="Ore de lucru pe zi" v={m.oreZi} on={v => set({ oreZi: Math.min(24, v) })} />
          <Num l="Utilajul chiar merge" unit="%" v={m.disponibilitate} on={v => set({ disponibilitate: Math.min(100, v) })} />
          <Num l="Din timpul omului, producție" unit="%" v={m.eficienta} on={v => set({ eficienta: Math.min(100, v) })} />
          <Num l="Rebuturi și refăcut" unit="%" v={m.rebut} on={v => set({ rebut: Math.min(90, v) })} />
        </div>
        <div style={{ marginTop: 14 }}>{bara('Utilaje', k.incU, k.oreU, k.capU)}{bara('Oameni', k.incO, k.oreO, k.capO)}</div>
        <p style={{ ...nota, margin: 0 }}>
          {plin > 1 ? <strong style={{ color: ROSU }}>Nu încap toate comenzile: poți livra doar {Math.round(k.livrat * 100)}% din ele. </strong> : 'Comenzile încap. '}
          Te blochează întâi <strong>{k.blocaj === 'utilaje' ? 'utilajele' : 'oamenii'}</strong>: {k.blocaj === 'utilaje' ? 'un om în plus nu ajută, un utilaj sau al doilea schimb da.' : 'un utilaj nou nu ajută, un om în plus da.'}
        </p>
      </div>

      <div style={card}>
        <Pas n={4} t="Ce produs merită să faci mai mult" />
        <p style={nota}>Când atelierul e plin, contează cât îți lasă fiecare oră {k.blocaj === 'utilaje' ? 'de utilaj' : 'de om'}, nu cât de mare e prețul.</p>
        {top.map((x, i) => { const complet = x.direct + x.p.oreOm * (1 + m.rebut / 100) * costOra; return (
          <div key={x.p.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, ...rand, fontSize: '0.875rem' }}>
            <span><strong>{i + 1}. {x.p.nume}</strong><span style={{ display: 'block', fontSize: '0.75rem', color: '#6b7280' }}>preț {lei(x.p.pret)}; te costă, cu tot, circa {lei(complet)}</span></span>
            <span style={{ textAlign: 'right', whiteSpace: 'nowrap' }}><strong>{lei(x.peOra ?? 0)} pe oră</strong><span style={{ display: 'block', fontSize: '0.75rem', color: x.p.pret >= complet ? VERDE : ROSU }}>{x.p.pret >= complet ? `câștigi ${lei(x.p.pret - complet)}` : `pierzi ${lei(complet - x.p.pret)}`} pe bucată</span></span>
          </div>); })}
        <p style={{ ...nota, margin: '8px 0 0' }}>O oră de om în atelier te costă circa <strong>{lei(costOra)}</strong>, cu salarii, chirie și restul cheltuielilor împărțite la orele lucrate. Folosește-o când dai o ofertă.</p>
        <div style={{ ...grid(170), marginTop: 10 }}><Num l="Curent și întreținere, pe oră de utilaj" unit="lei" v={m.costOraUtilaj} on={v => set({ costOraUtilaj: v })} /></div>
      </div>

      <div style={card}>
        <Pas n={5} t="Capcana: cine plătește materialele" />
        <div style={grid(140)}>
          <Num l="Avans de la client" unit="%" v={m.avans} on={v => set({ avans: Math.min(100, v) })} />
          <Num l="Comanda e gata în" unit="zile" v={m.zileExecutie} on={v => set({ zileExecutie: Math.min(180, v) })} />
          <Num l="Restul se plătește după livrare, în" unit="zile" v={m.zilePlata} on={v => set({ zilePlata: Math.min(180, v) })} />
          <Num l="Tu plătești furnizorul după" unit="zile" v={m.zileFurnizori} on={v => set({ zileFurnizori: Math.min(180, v) })} />
        </div>
        {(() => { const v = m.produse.reduce((a, p) => a + p.peLuna * p.pret, 0), mt = m.produse.reduce((a, p) => a + p.peLuna * p.materiale, 0) * (1 + m.rebut / 100); const nec = v > 0 ? mt / v * 100 : 0; return (
          <p style={{ ...nota, margin: '10px 0' }}>Materialele sunt circa {Math.round(nec)}% din preț. {m.avans >= nec ? <strong style={{ color: VERDE }}>Avansul de {m.avans}% le acoperă.</strong> : <><strong style={{ color: ROSU }}>Avansul de {m.avans}% nu le acoperă:</strong> la fiecare comandă pui tu diferența până la livrare.</>}</p>); })()}
        <TvaIncasare v={m.tvaLaIncasare} on={v => set({ tvaLaIncasare: v })} platitor={ctx.platitorTva} />
      </div>

      <div style={card}><Pas n={6} t="Pornirea" /><div style={grid(170)}><Num l="Luni până ajungi la comenzile de mai sus" v={m.rampa} on={v => set({ rampa: Math.max(1, Math.min(24, Math.round(v))) })} /></div></div>
      <LuniCard n={7} c={{ ...normalizeazaCanale({}), sezon: m.sezon }} setCanale={c => set({ sezon: c.sezon })} eticheta="pentru comenzi" presete={[
        { t: 'La fel tot anul', s: Array(12).fill(1) }, { t: 'Iarna slabă', s: [0.8, 0.8, 1, 1.15, 1.15, 1.15, 1.15, 1.15, 1, 1, 1, 0.8] }, { t: 'Cadouri de sărbători', s: [0.8, 0.8, 1, 1, 1, 1, 0.8, 0.8, 1, 1.15, 1.15, 1.15] }]} />
      <Scenarii n={8} x={scen(atelierRezultat, m, ctx, 'cu 25% mai puține comenzi, materiale cu 10% mai scumpe', 'cu 20% mai multe comenzi (dacă încap)')} />
      <PeAni n={9} r={r} />
      <Misiuni n={10} bife={m.misiuni} set={b => set({ misiuni: b })} lista={[
        { id: 'timp', t: 'Cronometrează o piesă de la zero la gata', d: 'Cu tăiat, finisat, ambalat, montat. Timpul real e adesea mai mare decât pare.' },
        { id: 'materiale', t: 'Cere prețuri de la 2 furnizori de materiale', d: 'Întreabă de termen de plată și de cantitatea minimă.' },
        { id: 'preturi', t: 'Cere 3 oferte de la ateliere din zonă', d: 'Pentru același produs, ca să vezi prețul pieței.' },
        { id: 'curent', t: 'Verifică puterea electrică și vecinii', d: 'Zgomotul, praful și curentul trifazic decid ce spațiu poți închiria.' },
      ]} />
    </div>
  );
}
export function GhidAtelier(p: GhidProps<ModelAtelier> & { oameni: number; setOameni: (n: number) => void }) {
  const { m, setM } = p; const [ap, setAp] = React.useState(false);
  const set = (x: Partial<ModelAtelier>) => { setAp(false); setM({ ...m, ...x }); };
  const gen = devizAtelier(m, p.suprafata), echipa = atelierPersonal(m, p.oameni);
  return (
    <div>
      <Intro t="Atelierul tău" d="Alegi ce produci; platforma pregătește utilajele, timpii de lucru, echipa și investiția." />
      <div style={card}><Pas n={1} t="Ce produci" /><Alege<VarAtelier> val={m.varianta} on={v => { setAp(false); setM(atelierNou(v)); p.setPersonal(atelierPersonal(atelierNou(v), p.oameni)); }} opt={cheiVizibile(Object.keys(VAR_ATELIER) as VarAtelier[]).map(v => ({ v, t: VAR_ATELIER[v].nume, d: VAR_ATELIER[v].d }))} /><Reset /></div>
      <div style={card}><Pas n={2} t="Oamenii și utilajele" />
        <div style={grid(170)}><Num l="Oameni în producție" v={p.oameni} on={v => { setAp(false); p.setOameni(Math.round(v)); }} /><Num l="Utilaje principale (lucrează în paralel)" v={m.utilaje} on={v => set({ utilaje: v })} /></div>
      </div>
      <div style={card}><Pas n={3} t="Spațiul" />
        <AmNuAm val={m.amenajare} on={v => set({ amenajare: v })} da="Trebuie amenajat" nu="E gata de lucru" />
        <AmNuAm val={m.montaj} on={v => set({ montaj: v })} da="Montez și la client" nu="Doar în atelier" />
        <p style={{ ...nota, margin: 0 }}>Suprafața: {Math.round(p.suprafata)} mp. Chiria o schimbi la Cheltuieli.</p>
      </div>
      <Final p={p} gen={gen} echipa={echipa} ap={ap} setAp={setAp} />
    </div>
  );
}

// ======================= comune =======================
const Intro = ({ t, d }: { t: string; d: string }) => <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>{tx(t)}</h2><p style={{ ...nota, margin: 0 }}>{tx(d)} Cam 2 minute.</p></div>;
const Reset = () => <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Dacă schimbi, prețurile și cifrele pornesc de la zero.")}</p>;
const TvaIncasare = ({ v, on, platitor }: { v: boolean; on: (v: boolean) => void; platitor: boolean }) => platitor
  ? <><AmNuAm val={v} on={on} da="TVA la încasare" nu="TVA la facturare" /><p style={{ ...nota, margin: 0 }}>{tx("La facturare, dai statului TVA-ul înainte să te plătească clientul. Întreabă contabilul dacă poți aplica TVA la încasare.")}</p></>
  : <p style={{ ...nota, margin: 0 }}>{tx("Cu cifrele de acum ești sub plafonul de TVA, deci nu îl socotim.")}</p>;
function Final<M>({ p, gen, echipa, ap, setAp }: { p: GhidProps<M>; gen: ReturnType<typeof devizDigital>; echipa: PostPersonal[]; ap: boolean; setAp: (b: boolean) => void }) {
  const pastrat = p.investitie.filter(l => String(l.id).startsWith('nou_')).reduce((a, l) => a + l.valoare, 0);
  return <RezultatDeviz linii={gen} grupuri={GRUPURI_LUNAR} pastrat={pastrat} aplicat={ap} echipa={echipa} mergiLa={p.mergiLa}
    onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie).filter(l => l.id !== 'depozit_chirie')); p.setPersonal(echipa); p.onCompletat(); setAp(true); }} />;
}
