/** @jsxImportSource @/lib/jsx */
'use client';

import { tx } from '@/lib/continut';
import React from 'react';
import { fmt, MenuItem } from './shared';
import { Slider } from './Widgets';
import { MissionCard } from './Scenariu';
import { Canale, LUNI, coeficientiBruti, livrari } from '@/lib/canale';
import type { ProdusMeniu, Program } from '@/lib/financiar';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 16 };
const nota: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 };
const est: React.CSSProperties = { fontSize: '0.6875rem', background: '#fef3c7', color: '#92400e', borderRadius: 4, padding: '1px 6px', marginLeft: 8, fontWeight: 600, verticalAlign: 'middle' };
const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 10, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };

export function Pas({ n, t }: { n: number; t: string }) {
  return (
    <h3 style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 6px', fontSize: '1.0625rem' }}>
      <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#0f766e', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem', flex: '0 0 28px' }}>{n}</span>
      {tx(t)}
    </h3>
  );
}

export function AmNuAm({ val, on, da = 'Am', nu = 'Nu am' }: { val: boolean; on: (v: boolean) => void; da?: string; nu?: string }) {
  const b = (activ: boolean): React.CSSProperties => ({ flex: 1, padding: '10px 14px', borderRadius: 10, border: `1px solid ${activ ? '#0f766e' : '#d1d5db'}`, background: activ ? '#0f766e' : '#fff', color: activ ? '#fff' : '#374151', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9375rem' });
  return (
    <div style={{ display: 'flex', gap: 8, maxWidth: 320, margin: '4px 0 12px' }} role="group">
      <button type="button" style={b(val)} onClick={() => on(true)} aria-pressed={val}>{tx(da)}</button>
      <button type="button" style={b(!val)} onClick={() => on(false)} aria-pressed={!val}>{tx(nu)}</button>
    </div>
  );
}

export function Num({ l, v, on, unit, step }: { l: string; v: number; on: (n: number) => void; unit?: string; step?: number }) {
  return (
    <label style={{ display: 'block' }}>
      <span style={{ fontSize: '0.8125rem', color: '#374151', display: 'block', marginBottom: 4 }}>{tx(l)}{unit ? ` (${unit})` : ''}</span>
      <input type="number" min={0} step={step ?? 1} inputMode="decimal" value={Number.isFinite(v) ? v : 0} onChange={e => on(Math.max(0, Number(e.target.value) || 0))} style={inp} />
    </label>
  );
}

// Trei coloane: pe zi / saptamana / luna
export function ZiSaptLuna({ rows, zileSapt, zileLuna }: { rows: { t: string; zi: number; bold?: boolean; cul?: string }[]; zileSapt: number; zileLuna: number }) {
  const th: React.CSSProperties = { textAlign: 'right', padding: '6px', fontSize: '0.75rem', color: '#6b7280', fontWeight: 600 };
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9375rem', minWidth: 300 }} className="nu-carduri">
        <thead><tr><th style={{ ...th, textAlign: 'left' }} /><th style={th}>Pe zi</th><th style={th}>Pe săptămână</th><th style={th}>Pe lună</th></tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.t} style={{ borderTop: r.bold ? '2px solid #e5e7eb' : '1px solid #f1f5f9', fontWeight: r.bold ? 700 : 400, color: r.cul }}>
              <td style={{ padding: '8px 6px' }}>{r.t}</td>
              <td style={{ padding: '8px 6px', textAlign: 'right', whiteSpace: 'nowrap' }}>{lei(r.zi)}</td>
              <td style={{ padding: '8px 6px', textAlign: 'right', whiteSpace: 'nowrap' }}>{lei(r.zi * zileSapt)}</td>
              <td style={{ padding: '8px 6px', textAlign: 'right', whiteSpace: 'nowrap' }}>{lei(r.zi * zileLuna)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const NIVELE = [
  { id: 'slaba', t: 'Slabă', v: 0.8, bg: '#fee2e2', c: '#b91c1c' },
  { id: 'normala', t: 'Normală', v: 1, bg: '#f1f5f9', c: '#334155' },
  { id: 'buna', t: 'Bună', v: 1.15, bg: '#dcfce7', c: '#166534' },
];
export const nivelDin = (x: number) => (x < 0.92 ? NIVELE[0] : x > 1.07 ? NIVELE[2] : NIVELE[1]);
const PRESETURI: { t: string; s: number[] }[] = [
  { t: 'La fel tot anul', s: Array(12).fill(1) },
  { t: 'Merge mai bine vara', s: [0.8, 0.8, 1, 1, 1.15, 1.15, 1.15, 1.15, 1, 1, 0.8, 1] },
  { t: 'Merge mai bine iarna', s: [1.15, 1.15, 1, 1, 0.8, 0.8, 0.8, 0.8, 1, 1, 1.15, 1.15] },
  { t: 'Zonă de birouri (vara și sărbătorile mai slab)', s: [0.8, 1, 1, 1, 1, 1, 0.8, 0.8, 1, 1, 1, 0.8] },
];

const MISIUNI_LISTA = [
  { id: 'numara', t: 'Numără clienții la un concurent', d: 'Stai o oră la prânz și o oră seara lângă un local asemănător. Numără câți intră. Repetă într-o zi de weekend.' },
  { id: 'preturi', t: 'Notează prețurile la 3 concurenți', d: 'Fă poze la meniuri. Compară felul principal, desertul și o băutură cu prețurile tale.' },
  { id: 'intreaba', t: 'Întreabă 10 oameni din zonă', d: 'Cât ar plăti pe un prânz, cât de des ar veni și ce le lipsește în zonă.' },
  { id: 'sezon', t: 'Află cum merge zona vara și iarna', d: 'Întreabă proprietarul spațiului sau localurile vecine care sunt lunile slabe.' },
  { id: 'livrari', t: 'Verifică comisionul la platformele de livrare', d: 'Cere oferta de la cel puțin o platformă (comision, costuri de pornire).' },
];

export function VenituriTab(p: {
  rez: Record<string, unknown>; clientiZi: number; setClientiZi: (v: number) => void;
  program: Program; zileLuna: number; locuri: number;
  produse: ProdusMeniu[]; meniu: MenuItem[];
  canale: Canale; setCanale: (c: Canale) => void;
  missionStatus: Record<string, string>; onConfirmMission: (k: string, v: number) => void;
  meniuTabele: React.ReactNode; rampa: React.ReactNode; cotaTva: number; platitorTva: boolean; maxClienti?: number; mergiLocal?: () => void;
}) {
  const { rez, canale: c, setCanale } = p;
  const pretMediu = Number((rez.meniu as { pretMediu?: number })?.pretMediu) || 0;
  const pragMotor = rez.pragRupere as number | null;
  const zileSapt = p.program.zile;
  const zileLuna = p.zileLuna;
  const venitNet = Number(rez.venitLunar) || 0;
  const fixe = Number(rez.cheltuieliFixe) || 0;
  const contrib = (Number(rez.profitOperational) || 0) + fixe;
  // Pragul motorului nu stie de venitul din livrari: il scadem (livrarile acopera o parte din costuri)
  const lvBrut = c.delivery.activ ? c.delivery.comenzi * c.delivery.bon : 0;
  const lvNetVenit = p.platitorTva && p.cotaTva > 0 ? lvBrut / (1 + p.cotaTva / 100) : lvBrut;
  const marjaClLuna = pragMotor ? fixe / pragMotor : 0; // contributia unui client/zi, pe luna
  const prag = pragMotor != null && marjaClLuna > 0 ? Math.max(0, pragMotor - lvNetVenit / marjaClLuna) : pragMotor;
  const czf = Number(rez.clientiZiFinal) || p.clientiZi; // media pe an, cu terasa

  // --- Mancare vs bar, din cosuri si produse ---
  const pm = new Map(p.produse.map(x => [x.id, x]));
  let tot = 0, bar = 0;
  for (const m of p.meniu) {
    const w = (Number(m.mix_pct) || 0) / 100;
    tot += w * (Number(m.pret) || 0);
    const ps = (m.compo || []).map(id => pm.get(id)).filter(Boolean) as ProdusMeniu[];
    bar += w * ps.filter(x => x.cat === 'bt').reduce((a, x) => a + (Number(x.pret) || 0), 0);
  }
  const pondBar = tot > 0 ? bar / tot : 0;
  const bonBar = pretMediu * pondBar;
  const bonMancare = pretMediu - bonBar;

  // --- Weekend separat ---
  const wk = c.weekend ?? { activ: false, lucru: 0, wk: 0 };
  const zileWk = Math.min(2, zileSapt);
  const zileLucru = Math.max(0, zileSapt - zileWk);
  const setWk = (x: Partial<NonNullable<Canale['weekend']>>) => {
    const n = { ...wk, ...x };
    setCanale({ ...c, weekend: n });
    if (n.activ && zileSapt > 0) p.setClientiZi(Math.round((n.lucru * zileLucru + n.wk * zileWk) / zileSapt));
  };

  // --- Luni ---
  const bruti = coeficientiBruti(c, p.clientiZi);
  const medie = bruti.reduce((a, x) => a + x, 0) / 12 || 1;
  const luni = LUNI.map((l, i) => {
    const f = bruti[i] / medie;
    const cl = p.clientiZi * bruti[i];
    return { l, i, cl, incasari: cl * pretMediu * zileLuna, profit: contrib * f - fixe, sub: prag != null && cl < prag };
  });
  const setSezon = (s: number[]) => setCanale({ ...c, sezon: s });
  const cicleaza = (i: number) => {
    const cur = nivelDin(c.sezon[i]);
    const next = NIVELE[(NIVELE.indexOf(cur) + 1) % 3];
    const s = [...c.sezon]; s[i] = next.v; setSezon(s);
  };

  // --- Terasa ---
  const tAct = c.terasaActiva !== false && c.terasa.locuri > 0 ? true : !!c.terasaActiva;
  const clT = tAct ? c.terasa.locuri * c.terasa.rotatie : 0;
  const lunaT = clT * pretMediu * zileLuna;
  const setT = (x: Partial<Canale['terasa']>) => setCanale({ ...c, terasa: { ...c.terasa, ...x } });

  // --- Livrari ---
  const d = c.delivery;
  const lv = livrari(c, p.cotaTva, p.platitorTva);
  const ramas = d.activ ? d.comenzi * d.bon * (1 - (d.comisionPct + d.ambalajePct + d.foodCostPct) / 100) : 0;

  const pctPrag = prag && czf > 0 ? Math.min(100, (prag / czf) * 100) : 0;
  const peste = prag != null ? czf - prag : 0;
  const mis = c.misiuni ?? {};

  return (
    <div>
      {/* 1. Minimul */}
      <div style={{ ...card, borderColor: '#99f6e4', background: '#f0fdfa' }}>
        <Pas n={1} t="Cât trebuie să vinzi ca să nu pierzi bani" />
        <p style={nota}>{tx("Calculat din cheltuielile puse în pașii 1–3 (personal, chirie și celelalte) și din prețurile tale. Sub acest nivel, luna se închide pe minus.")}</p>
        {prag != null ? (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 12 }}>
              {[['Clienți pe zi', `${Math.ceil(prag)}`], ['Vânzări pe zi', lei(prag * pretMediu)], ['Pe săptămână', lei(prag * pretMediu * zileSapt)], ['Pe lună', lei(prag * pretMediu * zileLuna)]].map(([a, b]) => (
                <div key={a} style={{ background: '#fff', borderRadius: 12, padding: '10px 12px', border: '1px solid #e5e7eb' }}>
                  <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{a}</div>
                  <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{b}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize: '0.875rem', marginBottom: 6 }}>
              Tu ai estimat <strong>{Math.round(czf)} clienți pe zi</strong>{Math.round(czf) !== Math.round(p.clientiZi) ? ' (media pe an, cu terasa și lunile slabe)' : ''}{lvBrut > 0 ? ', plus livrările' : ''}:{' '}
              {peste >= 0
                ? <span style={{ color: '#15803d', fontWeight: 600 }}>cu {Math.round(peste)} peste minim ({Math.round((peste / czf) * 100)}% rezervă).</span>
                : <span style={{ color: '#b91c1c', fontWeight: 600 }}>cu {Math.round(-peste)} sub minim. Așa pierzi bani în fiecare lună.</span>}
            </div>
            <div style={{ position: 'relative', height: 14, background: '#dcfce7', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ position: 'absolute', inset: 0, width: `${pctPrag}%`, background: '#fecaca' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.6875rem', color: '#6b7280', marginTop: 3 }}>
              <span>0</span><span>roșu = clienți necesari doar ca să acoperi costurile</span><span>{Math.round(czf)}</span>
            </div>
            <p style={{ ...nota, margin: '10px 0 0' }}>Sumele sunt încasări cu TVA, adică ce intră în casa de marcat. Zile lucrate: {zileSapt} pe săptămână, {zileLuna} pe lună.</p>
          </>
        ) : <p style={nota}>{tx("Cu prețurile actuale, fiecare client aduce mai puțin decât costă marfa lui, așa că niciun număr de clienți nu acoperă cheltuielile. Verifică prețurile și costurile din pasul 3 de mai jos.")}</p>}
      </div>

      {/* 2. Estimarea ta */}
      <div style={card}>
        <Pas n={2} t="Câți clienți estimezi și cât lasă fiecare" />
        <p style={nota}>{tx("Un client = o persoană care cumpără la tine. Pornește de la valoarea propusă și ajusteaz-o după ce faci misiunile de la final.")}</p>
        <AmNuAm val={!!wk.activ} on={v => setWk(v ? { activ: true, lucru: wk.lucru || Math.round(p.clientiZi * 0.85), wk: wk.wk || Math.round(p.clientiZi * 1.4) } : { activ: false })} da="Separat: zile de lucru / weekend" nu="O medie pe zi" />
        {wk.activ ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
            <Num l={`Clienți într-o zi de lucru (${zileLucru} zile)`} v={wk.lucru} on={n => setWk({ lucru: n })} />
            <Num l={`Clienți într-o zi de weekend (${zileWk} zile)`} v={wk.wk} on={n => setWk({ wk: n })} />
            <div style={{ alignSelf: 'end', background: '#f8fafc', borderRadius: 10, padding: '10px 12px', fontSize: '0.875rem' }}>Media pe zi: <strong>{Math.round(p.clientiZi)} clienți</strong></div>
          </div>
        ) : (
          <Slider id="clienti-zi" label="Clienți pe zi (o zi obișnuită)" min={5} max={400} step={5} value={p.clientiZi} unit="clienți" onChange={p.setClientiZi} />
        )}
        {p.locuri > 0 && (
          <div style={{ margin: '10px 0 12px', background: p.maxClienti && czf > p.maxClienti ? '#fef2f2' : '#f8fafc', borderRadius: 12, padding: '10px 12px', fontSize: '0.875rem', lineHeight: 1.5 }}>
            <strong>Cât încape localul:</strong> {p.locuri} locuri în sală{c.terasaActiva !== false && c.terasa.locuri > 0 ? ` + ${c.terasa.locuri} pe terasă` : ''}, deci cel mult circa <strong>{p.maxClienti ?? '–'} clienți pe zi</strong>. Fiecare loc se ocupă acum de {(p.clientiZi / p.locuri).toFixed(1).replace('.', ',')} ori pe zi.
            {p.maxClienti && czf > p.maxClienti ? <span style={{ color: '#b91c1c' }}> Estimarea ta e peste ce încape localul.</span> : null}
            {p.mergiLocal && <> <button type="button" onClick={p.mergiLocal} style={{ border: 0, background: 'none', color: '#0f766e', fontWeight: 600, cursor: 'pointer', padding: 0, fontFamily: 'inherit', minHeight: 0 }}>Schimbă locurile →</button></>}
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, margin: '6px 0 12px' }}>
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Bon mediu</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{lei(pretMediu)}</div></div>
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>din care mâncare</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{lei(bonMancare)}</div></div>
          <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}><div style={{ fontSize: '0.75rem', color: '#6b7280' }}>din care bar (băuturi)</div><div style={{ fontWeight: 700, fontSize: '1.125rem' }}>{lei(bonBar)} <span style={{ fontSize: '0.75rem', fontWeight: 400, color: '#6b7280' }}>({Math.round(pondBar * 100)}%)</span></div></div>
        </div>
        <ZiSaptLuna zileSapt={zileSapt} zileLuna={zileLuna} rows={[
          { t: 'Mâncare', zi: p.clientiZi * bonMancare },
          { t: 'Bar', zi: p.clientiZi * bonBar },
          { t: 'Total încasări (cu TVA)', zi: p.clientiZi * pretMediu, bold: true },
          ...(prag != null ? [{ t: 'Minimul ca să nu pierzi', zi: prag * pretMediu, cul: '#6b7280' }] : []),
        ]} />
        <p style={{ ...nota, margin: '8px 0 0' }}>Împărțirea mâncare / bar vine din coșurile de la pasul 3. {pondBar === 0 ? 'Coșurile tale nu au băuturi separate, de aceea barul apare 0.' : ''}</p>
        <div style={{ marginTop: 10 }}><MissionCard fieldKey="clienti_zi" status={p.missionStatus.clienti_zi as never} value={p.clientiZi} onConfirm={v => p.onConfirmMission('clienti_zi', v)} /></div>
      </div>

      {/* 3. Meniul */}
      <div style={card}>
        <Pas n={3} t="Ce vinzi și la ce preț" />
        <p style={nota}>{tx("Schimbă prețul de vânzare și costul fiecărui produs. Coșurile arată ce cumpără de obicei un client; din ele iese bonul mediu.")}</p>
        {p.meniuTabele}
        <div style={{ marginTop: 10 }}><MissionCard fieldKey="pret_mediu" status={p.missionStatus.pret_mediu as never} value={Math.round(pretMediu)} onConfirm={v => p.onConfirmMission('pret_mediu', v)} /></div>
      </div>

      {/* 4. Luni */}
      <div style={card}>
        <Pas n={4} t="Lunile mai slabe și mai bune" />
        <p style={nota}>Apasă pe o lună ca să o schimbi între <strong>slabă</strong> (−20% clienți), <strong>normală</strong> și <strong>bună</strong> (+15%). Sau alege un model gata făcut.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
          {PRESETURI.map(x => (
            <button key={x.t} type="button" onClick={() => setSezon([...x.s])}
              style={{ padding: '6px 12px', borderRadius: 999, border: '1px solid #d1d5db', background: '#fff', fontSize: '0.8125rem', cursor: 'pointer', fontFamily: 'inherit' }}>{x.t}</button>
          ))}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }} className="luni-grid">
          {LUNI.map((l, i) => {
            const n = nivelDin(c.sezon[i]);
            return (
              <button key={l} type="button" onClick={() => cicleaza(i)} aria-label={`${l}: ${n.t}`}
                style={{ padding: '8px 2px', borderRadius: 10, border: '1px solid #e5e7eb', background: n.bg, color: n.c, cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>
                <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{l}</div>
                <div style={{ fontSize: '0.6875rem' }}>{n.t}</div>
              </button>
            );
          })}
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, margin: '12px 0', fontSize: '0.875rem' }}>
          Deschizi în luna
          <select value={c.lunaStart} onChange={e => setCanale({ ...c, lunaStart: Number(e.target.value) })} style={{ ...inp, width: 'auto', padding: '6px 10px' }}>
            {LUNI.map((l, i) => <option key={l} value={i}>{l}</option>)}
          </select>
        </label>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', minWidth: 420 }} className="nu-carduri">
            <thead><tr style={{ color: '#6b7280', textAlign: 'right' }}><th style={{ textAlign: 'left', padding: 6 }}>Luna</th><th style={{ padding: 6 }}>Clienți/zi</th><th style={{ padding: 6 }}>Încasări (cu TVA)</th><th style={{ padding: 6 }}>Rezultat*</th></tr></thead>
            <tbody>
              {luni.map(x => (
                <tr key={x.l} style={{ borderTop: '1px solid #f1f5f9', textAlign: 'right' }}>
                  <td style={{ textAlign: 'left', padding: 6, fontWeight: 600 }}>{x.l}{c.terasa.luni.includes(x.i) && tAct ? <span style={{ fontWeight: 400, color: '#0f766e' }}> · terasă</span> : null}</td>
                  <td style={{ padding: 6, color: x.sub ? '#b91c1c' : undefined }}>{Math.round(x.cl)}{x.sub ? ' (sub minim)' : ''}</td>
                  <td style={{ padding: 6 }}>{fmt(Math.round(x.incasari))}</td>
                  <td style={{ padding: 6, fontWeight: 700, color: x.profit >= 0 ? '#15803d' : '#dc2626' }}>{x.profit >= 0 ? '+' : ''}{fmt(Math.round(x.profit))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p style={{ ...nota, margin: '8px 0 0' }}>* Profit sau pierdere înainte de impozit, într-o lună cu localul deja umplut. Totalul pe an: <strong>{lei(luni.reduce((a, x) => a + x.profit, 0))}</strong>. {luni.filter(x => x.profit < 0).length > 0 ? `Luni pe minus: ${luni.filter(x => x.profit < 0).map(x => x.l).join(', ')}; pune bani deoparte pentru ele.` : ''}</p>
        <details style={{ marginTop: 8 }}>
          <summary style={{ cursor: 'pointer', fontSize: '0.8125rem', color: '#0f766e', fontWeight: 600 }}>Avansat: procente exacte pe lună</summary>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 8, marginTop: 8 }}>
            {LUNI.map((l, i) => (
              <label key={l} style={{ fontSize: '0.8125rem' }}>{l}: <strong>{Math.round((c.sezon[i] - 1) * 100)}%</strong>
                <input type="range" min={0.5} max={1.5} step={0.05} value={c.sezon[i]} onChange={e => { const s = [...c.sezon]; s[i] = Number(e.target.value); setSezon(s); }} style={{ width: '100%', accentColor: '#0f766e' }} />
              </label>
            ))}
          </div>
        </details>
      </div>

      {/* 5. Terasa */}
      <div style={card}>
        <Pas n={5} t="Terasă" />
        <p style={nota}>{tx("O terasă aduce clienți în plus în lunile calde.")}</p>
        <AmNuAm val={tAct} on={v => setCanale({ ...c, terasaActiva: v, terasa: { ...c.terasa, locuri: v ? (c.terasa.locuri || 20) : c.terasa.locuri } })} />
        {tAct && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
              <Num l="Locuri pe terasă" v={c.terasa.locuri} on={n => setT({ locuri: n })} />
              <Num l="Clienți pe loc, pe zi" v={c.terasa.rotatie} step={0.1} on={n => setT({ rotatie: n })} />
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#374151', margin: '12px 0 6px' }}>Lunile în care e deschisă:</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: 6 }} className="luni-grid">
              {LUNI.map((l, i) => {
                const on = c.terasa.luni.includes(i);
                return <button key={l} type="button" onClick={() => setT({ luni: on ? c.terasa.luni.filter(x => x !== i) : [...c.terasa.luni, i] })}
                  style={{ padding: '8px 2px', borderRadius: 10, border: `1px solid ${on ? '#0f766e' : '#e5e7eb'}`, background: on ? '#0f766e' : '#fff', color: on ? '#fff' : '#374151', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>{l}</button>;
              })}
            </div>
            <div style={{ marginTop: 12, background: '#f0fdfa', borderRadius: 12, padding: '10px 12px', fontSize: '0.875rem', lineHeight: 1.6 }}>
              În plus, în lunile cu terasă: <strong>{Math.round(clT)} clienți pe zi</strong>, adică circa <strong>{lei(lunaT)}</strong> încasări pe lună.
              Pe tot anul ({c.terasa.luni.length} luni): <strong>{lei(lunaT * c.terasa.luni.length)}</strong>.
            </div>
            <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Nu uita: terasa cere de obicei aviz și taxă la primărie, plus mobilier (îl poți calcula în pasul 2, Personal → Capacitatea localului).")}</p>
          </>
        )}
      </div>

      {/* 6. Livrari */}
      <div style={card}>
        <Pas n={6} t="Livrări (Glovo, Bolt Food, Wolt)" />
        <p style={nota}>{tx("Comenzile livrate aduc venit în plus, dar platforma ține un comision mare.")}</p>
        <AmNuAm val={d.activ} on={v => setCanale({ ...c, delivery: { ...d, activ: v } })} da="Livrez" nu="Nu livrez" />
        {d.activ && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
              <Num l="Comenzi pe lună" v={d.comenzi} on={n => setCanale({ ...c, delivery: { ...d, comenzi: n } })} />
              <Num l="Valoarea unei comenzi" unit="lei" v={d.bon} on={n => setCanale({ ...c, delivery: { ...d, bon: n } })} />
              <Num l="Comision platformă" unit="%" v={d.comisionPct} on={n => setCanale({ ...c, delivery: { ...d, comisionPct: n } })} />
              <Num l="Ambalaje" unit="%" v={d.ambalajePct} on={n => setCanale({ ...c, delivery: { ...d, ambalajePct: n } })} />
              <Num l="Costul mâncării" unit="%" v={d.foodCostPct} on={n => setCanale({ ...c, delivery: { ...d, foodCostPct: n } })} />
            </div>
            <ZiSaptLuna zileSapt={zileSapt} zileLuna={zileLuna} rows={[
              { t: 'Încasări din livrări', zi: (d.comenzi * d.bon) / Math.max(1, zileLuna) },
              { t: 'Îți rămân după comision, ambalaje și marfă', zi: ramas / Math.max(1, zileLuna), bold: true },
            ]} />
            <p style={{ ...nota, margin: '8px 0 0' }}>Comision 28%, ambalaje 4% și marfă 30% sunt valori de pornire, nu oferte; verifică contractul cu platforma. Costul total intră automat în cheltuieli ({lei(lv.cost)} pe lună).</p>
          </>
        )}
      </div>

      {/* 7. Umplere */}
      <div style={card}>
        <Pas n={7} t="Cât durează până se umple localul" />
        {p.rampa}
      </div>

      {/* 8. Misiuni */}
      <div style={card}>
        <Pas n={8} t="Misiuni: verifică cifrele pe teren" />
        <p style={nota}>{tx("Cifrele de mai sus sunt estimări. Câteva ore de verificat pe teren le fac mult mai sigure. Bifează ce ai făcut; cifrele confirmate le pui în pașii 2 și 3.")}</p>
        <div style={{ display: 'grid', gap: 8 }}>
          {MISIUNI_LISTA.map(m => (
            <label key={m.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px', background: mis[m.id] ? '#f0fdf4' : '#fff', cursor: 'pointer' }}>
              <input type="checkbox" checked={!!mis[m.id]} onChange={e => setCanale({ ...c, misiuni: { ...mis, [m.id]: e.target.checked } })} style={{ width: 20, height: 20, marginTop: 2, accentColor: '#0f766e' }} />
              <span><strong style={{ fontSize: '0.9375rem' }}>{m.t}</strong><br /><span style={{ fontSize: '0.8125rem', color: '#4b5563' }}>{m.d}</span></span>
            </label>
          ))}
        </div>
        <p style={{ ...nota, margin: '10px 0 0' }}>Făcute: <strong>{MISIUNI_LISTA.filter(m => mis[m.id]).length} din {MISIUNI_LISTA.length}</strong>.<span style={est}>estimat până le faci</span></p>
      </div>
      <p style={{ fontSize: '0.75rem', color: '#6b7280' }}>Venitul lunar din simulare (fără TVA): {lei(venitNet)}.</p>
    </div>
  );
}
