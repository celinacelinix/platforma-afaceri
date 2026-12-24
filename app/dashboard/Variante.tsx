/** @jsxImportSource @/lib/jsx */
'use client';

import React, { useState } from 'react';
import { fmt } from './shared';
import type { Varianta } from '@/lib/variante';
import { PRET_LOC_EXTRA } from '@/lib/variante';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;

export function VarianteBar({ variante, locuri, blocata, onSalveaza, onDeschide, onInapoi, onPornesteDeAici, sugestieTitlu }: {
  variante: Varianta[]; locuri: number; blocata: Varianta | null;
  onSalveaza: (titlu: string) => Promise<string | null>; onDeschide: (v: Varianta) => void;
  onInapoi: () => void; onPornesteDeAici: () => void; sugestieTitlu: string;
}) {
  const [deschis, setDeschis] = useState(false);
  const [titlu, setTitlu] = useState('');
  const [eroare, setEroare] = useState<string | null>(null);
  const [lucru, setLucru] = useState(false);
  const plin = variante.length >= locuri;

  if (blocata) {
    return (
      <div className="variante-bar" style={{ background: '#fff7ed', border: '1px solid #fdba74', borderRadius: 14, padding: '12px 14px', margin: '0 0 14px' }}>
        <div style={{ fontWeight: 700, color: '#9a3412' }}>🔒 Vezi varianta salvată „{blocata.titlu}”</div>
        <div style={{ fontSize: '0.8125rem', color: '#7c2d12', margin: '2px 0 10px' }}>
          Salvată la {new Date(blocata.creat_la).toLocaleString('ro-RO', { dateStyle: 'medium', timeStyle: 'short' })}. Cifrele sunt blocate și nu se pot modifica.
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="permis" onClick={onInapoi} style={btn(false)}>← Înapoi la varianta de lucru</button>
          <button type="button" className="permis" onClick={onPornesteDeAici} style={btn(true)}>Lucrează pornind de la ea</button>
        </div>
      </div>
    );
  }

  return (
    <div className="variante-bar" style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: 14, padding: '10px 14px', margin: '0 0 14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ fontSize: '0.875rem' }}>
          <strong>Variante salvate: {variante.length} din {locuri}</strong>
          <span style={{ color: '#6b7280' }}> · lucrezi acum pe varianta de lucru (se salvează singură)</span>
        </div>
        <button type="button" className="permis" onClick={() => { setDeschis(!deschis); setTitlu(sugestieTitlu); setEroare(null); }} disabled={plin}
          style={{ ...btn(true), opacity: plin ? 0.5 : 1, cursor: plin ? 'default' : 'pointer' }}>
          💾 Salvează ca variantă
        </button>
      </div>
      {variante.length > 0 && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
          {variante.map((v, i) => (
            <button key={v.id} type="button" className="permis" onClick={() => onDeschide(v)} title="Deschide varianta (blocată)"
              style={{ border: '1px solid #e5e7eb', background: '#f8fafc', borderRadius: 10, padding: '6px 10px', cursor: 'pointer', fontFamily: 'inherit', textAlign: 'left', minHeight: 0 }}>
              <div style={{ fontSize: '0.8125rem', fontWeight: 600 }}>🔒 {i + 1}. {v.titlu}</div>
              <div style={{ fontSize: '0.6875rem', color: v.rezumat?.profit >= 0 ? '#15803d' : '#b91c1c' }}>{v.rezumat ? `${v.rezumat.profit >= 0 ? 'profit' : 'pierdere'} ${lei(Math.abs(v.rezumat.profit))}/lună` : ''}</div>
            </button>
          ))}
        </div>
      )}
      {plin && <div style={{ fontSize: '0.75rem', color: '#92400e', marginTop: 6 }}>Ai folosit toate locurile. Un loc în plus costă {String(PRET_LOC_EXTRA).replace('.', ',')} lei (plata nu e încă activă).</div>}
      {deschis && !plin && (
        <div style={{ marginTop: 10, background: '#f0fdfa', borderRadius: 10, padding: 10 }}>
          <label style={{ fontSize: '0.8125rem', display: 'block', marginBottom: 4 }}>Numele variantei (ca să o recunoști)</label>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input value={titlu} onChange={e => setTitlu(e.target.value)} maxLength={80} placeholder="ex. Restaurant cu 5 angajați"
              style={{ flex: '1 1 220px', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 10, fontSize: '1rem' }} />
            <button type="button" className="permis" disabled={lucru || !titlu.trim()} style={btn(true)}
              onClick={async () => { setLucru(true); const e = await onSalveaza(titlu.trim()); setLucru(false); if (e) setEroare(e); else setDeschis(false); }}>
              {lucru ? 'Se salvează…' : 'Salvează'}
            </button>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: 6 }}>Varianta salvată rămâne blocată: o poți deschide oricând, dar nu o mai poți modifica. Folosește un loc din {locuri}.</div>
          {eroare && <div style={{ fontSize: '0.8125rem', color: '#b91c1c', marginTop: 6 }}>{eroare}</div>}
        </div>
      )}
    </div>
  );
}

function btn(primar: boolean): React.CSSProperties {
  return { padding: '8px 14px', borderRadius: 10, border: primar ? 0 : '1px solid #d1d5db', background: primar ? '#0f766e' : '#fff', color: primar ? '#fff' : '#374151', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem', minHeight: 0 };
}
