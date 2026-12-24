/** @jsxImportSource @/lib/jsx */
'use client';

import { tx } from '@/lib/continut';
import React from 'react';
import { fmt } from './shared';
import { Pas, AmNuAm, Num } from './Venituri';
import { Misiuni, Alege, RezultatDeviz, aplicaDeviz, type GhidProps } from './DomeniuNou';
import {
  ModelAgro, VariantaAgro, OpAgro, AgroCtx, CULTURI, NUME_VARIANTA, DESCRIERE_VARIANTA, UNITATE_NUME, INTREBARI_AGRO, LUNI_AGRO,
  agroNou, grupuriAgro, bazaAgro, tplDin, agroSerie, peAniAgro, agroRezultat, randamentEfectiv, opsActive, devizAgro, agroPersonal, GRUPURI_AGRO,
} from '@/lib/agro';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 16 };
const nota: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 };
const inp: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };
const grid = (min = 150): React.CSSProperties => ({ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${min}px, 1fr))`, gap: 10 });
const box: React.CSSProperties = { background: '#f8fafc', borderRadius: 12, padding: '10px 12px' };
const btnAdd: React.CSSProperties = { border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '5px 10px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const btnDel: React.CSSProperties = { border: '1px solid #fecaca', background: '#fff', color: '#b91c1c', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem' };
const Kpi = ({ t, v, c, s }: { t: string; v: string; c?: string; s?: string }) => <div style={box}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{tx(t)}</div><div style={{ fontWeight: 700, fontSize: '1.125rem', color: c }}>{v}</div>{s && <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{s}</div>}</div>;
const LunaSel = ({ v, on, l }: { v: number; on: (n: number) => void; l: string }) => (
  <label><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{l}</span>
    <select value={v} onChange={e => on(Number(e.target.value))} style={inp}>{LUNI_AGRO.map((x, i) => <option key={x} value={i}>{x}</option>)}</select></label>
);

const MISIUNI: Record<VariantaAgro, { id: string; t: string; d: string }[]> = {
  cereale: [
    { id: 'pret', t: 'Cere prețul de achiziție de la 2 colectori din zonă', d: 'Pentru recolta de anul trecut și contracte pentru anul viitor.' },
    { id: 'arenda', t: 'Află cât se plătește arenda în comuna ta', d: 'În bani sau în produs (kg pe ha).' },
    { id: 'apia', t: 'Întreabă la APIA ce sprijin poți primi și când se plătește', d: 'Trece suma în Venituri, pas 2; în scenariul prost nu o socotim.' },
    { id: 'prestari', t: 'Cere prețuri pentru prestări (arat, semănat, recoltat)', d: 'De la 2 vecini cu utilaje.' },
  ],
  legume: [
    { id: 'piata', t: 'Notează prețurile din piață și de la angrosiști, lunar', d: 'Prețul scade mult la vârful de recoltă.' },
    { id: 'clienti', t: 'Vorbește cu 3 cumpărători (piață, magazine, restaurante)', d: 'Cât iau pe săptămână și cum plătesc.' },
    { id: 'apa', t: 'Verifică sursa de apă', d: 'Debitul fântânii sau al forajului, vara.' },
  ],
  arbusti: [
    { id: 'sol', t: 'Fă o analiză de sol', d: 'Afinul cere sol acid; analiza arată ce corecții trebuie.' },
    { id: 'cumparator', t: 'Caută cumpărători înainte să plantezi', d: 'Fructele moi trebuie vândute în câteva zile.' },
    { id: 'culegatori', t: 'Află dacă găsești culegători în zonă', d: 'La afine și zmeură, culesul e cel mai mare cost.' },
  ],
  apicultura: [
    { id: 'cules', t: 'Vezi ce culesuri sunt la 3 km de vatră', d: 'Salcâm, tei, floarea-soarelui, rapiță.' },
    { id: 'pret', t: 'Cere prețul de la 2 centre de colectare', d: 'Și compară cu prețul la borcan, în piață.' },
    { id: 'dsvsa', t: 'Înregistrează stupina la DSVSA', d: 'Întreabă și de asociațiile de apicultori din județ.' },
  ],
  pepiniera: [
    { id: 'autorizare', t: 'Verifică ce autorizare îți trebuie pentru material săditor', d: 'Producția și vânzarea de răsaduri și puieți au reguli speciale.' },
    { id: 'clienti', t: 'Vorbește cu 3 cumpărători (legumicultori, centre de grădinărit)', d: 'Ce soiuri cer și când.' },
    { id: 'incalzire', t: 'Calculează costul real al încălzirii', d: 'Cere oferte pentru lemne, peleți sau gaz pentru ianuarie–martie.' },
  ],
};

// ======================= VENITURI =======================
export function VenituriAgro({ m, setM, ctx }: { m: ModelAgro; setM: (m: ModelAgro) => void; ctx: AgroCtx }) {
  const t = tplDin(m);
  const u = UNITATE_NUME[t.unitate].scurt;
  const pr = t.produs;
  const r = agroRezultat(m, ctx);
  const s = agroSerie(m, ctx, 60);
  const ani = peAniAgro(s);
  const anFull = r.profitNet * 12;
  const setOp = (id: string, x: Partial<OpAgro>) => setM({ ...m, ops: m.ops.map(o => o.id === id ? { ...o, ...x } : o) });
  const sc = [
    { t: 'An secetos și preț mic', d: `randament −${m.seceta}%, preț −${m.pretMic}%, fără sprijin`, x: agroRezultat(m, { ...ctx, factorR: 1 - m.seceta / 100, factorP: 1 - m.pretMic / 100, faraSprijin: true }) },
    { t: 'Estimarea ta', d: 'cifrele de mai sus', x: r },
    { t: 'An bun', d: `randament +${m.anBun}%`, x: agroRezultat(m, { ...ctx, factorR: 1 + m.anBun / 100 }) },
  ];
  // calendarul anului tip: cât plătești și cât încasezi în fiecare lună calendaristică
  const anReg = agroSerie({ ...m, rod: [1] }, { ...ctx, investitie: 0, capital: 0 }, 36).slice(12, 24).sort((a, b) => a.luna - b.luna);
  const maxCal = Math.max(1, ...anReg.map(l => Math.max(l.venit, l.inputuri + l.arenda + l.personal + l.alte)));
  const ops = opsActive(m);
  return (
    <div>
      <div style={{ ...card, borderColor: anFull >= 0 ? '#99f6e4' : '#fecaca', background: anFull >= 0 ? '#f0fdfa' : '#fef2f2' }}>
        <Pas n={1} t="Un an cu producție întreagă" />
        <p style={nota}>Cifrele sunt pentru un an „în regim”, după ce cultura a intrat pe rod.{m.rod[0] < 1 && ' În primii ani producția e mai mică; îi vezi în tabelul pe ani de mai jos.'}</p>
        <div style={grid(140)}>
          <Kpi t="Producție pe an" v={`${fmt(Math.round(m.unitati * randamentEfectiv(m) * (1 - m.pierderi / 100)))} ${pr}`} s={`${fmt(m.unitati)} ${u} × ${fmt(Math.round(randamentEfectiv(m)))} ${pr}/${u}, minus pierderi`} />
          <Kpi t="Încasări pe an" v={lei(r.venitLunar * 12)} />
          <Kpi t="Inputuri și lucrări" v={lei(r.consumLunar * 12)} />
          <Kpi t={anFull >= 0 ? 'Profit net pe an' : 'Pierdere pe an'} v={lei(Math.abs(anFull))} c={anFull >= 0 ? '#15803d' : '#b91c1c'} s={m.sprijinAn > 0 ? `cu ${lei(m.sprijinAn)} sprijin` : 'fără sprijin'} />
        </div>
        <div style={{ fontSize: '0.875rem', marginTop: 10 }}>
          {r.pragRupere != null
            ? <>Ca să nu pierzi, îți trebuie cel puțin <strong>{fmt(Math.round(r.pragRupere))} {pr}/{u}</strong>; tu ai estimat {fmt(Math.round(randamentEfectiv(m)))} {pr}/{u}.</>
            : <>La prețul actual, costurile depășesc încasările oricât ai produce. Verifică prețul și costurile.</>}
        </div>
      </div>

      <div style={card}>
        <Pas n={2} t="Producția, prețul și sprijinul" />
        <div style={grid(150)}>
          <Num l={`Câte ${UNITATE_NUME[t.unitate].lung}`} v={m.unitati} on={v => setM({ ...m, unitati: Math.max(0, v) })} />
          <Num l={`Randament (${pr}/${u} pe an)`} v={m.randament} on={v => setM({ ...m, randament: v })} />
          <Num l={`Preț de vânzare (lei/${pr})`} step={0.1} v={m.pret} on={v => setM({ ...m, pret: v })} />
          <Num l="Pierderi la recoltare, depozitare, transport" unit="%" v={m.pierderi} on={v => setM({ ...m, pierderi: Math.min(80, v) })} />
          <Num l="Cumpărătorul plătește după" unit="luni" v={m.decalaj} on={v => setM({ ...m, decalaj: Math.max(0, Math.min(6, v)) })} />
        </div>
        {(m.raspunsuri.pastoral || m.raspunsuri.incalzire) && <p style={{ ...nota, margin: '8px 0 0' }}>Randamentul folosit e mai mare cu {m.raspunsuri.pastoral ? '60% (stupărit pastoral)' : '40% (solar încălzit)'}: {fmt(Math.round(randamentEfectiv(m)))} {pr}/{u}. E o estimare.</p>}
        {t.unitate === 'ha' && <div style={{ marginTop: 12 }}>
          <AmNuAm val={m.terenPropriu} on={v => setM({ ...m, terenPropriu: v })} da="Terenul e al meu" nu="Plătesc arendă" />
          {!m.terenPropriu && <div style={grid(150)}><Num l="Arendă pe ha pe an" unit="lei" v={m.arendaUnit} on={v => setM({ ...m, arendaUnit: v })} /><LunaSel l="Luna în care plătești arenda" v={m.lunaArenda} on={v => setM({ ...m, lunaArenda: v })} /></div>}
        </div>}
        <div style={{ ...grid(150), marginTop: 12 }}>
          <Num l="Sprijin (subvenții) pe an, dacă știi suma" unit="lei" v={m.sprijinAn} on={v => setM({ ...m, sprijinAn: v })} />
          <LunaSel l="Luna în care îl primești" v={m.lunaSprijin} on={v => setM({ ...m, lunaSprijin: v })} />
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Sprijinul e incert: nu-l punem în scenariul prost. Suma o afli de la APIA sau de la un consultant; platforma nu o estimează.")}</p>
        {m.rod.length > 1 && <div style={{ marginTop: 12 }}>
          <div style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: 6 }}>Cât produce, pe ani (% din producția întreagă)</div>
          <div style={grid(90)}>{m.rod.map((x, i) => <Num key={i} l={`Anul ${i + 1}${i === m.rod.length - 1 ? ' și după' : ''}`} unit="%" v={Math.round(x * 100)} on={v => setM({ ...m, rod: m.rod.map((y, j) => j === i ? Math.max(0, Math.min(100, v)) / 100 : y) })} />)}</div>
        </div>}
      </div>

      <div style={card}>
        <Pas n={3} t="Calendarul lucrărilor: când plătești" />
        <p style={nota}>Costul e pe {u}, pe an. „Pe {pr}” înseamnă că se plătește după cât recoltezi (cules, ambalare). Lucrările se repetă în fiecare an, în luna aleasă.</p>
        {m.ops.map(o => {
          const activ = !o.cheie || m.raspunsuri[o.cheie];
          return (
            <div key={o.id} style={{ ...grid(110), alignItems: 'end', borderTop: '1px solid #f1f5f9', padding: '6px 0', opacity: activ ? 1 : 0.45 }}>
              <label style={{ gridColumn: 'span 2' }}><span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Lucrare {activ ? '' : '(nu se aplică)'}</span><input value={o.nume} onChange={e => setOp(o.id, { nume: e.target.value })} style={inp} /></label>
              <LunaSel l="Luna" v={o.luna} on={v => setOp(o.id, { luna: v })} />
              <Num l={o.perProdus ? `Cost pe ${pr}` : `Cost pe ${u}`} unit="lei" step={o.perProdus ? 0.1 : 1} v={o.cost} on={v => setOp(o.id, { cost: v })} />
              <button type="button" onClick={() => setM({ ...m, ops: m.ops.filter(x => x.id !== o.id) })} style={btnDel} aria-label={`Șterge ${o.nume}`}>Șterge</button>
            </div>
          );
        })}
        <button type="button" onClick={() => setM({ ...m, ops: [...m.ops, { id: 'op' + Date.now(), nume: 'Lucrare nouă', luna: 4, cost: t.unitate === 'mp' ? 1 : 100 }] })} style={btnAdd}>+ Lucrare</button>
        <p style={{ ...nota, margin: '10px 0 0' }}>Pe an: {lei(ops.reduce((a, o) => a + (o.perProdus ? 0 : o.cost * m.unitati), 0))} lucrări pe {u}, plus ce se plătește pe {pr}.{m.raspunsuri.utilaje && ' Cu utilaje proprii, lucrările mecanizate costă circa 45% (doar motorină și reparații; estimare).'}</p>
      </div>

      <div style={card}>
        <Pas n={4} t="Când vinzi și când încasezi" />
        {m.vanzari.map((v, i) => (
          <div key={i} style={{ ...grid(120), alignItems: 'end', padding: '4px 0' }}>
            <LunaSel l="Luna vânzării" v={v.luna} on={x => setM({ ...m, vanzari: m.vanzari.map((y, j) => j === i ? { ...y, luna: x } : y) })} />
            <Num l="Din recoltă" unit="%" v={v.pct} on={x => setM({ ...m, vanzari: m.vanzari.map((y, j) => j === i ? { ...y, pct: x } : y) })} />
            {m.vanzari.length > 1 && <button type="button" onClick={() => setM({ ...m, vanzari: m.vanzari.filter((_, j) => j !== i) })} style={btnDel}>Șterge</button>}
          </div>
        ))}
        <button type="button" onClick={() => setM({ ...m, vanzari: [...m.vanzari, { luna: 11, pct: 10 }] })} style={btnAdd}>+ Lună de vânzare</button>
        <div style={{ marginTop: 14, fontWeight: 700, fontSize: '0.875rem' }}>Un an tip, lună cu lună</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: 3, alignItems: 'end', height: 120, marginTop: 8 }} aria-label="Încasări și plăți pe luni">
          {anReg.map(l => { const pl = l.inputuri + l.arenda + l.personal + l.alte; return (
            <div key={l.luna} style={{ display: 'flex', gap: 1, alignItems: 'flex-end', height: '100%' }} title={`${LUNI_AGRO[l.luna]}: încasezi ${lei(l.venit)}, plătești ${lei(pl)}`}>
              <div style={{ flex: 1, background: '#0f766e', height: `${(l.venit / maxCal) * 100}%`, borderRadius: '3px 3px 0 0' }} />
              <div style={{ flex: 1, background: '#f87171', height: `${(pl / maxCal) * 100}%`, borderRadius: '3px 3px 0 0' }} />
            </div>); })}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(12, minmax(0, 1fr))', gap: 3, fontSize: '0.6875rem', color: '#6b7280', textAlign: 'center', marginTop: 2 }}>{LUNI_AGRO.map(x => <span key={x}>{x}</span>)}</div>
        <p style={{ ...nota, margin: '6px 0 0' }}><span style={{ color: '#0f766e', fontWeight: 700 }}>■</span> încasări <span style={{ color: '#f87171', fontWeight: 700, marginLeft: 8 }}>■</span> plăți (lucrări, arendă, salarii, alte cheltuieli). Lunile fără încasări le plătești din buget sau din credit.</p>
      </div>

      <div style={card}>
        <Pas n={5} t="Vinzi și procesat?" />
        <AmNuAm val={m.procesat.activ} on={v => setM({ ...m, procesat: { ...m.procesat, activ: v } })} da={t.procesare.nume} nu="Vând doar materia primă" />
        {m.procesat.activ && <>
          <div style={grid(150)}>
            <Num l="Din recoltă, procesezi" unit="%" v={m.procesat.pct} on={v => setM({ ...m, procesat: { ...m.procesat, pct: Math.min(100, v) } })} />
            <Num l={`Preț procesat, pe ${pr} de materie primă`} unit="lei" step={0.1} v={m.procesat.pret} on={v => setM({ ...m, procesat: { ...m.procesat, pret: v } })} />
            <Num l={`Cost procesare și ambalaj, pe ${pr}`} unit="lei" step={0.1} v={m.procesat.cost} on={v => setM({ ...m, procesat: { ...m.procesat, cost: v } })} />
          </div>
          <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Produsul procesat se vinde treptat, în 12 luni după recoltă: încasările vin mai rar, dar mai sus. Echipamentul intră în investiție când apeși „Pune totul în Planul financiar” din Pasul 0. Pentru procesare îți trebuie aviz sanitar-veterinar; întreabă la DSVSA.")}</p>
        </>}
      </div>

      <div style={card}>
        <Pas n={6} t="Ce se întâmplă într-un an prost sau bun" />
        <div style={grid(130)}>
          <Num l="An secetos: randament mai mic cu" unit="%" v={m.seceta} on={v => setM({ ...m, seceta: Math.min(90, v) })} />
          <Num l="Preț mic la recoltă: mai mic cu" unit="%" v={m.pretMic} on={v => setM({ ...m, pretMic: Math.min(90, v) })} />
          <Num l="An bun: randament mai mare cu" unit="%" v={m.anBun} on={v => setM({ ...m, anBun: v })} />
        </div>
        <div style={{ ...grid(170), marginTop: 12 }}>
          {sc.map(x => { const p = x.x.profitNet * 12; return (
            <div key={x.t} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px' }}>
              <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{x.t}</div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: 6 }}>{x.d}</div>
              <div style={{ fontWeight: 700, fontSize: '1.0625rem', color: p >= 0 ? '#15803d' : '#b91c1c' }}>{p >= 0 ? 'profit ' : 'pierdere '}{lei(Math.abs(p))}<span style={{ fontWeight: 400, fontSize: '0.75rem', color: '#6b7280' }}> / an</span></div>
              <div style={{ fontSize: '0.75rem', color: '#374151', marginTop: 2 }}>Cel mai jos în cont: {lei(x.x.cashMinim)}</div>
            </div>); })}
        </div>
      </div>

      <div style={card}>
        <Pas n={7} t="Pe ani" />
        <div style={{ overflowX: 'auto' }}>
          <table className="nu-carduri" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', minWidth: 420 }}>
            <thead><tr style={{ textAlign: 'right', color: '#6b7280' }}><th style={{ textAlign: 'left', padding: 4 }}>Anul</th><th style={{ padding: 4 }}>Încasări</th><th style={{ padding: 4 }}>Costuri</th><th style={{ padding: 4 }}>Profit net</th><th style={{ padding: 4 }}>În cont la final</th></tr></thead>
            <tbody>{ani.map(a => (
              <tr key={a.an} style={{ borderTop: '1px solid #f1f5f9', textAlign: 'right' }}>
                <td style={{ textAlign: 'left', padding: 4 }}>{a.an}</td><td style={{ padding: 4 }}>{fmt(Math.round(a.venit + a.sprijin))}</td>
                <td style={{ padding: 4 }}>{fmt(Math.round(a.inputuri + a.arenda + a.personal + a.alte + a.impozit))}</td>
                <td style={{ padding: 4, color: a.profitNet >= 0 ? '#15803d' : '#b91c1c', fontWeight: 600 }}>{fmt(Math.round(a.profitNet))}</td>
                <td style={{ padding: 4, color: a.cashFinal >= 0 ? undefined : '#b91c1c' }}>{fmt(Math.round(a.cashFinal))}</td>
              </tr>))}</tbody>
          </table>
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>Sume în lei. Anul 1 începe în {LUNI_AGRO[m.lunaStart]}, cu prima lucrare. Cel mai jos în cont: <strong>{lei(r.cashMinim)}</strong>, în luna {r.lunaCashMinim + 1}{r.lunaRecuperare != null ? `; investiția se recuperează în circa ${r.lunaRecuperare + 1} luni.` : '; investiția nu se recuperează în 5 ani.'}</p>
      </div>
      <Misiuni n={8} lista={MISIUNI[bazaAgro(m.varianta)]} bife={m.misiuni} set={b => setM({ ...m, misiuni: b })} />
    </div>
  );
}

// ======================= GHID (Pas 0) =======================
export function GhidAgro(p: GhidProps<ModelAgro>) {
  const { m, setM } = p;
  const [aplicat, setAplicat] = React.useState(false);
  const set = (x: Partial<ModelAgro>) => { setAplicat(false); setM({ ...m, ...x }); };
  const t = tplDin(m);
  const gen = devizAgro(m);
  const echipa = agroPersonal(m);
  const pastrat = p.investitie.filter(l => String(l.id).startsWith('nou_')).reduce((a, l) => a + l.valoare, 0);
  const intrebari = INTREBARI_AGRO[m.varianta].filter(q => !(q.id === 'irigatii' && m.cultura !== 'aronia'));
  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}><h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>Ferma ta</h2><p style={{ ...nota, margin: 0 }}>{tx("Alegi ce faci și răspunzi la câteva întrebări; platforma face investiția, calendarul lucrărilor și echipa. Cam 2 minute.")}</p></div>
      <div style={card}><Pas n={1} t="Ce faci" />
        <Alege<VariantaAgro> val={m.varianta} on={v => { setAplicat(false); setM(agroNou(v)); }} opt={grupuriAgro().map(v => ({ v, t: NUME_VARIANTA[v], d: DESCRIERE_VARIANTA[v] }))} />
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Dacă schimbi, calendarul și cifrele pornesc de la zero.")}</p>
      </div>
      <div style={card}><Pas n={2} t="Cultura" />
        <Alege<string> val={m.cultura} on={v => { setAplicat(false); setM(agroNou(m.varianta, v, m.unitati, m.terenPropriu)); }} opt={CULTURI[m.varianta].map(c => ({ v: c.id, t: c.nume }))} />
      </div>
      <div style={card}><Pas n={3} t="Cât de mare" />
        <div style={grid(160)}><Num l={`Câte ${UNITATE_NUME[t.unitate].lung}`} v={m.unitati} on={v => set({ unitati: Math.max(0, v) })} /></div>
        {t.unitate === 'ha' && <div style={{ marginTop: 10 }}><AmNuAm val={m.terenPropriu} on={v => set({ terenPropriu: v })} da="Terenul e al meu" nu="Iau teren în arendă" /></div>}
      </div>
      {intrebari.length > 0 && <div style={card}><Pas n={4} t="Câteva întrebări" />
        <div style={{ display: 'grid', gap: 10 }}>
          {intrebari.map(q => (
            <div key={q.id} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px' }}>
              <div style={{ fontWeight: 600, marginBottom: 2 }}>{tx(q.t)}</div>
              <div style={{ fontSize: '0.8125rem', color: '#4b5563', marginBottom: 8 }}>{tx(q.d)}</div>
              <AmNuAm val={!!m.raspunsuri[q.id]} on={v => set({ raspunsuri: { ...m.raspunsuri, [q.id]: v } })} da="Da" nu="Nu" />
            </div>
          ))}
        </div>
      </div>}
      <div style={card}><Pas n={5} t="Vinzi și procesat?" />
        <AmNuAm val={m.procesat.activ} on={v => set({ procesat: { ...m.procesat, activ: v } })} da={t.procesare.nume} nu="Doar materia primă" />
      </div>
      <RezultatDeviz linii={gen} grupuri={GRUPURI_AGRO} pastrat={pastrat} aplicat={aplicat} echipa={echipa} mergiLa={p.mergiLa}
        onAplica={() => { p.setInvestitie(aplicaDeviz(gen, p.investitie).filter(l => l.id !== 'depozit_chirie')); p.setPersonal(echipa); p.onCompletat(); setAplicat(true); }} />
      <p style={{ ...nota, marginTop: -6 }}>{tx("Banii pentru lucrările din primul an (până la prima recoltă) nu sunt în investiție: îi vezi în Cash-flow, ca sumă minimă în cont.")}</p>
    </div>
  );
}
