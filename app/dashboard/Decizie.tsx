'use client';

import React from 'react';
import { fmt } from './shared';
import { Finantare, Verdict, rataLunara } from '@/lib/decizie';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 20, marginBottom: 16 };
const CUL = { verde: ['#f0fdf4', '#86efac', '#166534'], galben: ['#fffbeb', '#fcd34d', '#92400e'], rosu: ['#fef2f2', '#fca5a5', '#b91c1c'] } as const;

export type ScenariuRez = { eticheta: string; nota: string; profit: number; rec: number | null; lipsa: number };

export function DecizieCard({ v, scenarii, onFinantare, finantat }: { v: Verdict; scenarii: ScenariuRez[]; onFinantare?: () => void; finantat: number }) {
  const c = CUL[v.nivel];
  return (
    <div style={{ ...card, background: c[0], borderColor: c[1] }}>
      <div style={{ fontSize: '0.75rem', fontWeight: 700, color: c[2], letterSpacing: '0.05em' }}>MERITĂ SĂ INVESTEȘTI?</div>
      <h2 style={{ fontSize: '1.375rem', margin: '4px 0 6px', color: c[2] }}>{v.titlu}</h2>
      <p style={{ margin: '0 0 12px', fontSize: '0.9375rem', lineHeight: 1.6, color: '#111' }}>{v.scurt}</p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 10, margin: '0 0 14px' }}>
        {scenarii.map(s => (
          <div key={s.eticheta} style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px' }}>
            <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{s.eticheta}</div>
            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: 6 }}>{s.nota}</div>
            <div style={{ fontSize: '1.125rem', fontWeight: 700, color: s.profit >= 0 ? '#15803d' : '#dc2626' }}>
              {s.profit >= 0 ? '+' : '−'}{lei(Math.abs(s.profit))}<span style={{ fontSize: '0.75rem', fontWeight: 400, color: '#6b7280' }}> / lună</span>
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#374151', marginTop: 4, lineHeight: 1.5 }}>
              Recuperezi investiția: <strong>{s.rec != null ? `în ${s.rec} luni` : 'nu în 3 ani'}</strong><br />
              Bani în plus necesari: <strong>{s.profit <= 0 ? 'pierde lunar' : s.lipsa > 0 ? lei(s.lipsa) : 'nu'}</strong>
            </div>
          </div>
        ))}
      </div>

      <div style={{ fontSize: '0.875rem', lineHeight: 1.6 }}>
        <strong>De ce:</strong>
        <ul style={{ margin: '4px 0 10px', paddingLeft: 18 }}>{v.motive.map(m => <li key={m}>{m}</li>)}</ul>
        {v.conditii.length > 0 && <>
          <strong>Ce trebuie să rezolvi:</strong>
          <ul style={{ margin: '4px 0 10px', paddingLeft: 18 }}>{v.conditii.map(m => <li key={m}>{m}</li>)}</ul>
        </>}
      </div>
      {v.nivel !== 'rosu' && (v.lipsaRealist > 0 || v.lipsaPrudent > 0) && onFinantare && (
        <button type="button" onClick={onFinantare} style={{ padding: '10px 16px', borderRadius: 10, border: 0, background: '#0f766e', color: '#fff', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.9375rem' }}>
          {finantat > 0 ? 'Vezi finanțarea' : 'Calculează de unde iei banii în plus →'}
        </button>
      )}
      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '10px 0 0' }}>
        Verdictul folosește reguli ale platformei (profit, rezistență la 32% mai puțini clienți, recuperare în 2 ani, bani suficienți). Nu e o garanție; cifrele sunt estimări.
      </p>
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
        Investiția plus primele luni (până se umple localul) costă bani. Dacă bugetul tău nu ajunge, aici vezi cât îți lipsește și cât te costă un credit.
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
