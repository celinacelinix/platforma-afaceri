/** @jsxImportSource @/lib/jsx */
'use client';
import { UNITATE, etichete, arePropriu, type DomeniuDash } from '@/lib/domenii';

import React from 'react';
import { fmt } from './shared';
import { Finantare, Verdict, rataLunara } from '@/lib/decizie';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20, marginBottom: 16 };

export type ScenariuRez = { eticheta: string; nota: string; profit: number; rec: number | null; lipsa: number };

type TabId = 'investitie' | 'personal' | 'cheltuieli' | 'meniu' | 'taxe' | 'stocuri' | 'calculator' | 'cashflow';

export function SimulareCard({ rez, personalCost, investitie, v, scenarii, mergi, domeniu = 'restaurant', zileLuna = 26 }: {
  rez: Record<string, unknown>; personalCost: number; investitie: number; v: Verdict; scenarii: ScenariuRez[]; mergi: (t: TabId) => void; domeniu?: DomeniuDash; zileLuna?: number;
}) {
  const U = UNITATE[domeniu];
  const venit = Number(rez.venitLunar) || 0;
  const marfa = Number(rez.consumLunar) || 0;
  const profitOp = Number(rez.profitOperational) || 0;
  const profit = Number(rez.profitNet) || 0;
  const impozit = Math.max(0, profitOp - profit);
  const sprijin = Number(rez.sprijinLunar) || 0;
  const propriu = arePropriu(domeniu);
  const alte = Math.max(0, venit + sprijin - marfa - personalCost - profitOp);
  const czf = Number(rez.clientiZiFinal) || 0;
  const fixe = Number(rez.cheltuieliFixe) || 0, contrib = profitOp + fixe;
  const prag = domeniu === 'restaurant' ? rez.pragRupere as number | null : (czf > 0 && contrib > 0 ? fixe * czf / contrib : rez.pragRupere as number | null);
  const fx = (x: number) => U.per === 'lună' ? (x * zileLuna).toFixed(1).replace('.', ',') : U.per === 'an' ? String(Math.round(x)) : domeniu === 'restaurant' ? String(Math.round(x)) : x.toFixed(1).replace('.', ',');
  const rec = rez.lunaRecuperare as number | null;
  const randuri: { t: string; n: number; semn: '+' | '−'; tab: TabId; pas: string }[] = [
    { t: 'Încasări (fără TVA)', n: venit, semn: '+', tab: 'meniu', pas: 'pasul 4' },
    ...(sprijin > 0 ? [{ t: 'Sprijin (subvenții), incert', n: sprijin, semn: '+' as const, tab: 'meniu' as const, pas: 'pasul 4' }] : []),
    { t: etichete(domeniu).marfa, n: marfa, semn: '−', tab: 'stocuri', pas: 'pasul 6' },
    { t: 'Personal (salarii + contribuții)', n: personalCost, semn: '−', tab: 'personal', pas: 'pasul 2' },
    { t: 'Chirie și alte cheltuieli', n: alte, semn: '−', tab: 'cheltuieli', pas: 'pasul 3' },
    { t: 'Impozit', n: impozit, semn: '−', tab: 'taxe', pas: 'pasul 5' },
  ];
  const bun = profit >= 0;
  const ln: React.CSSProperties = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px 4px', borderTop: '1px solid #f1f5f9' };
  const pasBtn: React.CSSProperties = { border: 0, background: '#f0fdfa', color: '#0f766e', borderRadius: 999, padding: '2px 10px', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit', minHeight: 0, whiteSpace: 'nowrap' };
  return (
    <div style={card}>
      <h2 style={{ fontSize: '1.25rem', margin: '0 0 4px', color: '#0f172a' }}>Simularea generală</h2>
      <p style={{ margin: '0 0 12px', fontSize: '0.875rem', color: '#4b5563', lineHeight: 1.5 }}>
        Aici se adună tot ce ai completat în pașii 1–6, pentru o lună obișnuită (după ce localul s-a umplut). Schimbi o cifră într-un pas și simularea se recalculează.
      </p>
      <div>
        {randuri.map(x => (
          <div key={x.t} style={ln}>
            <span style={{ fontSize: '0.9375rem' }}>{x.t} <button type="button" style={pasBtn} onClick={() => mergi(x.tab)}>{x.pas}</button></span>
            <strong style={{ whiteSpace: 'nowrap', color: x.semn === '+' ? '#0f766e' : '#111827' }}>{x.semn} {lei(x.n)}</strong>
          </div>
        ))}
        <div style={{ ...ln, borderTop: '2px solid #0f172a', background: bun ? '#f0fdf4' : '#fef2f2', borderRadius: 10, padding: '12px 10px', marginTop: 4 }}>
          <span style={{ fontWeight: 700, fontSize: '1rem' }}>{bun ? 'Profit pe lună' : 'Pierdere pe lună'}</span>
          <span style={{ textAlign: 'right' }}>
            <strong style={{ fontSize: '1.375rem', color: bun ? '#15803d' : '#dc2626', whiteSpace: 'nowrap' }}>{lei(Math.abs(profit))}</strong>
            <div style={{ fontSize: '0.75rem', color: '#4b5563' }}>pe an: {bun ? '' : '−'}{lei(Math.abs(profit * 12))}</div>
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginTop: 16 }}>
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Investiția inițială <button type="button" style={pasBtn} onClick={() => mergi('investitie')}>pasul 1</button></div>
          <div style={{ fontWeight: 700, fontSize: '1.0625rem' }}>{lei(investitie)}</div>
        </div>
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Îți recuperezi investiția</div>
          <div style={{ fontWeight: 700, fontSize: '1.0625rem' }}>{rec != null ? `în ${rec} luni` : propriu ? 'nu în primii 5 ani' : 'nu în primii 3 ani'}</div>
        </div>
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Bani în plus față de buget</div>
          <div style={{ fontWeight: 700, fontSize: '1.0625rem', color: v.lipsaRealist > 0 ? '#b45309' : undefined }}>{profit <= 0 ? '–' : v.lipsaRealist > 0 ? lei(v.lipsaRealist) : 'nu ai nevoie'}</div>
          {v.lipsaRealist > 0 && <button type="button" style={{ ...pasBtn, marginTop: 4 }} onClick={() => { mergi('investitie'); setTimeout(() => document.getElementById('finantare')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 120); }}>vezi finanțarea</button>}
        </div>
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{U.plural.charAt(0).toUpperCase() + U.plural.slice(1)} pe {U.per} ca să nu pierzi</div>
          <div style={{ fontWeight: 700, fontSize: '1.0625rem' }}>{prag != null ? `${fx(prag)} (ai ${fx(czf)})` : '–'}</div>
        </div>
      </div>

      <h3 style={{ fontSize: '1rem', margin: '20px 0 4px' }}>Ce se întâmplă în situații diferite</h3>
      <p style={{ margin: '0 0 10px', fontSize: '0.8125rem', color: '#4b5563' }}>Aceleași cifre, dar cu un volum de vânzări mai mic sau mai mare.</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10 }}>
        {scenarii.map(sc => (
          <div key={sc.eticheta} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px' }}>
            <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{sc.eticheta}</div>
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: 6 }}>{sc.nota}</div>
            <div style={{ fontSize: '1.125rem', fontWeight: 700, color: sc.profit >= 0 ? '#15803d' : '#dc2626' }}>
              {sc.profit >= 0 ? 'profit ' : 'pierdere '}{lei(Math.abs(sc.profit))}<span style={{ fontSize: '0.75rem', fontWeight: 400, color: '#6b7280' }}> / lună</span>
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#374151', marginTop: 4 }}>
              Recuperezi investiția: <strong>{sc.rec != null ? `în ${sc.rec} luni` : propriu ? 'nu în 5 ani' : 'nu în 3 ani'}</strong>
            </div>
          </div>
        ))}
      </div>
      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '12px 0 0' }}>Cifrele sunt estimări pe baza datelor tale; nu sunt o garanție.</p>
    </div>
  );
}

