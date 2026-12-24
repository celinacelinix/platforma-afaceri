/** @jsxImportSource @/lib/jsx */
'use client';

import React, { useEffect, useState } from 'react';

const TERMENI: [string, string][] = [
  ['Investiție inițială', 'Banii cheltuiți o singură dată, înainte să deschizi: amenajare, echipamente, mobilier, acte.'],
  ['Capital de lucru', 'Banii care îți rămân după investiție, ca să plătești salarii, chirie și marfă până când încasările acoperă cheltuielile.'],
  ['Încasări (venit)', 'Banii primiți de la clienți. În simulare sunt fără TVA, pentru că TVA-ul îl dai statului.'],
  ['Profit', 'Ce rămâne din încasări după toate cheltuielile și impozit.'],
  ['Prag de rentabilitate', 'Numărul de clienți pe zi de la care nu mai pierzi bani.'],
  ['Recuperarea investiției', 'După câte luni profitul adunat acoperă banii investiți la început.'],
  ['Cost marfă', 'Cât te costă ingredientele și băuturile, ca procent din prețul de vânzare.'],
  ['TVA', 'Taxa adăugată la preț, încasată de la clienți și plătită statului. Nu e banul tău.'],
];

export function Ghid({ pas0 = 'Localul tău', capitolActiv, completate, total, mergi, deschidePdf }: {
  pas0?: string; capitolActiv: number; completate: number; total: number; mergi: (n: number) => void; deschidePdf: () => void;
}) {
  const [inchis, setInchis] = useState(false);
  useEffect(() => { try { setInchis(localStorage.getItem('ghid_inchis') === '1'); } catch { /* */ } }, []);
  const inchide = (v: boolean) => { setInchis(v); try { localStorage.setItem('ghid_inchis', v ? '1' : '0'); } catch { /* */ } };

  const pasActiv = capitolActiv === 0 ? 1 : capitolActiv === 7 ? 2 : completate < total ? 3 : 4;
  const pasi = [
    { n: 1, t: pas0, d: 'Câteva întrebări scurte: se generează investiția și echipa.', act: () => mergi(0), btn: 'Începe' },
    { n: 2, t: 'Planul financiar', d: 'Ajustezi investiția, echipa, cheltuielile și prețurile. Vezi imediat dacă iese profit.', act: () => mergi(7), btn: 'Deschide' },
    { n: 3, t: 'Descrierea afacerii', d: `Răspunzi la întrebări simple; textul se scrie singur. Completate: ${completate} din ${total}.`, act: () => mergi(2), btn: 'Continuă' },
    { n: 4, t: 'Planul în PDF', d: 'Vezi planul complet și îl salvezi ca PDF, gata de prezentat.', act: deschidePdf, btn: 'Vezi planul' },
  ];

  if (inchis) {
    return (
      <button type="button" onClick={() => inchide(false)}
        style={{ margin: '0 0 12px', border: '1px solid #e5e7eb', background: '#fff', borderRadius: 999, padding: '6px 14px', fontSize: '0.8125rem', color: '#0f766e', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
        ? Cum folosesc platforma
      </button>
    );
  }
  return (
    <div style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 16, margin: '0 0 16px', boxShadow: '0 1px 3px rgba(15,23,42,0.05)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <strong style={{ fontSize: '1rem' }}>Cum folosești platforma, în 4 pași</strong>
        <button type="button" onClick={() => inchide(true)} style={{ border: 0, background: 'none', color: '#6b7280', cursor: 'pointer', fontSize: '0.8125rem', fontFamily: 'inherit' }}>Ascunde</button>
      </div>
      <div className="ghid-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginTop: 10 }}>
        {pasi.map(p => {
          const activ = p.n === pasActiv;
          return (
            <div key={p.n} className="ghid-pas" style={{ border: `1px solid ${activ ? '#0f766e' : '#e5e7eb'}`, background: activ ? '#f0fdfa' : '#fff', borderRadius: 12, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0f766e' }}>PASUL {p.n}<span className="ghid-aici">{activ ? ' · ești aici' : ''}</span></div>
              <div style={{ fontWeight: 600 }}>{p.t}</div>
              <div className="ghid-d" style={{ fontSize: '0.8125rem', color: '#4b5563', lineHeight: 1.45, flex: 1 }}>{p.d}</div>
              <button type="button" onClick={p.act}
                style={{ alignSelf: 'flex-start', border: 0, background: activ ? '#0f766e' : '#f1f5f9', color: activ ? '#fff' : '#0f172a', borderRadius: 8, padding: '6px 12px', fontWeight: 600, fontSize: '0.8125rem', cursor: 'pointer', fontFamily: 'inherit' }}>
                {p.btn} →
              </button>
            </div>
          );
        })}
      </div>
      <details style={{ marginTop: 10 }}>
        <summary style={{ cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600, color: '#0f766e' }}>Cuvinte pe care le întâlnești (explicate simplu)</summary>
        <dl style={{ margin: '8px 0 0', display: 'grid', gap: 6, fontSize: '0.8125rem', lineHeight: 1.45 }}>
          {TERMENI.map(([t, d]) => <div key={t}><dt style={{ fontWeight: 600, display: 'inline' }}>{t}: </dt><dd style={{ display: 'inline', margin: 0, color: '#374151' }}>{d}</dd></div>)}
        </dl>
      </details>
    </div>
  );
}
