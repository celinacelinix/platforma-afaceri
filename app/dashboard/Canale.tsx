/** @jsxImportSource @/lib/jsx */
'use client';

import React from 'react';
import { Canale, LUNI, coeficientiBruti } from '@/lib/canale';
import { fmt } from './shared';

const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 20, marginBottom: 16 };
const titlu: React.CSSProperties = { fontSize: '1rem', fontWeight: 600, margin: '0 0 4px', color: '#111' };
const ajutor: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 14px', lineHeight: 1.5 };
const inp: React.CSSProperties = { width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '1rem', boxSizing: 'border-box' };
const eticheta: React.CSSProperties = { fontSize: '0.8125rem', color: '#374151', display: 'block', marginBottom: 4 };
const grila: React.CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 };
const estimat: React.CSSProperties = { fontSize: '0.6875rem', background: '#fef3c7', color: '#92400e', borderRadius: 4, padding: '1px 6px', marginLeft: 8, fontWeight: 600 };

function Num({ label, value, onChange, step, unit }: { label: string; value: number; onChange: (v: number) => void; step?: number; unit?: string }) {
  return (
    <label style={{ display: 'block' }}>
      <span style={eticheta}>{label}{unit ? ` (${unit})` : ''}</span>
      <input type="number" inputMode="decimal" min={0} step={step ?? 1} value={Number.isFinite(value) ? value : 0}
        onChange={e => onChange(Math.max(0, Number(e.target.value) || 0))} style={inp} />
    </label>
  );
}

export function CanaleCards({ canale, setCanale, clientiZi }: { canale: Canale; setCanale: (c: Canale) => void; clientiZi: number }) {
  const bruti = coeficientiBruti(canale, clientiZi);
  const medie = bruti.reduce((s, x) => s + x, 0) / 12 || 1;
  const maxC = Math.max(...bruti, 1.2);
  const d = canale.delivery;
  const venitDeliv = d.activ ? d.comenzi * d.bon : 0;
  const ramasDeliv = venitDeliv * (1 - (d.comisionPct + d.ambalajePct + d.foodCostPct) / 100);
  const setT = (p: Partial<Canale['terasa']>) => setCanale({ ...canale, terasa: { ...canale.terasa, ...p } });
  const setD = (p: Partial<Canale['delivery']>) => setCanale({ ...canale, delivery: { ...canale.delivery, ...p } });
  return (
    <>
      <div style={card}>
        <h3 style={titlu}>Terasă<span style={estimat}>estimat</span></h3>
        <p style={ajutor}>Dacă ai terasă, în lunile calde vin mai mulți clienți. Pune numărul de locuri și bifează lunile în care e deschisă. Lasă 0 dacă nu ai terasă.</p>
        <div style={grila}>
          <Num label="Locuri pe terasă" value={canale.terasa.locuri} onChange={v => setT({ locuri: v })} />
          <Num label="Clienți pe loc, pe zi" value={canale.terasa.rotatie} step={0.1} onChange={v => setT({ rotatie: v })} />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          {LUNI.map((l, i) => {
            const on = canale.terasa.luni.includes(i);
            return (
              <button key={l} type="button" onClick={() => setT({ luni: on ? canale.terasa.luni.filter(x => x !== i) : [...canale.terasa.luni, i] })}
                style={{ padding: '6px 10px', borderRadius: 8, border: `1px solid ${on ? '#0f766e' : '#d1d5db'}`, background: on ? '#0f766e' : '#fff', color: on ? '#fff' : '#374151', fontSize: '0.8125rem', cursor: 'pointer' }}>{l}</button>
            );
          })}
        </div>
        {canale.terasa.locuri > 0 && (
          <div style={{ fontSize: '0.8125rem', color: '#374151', marginTop: 10, background: '#f9fafb', borderRadius: 8, padding: '8px 12px' }}>
            Terasa aduce în plus circa <strong>{Math.round(canale.terasa.locuri * canale.terasa.rotatie)} clienți pe zi</strong> în lunile selectate.
          </div>
        )}
      </div>

      <div style={card}>
        <h3 style={titlu}>Livrări (Glovo, Bolt Food, Wolt)<span style={estimat}>estimat</span></h3>
        <p style={ajutor}>Comenzile livrate aduc venit în plus, dar platforma ține un comision mare. Aici vezi cât rămâne efectiv.</p>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, fontSize: '0.9375rem' }}>
          <input type="checkbox" checked={d.activ} onChange={e => setD({ activ: e.target.checked })} style={{ width: 18, height: 18 }} />
          Livrez și prin platforme
        </label>
        {d.activ && (
          <>
            <div style={grila}>
              <Num label="Comenzi pe lună" value={d.comenzi} onChange={v => setD({ comenzi: v })} />
              <Num label="Valoarea medie a unei comenzi" unit="lei" value={d.bon} onChange={v => setD({ bon: v })} />
              <Num label="Comision platformă" unit="%" value={d.comisionPct} onChange={v => setD({ comisionPct: v })} />
              <Num label="Ambalaje" unit="%" value={d.ambalajePct} onChange={v => setD({ ambalajePct: v })} />
              <Num label="Costul mâncării" unit="%" value={d.foodCostPct} onChange={v => setD({ foodCostPct: v })} />
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#374151', marginTop: 10, background: '#f9fafb', borderRadius: 8, padding: '8px 12px' }}>
              Livrările încasează <strong>{fmt(venitDeliv)} lei</strong> pe lună. După comision, ambalaje și marfă (calculate pe valoarea comenzilor) rămân circa <strong>{fmt(ramasDeliv)} lei</strong>, înainte de personal și alte cheltuieli. Comisionul de 28% e o valoare orientativă; verifică contractul cu platforma.
            </div>
          </>
        )}
      </div>

      <div style={card}>
        <h3 style={titlu}>Cum variază clienții în an<span style={estimat}>estimat</span></h3>
        <p style={ajutor}>1,00 înseamnă o lună obișnuită; 0,80 înseamnă cu 20% mai puțini clienți. Valorile sunt orientative, pune-le pe ale tale. Media pe an rămâne cea de mai sus, aici se schimbă doar împărțirea pe luni.</p>
        <label style={{ display: 'block', maxWidth: 260, marginBottom: 12 }}>
          <span style={eticheta}>Luna în care deschizi</span>
          <select value={canale.lunaStart} onChange={e => setCanale({ ...canale, lunaStart: Number(e.target.value) })} style={inp}>
            {LUNI.map((l, i) => <option key={l} value={i}>{l}</option>)}
          </select>
        </label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          {LUNI.map((l, i) => {
            const teras = canale.terasa.locuri > 0 && canale.terasa.luni.includes(i);
            return (
              <div key={l} style={{ background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 12, padding: '8px 12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8125rem' }}>
                  <span style={{ fontWeight: 600 }}>{l}{teras ? ' · terasă' : ''}</span>
                  <span style={{ color: '#0f766e', fontWeight: 700 }}>{canale.sezon[i].toFixed(2).replace('.', ',')}×</span>
                </div>
                <input type="range" min={0.5} max={1.5} step={0.05} value={canale.sezon[i]}
                  onChange={e => { const n = [...canale.sezon]; n[i] = Number(e.target.value); setCanale({ ...canale, sezon: n }); }}
                  style={{ width: '100%', accentColor: '#0f766e', marginTop: 6 }} aria-label={`Sezon ${l}`} />
              </div>
            );
          })}
        </div>
        <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 8 }}>
          Cu terasă și sezon, media pe an iese {medie.toFixed(2).replace('.', ',')} față de sala singură.
        </div>
      </div>
    </>
  );
}