function Camp({ label, value, onChange, unit, step }: { label: string; value: number; onChange: (n: number) => void; unit: string; step?: number }) {
  return (
    <label style={{ display: 'block' }}>
      <span style={{ fontSize: '0.8125rem', color: '#374151', display: 'block', marginBottom: 4 }}>{label}</span>
      <div style={{ display: 'flex', alignItems: 'center', border: '1px solid #d1d5db', borderRadius: 10, background: '#fff', paddingRight: 10 }}>
        <input type="number" inputMode="decimal" min={0} step={step ?? 1} value={value}
          onChange={e => onChange(Math.max(0, Number(e.target.value) || 0))}
          style={{ flex: 1, minWidth: 0, border: 0, padding: '10px 12px', fontSize: '1rem', borderRadius: 10, background: 'transparent' }} />
        <span style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{unit}</span>
      </div>
    </label>
  );
}

export function FinantareCard({ f, setF, v, buget, invTot }: { f: Finantare; setF: (f: Finantare) => void; v: Verdict; buget: number; invTot: number }) {
  const rata = rataLunara(f.credit, f.dobanda, f.ani);
  const totalRamb = rata * Math.round(f.ani * 12);
  const total = buget + f.credit + f.alteSurse;
  const recomandat = Math.max(0, v.lipsaPrudent - f.alteSurse);
  const rows: [string, number][] = [['Bani proprii (bugetul tău)', buget], ['Credit bancar', f.credit], [f.numeAlteSurse || 'Alte surse', f.alteSurse]];
  return (
    <div id="finantare" style={{ ...card, scrollMarginTop: 140 }}>
      <h3 style={{ fontSize: '1.0625rem', fontWeight: 600, margin: '0 0 4px' }}>De unde vin banii (finanțare)</h3>
      <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 14px', lineHeight: 1.5 }}>
        Investiția plus primele luni (până vin destui clienți) costă bani. Dacă bugetul tău nu ajunge, aici vezi cât îți lipsește și cât te costă un credit.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 14 }}>
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Lipsă în estimarea de bază</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: v.nivel === 'rosu' || v.lipsaRealist > 0 ? '#dc2626' : '#15803d' }}>{v.nivel === 'rosu' ? 'afacerea pierde lunar' : v.lipsaRealist > 0 ? lei(v.lipsaRealist) : 'nimic'}</div>
        </div>
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Rezervă pentru un prim an slab</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: v.lipsaPrudent > 0 ? '#b45309' : '#15803d' }}>{v.lipsaPrudent > 0 ? lei(v.lipsaPrudent) : 'nimic'}</div>
        </div>
        <div style={{ background: '#f8fafc', borderRadius: 12, padding: '10px 12px' }}>
          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>Cel mai mic sold, cu finanțarea pusă</div>
          <div style={{ fontSize: '1.125rem', fontWeight: 700, color: v.cashMinimFin >= 0 ? '#15803d' : '#dc2626' }}>{lei(v.cashMinimFin)}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
        <Camp label="Credit bancar" unit="lei" value={f.credit} step={1000} onChange={n => setF({ ...f, credit: n })} />
        <Camp label="Dobândă pe an (din oferta băncii)" unit="%" value={f.dobanda} step={0.1} onChange={n => setF({ ...f, dobanda: n })} />
        <Camp label="Durata creditului" unit="ani" value={f.ani} onChange={n => setF({ ...f, ani: Math.max(1, Math.min(15, n)) })} />
        <Camp label="Alte surse (asociați, rude, granturi)" unit="lei" value={f.alteSurse} step={1000} onChange={n => setF({ ...f, alteSurse: n })} />
      </div>
      {v.nivel === 'rosu' && (
        <p style={{ margin: '0 0 12px', fontSize: '0.875rem', color: '#b91c1c', lineHeight: 1.5 }}>Cu cifrele de acum afacerea pierde bani în fiecare lună. Un credit doar ar amâna problema: întâi ajustează prețurile, clienții sau costurile în filele 2–4.</p>
      )}
      {v.nivel !== 'rosu' && recomandat > 0 && recomandat !== f.credit && (
        <button type="button" onClick={() => setF({ ...f, credit: recomandat })}
          style={{ marginTop: 12, padding: '10px 14px', borderRadius: 10, border: '1px solid #0f766e', background: '#fff', color: '#0f766e', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
          Pune creditul recomandat ({lei(recomandat)})
        </button>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', marginTop: 16 }}>
        <tbody>
          {rows.filter(r => r[1] > 0 || r[0].startsWith('Bani')).map(([n, x]) => (
            <tr key={n} style={{ borderTop: '1px solid #f1f5f9' }}>
              <td style={{ padding: '6px 0' }}>{n}</td>
              <td style={{ padding: '6px 0', textAlign: 'right' }}>{lei(x)}</td>
              <td style={{ padding: '6px 0 6px 10px', textAlign: 'right', color: '#6b7280', width: 50 }}>{total > 0 ? `${Math.round((x / total) * 100)}%` : ''}</td>
            </tr>
          ))}
          <tr style={{ borderTop: '2px solid #e5e7eb', fontWeight: 700 }}>
            <td style={{ padding: '6px 0' }}>Total bani disponibili</td><td style={{ padding: '6px 0', textAlign: 'right' }}>{lei(total)}</td><td />
          </tr>
          <tr><td style={{ padding: '2px 0', color: '#6b7280' }}>din care pentru investiție</td><td style={{ textAlign: 'right', color: '#6b7280' }}>{lei(invTot)}</td><td /></tr>
        </tbody>
      </table>

      {f.credit > 0 && (
        <div style={{ marginTop: 12, background: '#f8fafc', borderRadius: 10, padding: '10px 12px', fontSize: '0.875rem', lineHeight: 1.6 }}>
          Rata lunară: <strong>{lei(rata)}</strong> timp de {Math.round(f.ani * 12)} luni. Returnezi în total <strong>{lei(totalRamb)}</strong> (din care dobândă {lei(totalRamb - f.credit)}).<br />
          După rată, îți rămân pe lună: <strong style={{ color: v.profitDupaRata >= 0 ? '#15803d' : '#dc2626' }}>{lei(v.profitDupaRata)}</strong>.
        </div>
      )}
      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '10px 0 0', lineHeight: 1.5 }}>
        Dobânda de {FINANTARE_DOBANDA_TXT} e doar un punct de pornire, nu o ofertă: cere oferta reală de la bancă. Calculul presupune rate egale și scade toată rata din bani (prudent). Pentru granturi și programe de finanțare, verifică ce e deschis acum: se schimbă des.
      </p>
    </div>
  );
}
const FINANTARE_DOBANDA_TXT = '9% pusă implicit';
