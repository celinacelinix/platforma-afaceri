/** @jsxImportSource @/lib/jsx */
'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useState, useMemo, Suspense, useEffect, useRef, useCallback } from 'react';
import {
  BarChart, Bar, Cell, XAxis, YAxis, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import engine from '@/engine/src/engine.js';
import verdict from '@/engine/src/verdict.js';
import config from '@/engine/configs/restaurant.test.json';
import Capitol, { FieldDef } from '../components/Capitol';
import Capitol2Ghidat from '../components/Capitol2Ghidat';

import {
  asambleazaCapitol1, asambleazaCapitol2, asambleazaCapitol3,
  asambleazaCapitol4, asambleazaCapitol5, asambleazaCapitol8, asambleazaCapitol10
} from '../../lib/asambleazaPlan';
import { createClient } from '@/lib/supabase';


import { ACCENT } from './shared';
import { SensRow } from './Sensitivitate';


export function ScenariuSwitcher({
  value,
  onChange,
}: {
  value: 'pesimist' | 'realist' | 'optimist';
  onChange: (v: 'pesimist' | 'realist' | 'optimist') => void;
}) {
  const options = [
    { id: 'pesimist', label: 'Pesimist' },
    { id: 'realist', label: 'Realist' },
    { id: 'optimist', label: 'Optimist' },
  ] as const;
  
  return (
    <div style={{ display: 'flex', backgroundColor: '#f3f4f6', padding: 4, borderRadius: 8, gap: 4 }} className="scenariu-switcher">
      {options.map(opt => (
        <button
          key={opt.id}
          onClick={() => onChange(opt.id)}
          style={{
            padding: '6px 12px',
            fontSize: '0.8125rem',
            fontWeight: 600,
            borderRadius: 6,
            border: 'none',
            cursor: 'pointer',
            backgroundColor: value === opt.id ? ACCENT : 'transparent',
            color: value === opt.id ? '#fff' : '#4b5563',
            transition: 'all 0.15s ease',
            fontFamily: 'inherit',
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Missions / Confidence Bar
// ---------------------------------------------------------------------------

export const MISSIONS_DEF = {
  pret_mediu: { title: 'Preț mediu', instruction: 'Verifică prețurile concurenței din zonă pentru produse similare.', unit: 'lei' },
  clienti_zi: { title: 'Clienți pe zi', instruction: 'Numără trecătorii sau clienții competiției într-o zi de vârf și una slabă.', unit: 'clienți' },
  chirie: { title: 'Chirie lunară', instruction: 'Contactează 3 agenții imobiliare pentru spații similare în zonă.', unit: 'lei' },
  salarii: { title: 'Salariu mediu brut', instruction: 'Verifică ofertele de angajare actuale pe platformele de joburi.', unit: 'lei' },
  cost_echipament: { title: 'Investiție / Echipament', instruction: 'Cere 2 oferte reale de la furnizori de echipamente.', unit: 'lei' },
};

export function ConfidenceBar({ missionStatus, sensibilitate }: { missionStatus: Record<string, string>, sensibilitate: SensRow[] }) {
  const keys = Object.keys(MISSIONS_DEF);
  const verifiedCount = keys.filter(k => missionStatus[k] === 'verificat').length;
  const pct = (verifiedCount / keys.length) * 100;
  
  let label = "Estimare orientativă";
  let color = "#ef4444";
  if (pct >= 80) { label = "Fundamentată"; color = "#22c55e"; }
  else if (pct >= 50) { label = "Parțial validată"; color = "#eab308"; }
  else if (pct >= 25) { label = "Estimare îmbunătățită"; color = "#f97316"; }

  const sortedKeys = [...keys].sort((a, b) => {
    const impactA = sensibilitate.find(s => s.variabila === a)?.impactMax || 0;
    const impactB = sensibilitate.find(s => s.variabila === b)?.impactMax || 0;
    return impactB - impactA;
  });

  return (
    <div style={{ backgroundColor: '#fff', borderBottom: '1px solid #e5e7eb', padding: '12px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111' }}>Încredere date: {pct.toFixed(0)}%</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, padding: '2px 8px', borderRadius: 999, backgroundColor: color + '20', color: color }}>
            {label}
          </span>
        </div>
        <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>Verifică misiunile (ordinea impactului)</span>
      </div>
      <div style={{ height: 6, backgroundColor: '#f3f4f6', borderRadius: 999, overflow: 'hidden', maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ height: '100%', backgroundColor: color, width: `${pct}%`, transition: 'all 0.5s ease' }} />
      </div>
      <div className="missions-wrapper" style={{ display: 'flex', gap: 12, overflowX: 'auto', padding: '12px 0 4px', maxWidth: 1200, margin: '0 auto', scrollbarWidth: 'none' }}>
        {sortedKeys.map(k => {
          const isVerified = missionStatus[k] === 'verificat';
          return (
            <div key={k} style={{ 
              flexShrink: 0, padding: '6px 12px', borderRadius: 8, border: `1px solid ${isVerified ? '#bbf7d0' : '#e5e7eb'}`,
              backgroundColor: isVerified ? '#f0fdf4' : '#f9fafb', display: 'flex', alignItems: 'center', gap: 6,
              opacity: isVerified ? 0.7 : 1
            }}>
              <span style={{ fontSize: '0.75rem', color: isVerified ? '#166534' : '#374151', fontWeight: 500 }}>
                {isVerified ? '✓ ' : '○ '}{MISSIONS_DEF[k as keyof typeof MISSIONS_DEF].title}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function MissionCard({
  fieldKey, status, value, onConfirm
}: {
  fieldKey: keyof typeof MISSIONS_DEF, status: 'estimat'|'verificat', value: number, onConfirm: (v: number) => void
}) {
  const def = MISSIONS_DEF[fieldKey];
  const [localVal, setLocalVal] = useState(value);
  
  useEffect(() => { setLocalVal(value); }, [value]);

  if (status === 'verificat') {
    return (
      <div style={{ marginTop: 8, padding: '8px 12px', backgroundColor: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ color: '#166534', fontSize: '1.25rem', lineHeight: 1 }}>✓</span>
        <span style={{ fontSize: '0.8125rem', color: '#166534', fontWeight: 500 }}>Sursă: Verificat pe teren ({localVal} {def.unit})</span>
      </div>
    );
  }

  return (
    <div style={{ marginTop: 8, padding: 16, backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <span style={{ fontSize: '1rem' }}>🎯</span>
        <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#92400e' }}>Misiune: {def.title}</span>
      </div>
      <p style={{ fontSize: '0.75rem', color: '#92400e', marginBottom: 12, lineHeight: 1.4 }}>{def.instruction}</p>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input 
          type="number" 
          value={localVal || ''} 
          onChange={e => setLocalVal(Number(e.target.value))}
          style={{ width: 80, padding: '4px 8px', borderRadius: 4, border: '1px solid #d1d5db', fontSize: '0.8125rem' }}
        />
        <span style={{ fontSize: '0.75rem', color: '#92400e' }}>{def.unit}</span>
        <button 
          onClick={() => onConfirm(localVal)}
          style={{ marginLeft: 'auto', backgroundColor: '#92400e', color: 'white', border: 'none', padding: '4px 12px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
        >
          Confirmă
        </button>
        <button 
          onClick={() => onConfirm(value)}
          style={{ backgroundColor: 'transparent', color: '#92400e', border: '1px solid #92400e', padding: '4px 12px', borderRadius: 4, fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
        >
          Lasă estimarea
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DashboardInner (main layout shell)
// ---------------------------------------------------------------------------

