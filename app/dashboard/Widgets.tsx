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


import { ACCENT, CashPoint } from './shared';
import { SensitivitateSection } from './Sensitivitate';
import { sl } from './styles';


export function Slider({ id, label, min, max, step, value, unit, onChange }: {
  id: string; label: string;
  type?: 'text' | 'textarea' | 'number'; min: number; max: number;
  step: number; value: number; unit: string; onChange: (v: number) => void;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div style={sl.sliderBlock}>
      <div style={sl.sliderHeader}>
        <span style={sl.sliderLabel}>{label}</span>
        <span style={sl.sliderValue}>{value.toLocaleString('ro-RO')} {unit}</span>
      </div>
      <div style={sl.trackWrap}>
        <div style={sl.trackRail} />
        <div style={{ ...sl.trackFill, width: `${pct}%` }} />
        <input id={id} type="range" min={min} max={max} step={step} value={value}
          onChange={e => onChange(Number(e.target.value))}
          className="custom-slider" style={sl.rangeInput} />
      </div>
      <div style={sl.trackEnds}>
        <span>{min.toLocaleString('ro-RO')}</span>
        <span>{max.toLocaleString('ro-RO')}</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------

export function Card({ label, value, accent }: { label: string;
  type?: 'text' | 'textarea' | 'number'; value: string; accent?: boolean }) {
  return (
    <div style={{ ...sl.card, ...(accent ? sl.cardAccent : {}) }}>
      <p style={sl.cardLabel}>{label}</p>
      <p style={{ ...sl.cardValue, ...(accent ? sl.cardValueAccent : {}) }}>{value}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Alert
// ---------------------------------------------------------------------------

export const NIVEL_STYLE: Record<string, React.CSSProperties> = {
  danger:  { backgroundColor: '#fef2f2', borderColor: '#fecaca', color: '#b91c1c' },
  warning: { backgroundColor: '#fffbeb', borderColor: '#fde68a', color: '#92400e' },
  success: { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0', color: '#166534' },
  info:    { backgroundColor: '#f8fafc', borderColor: '#e2e8f0', color: '#475569' },
};

export function Alert({ id, nivel, mesaj }: { id: string; nivel: string; mesaj: string }) {
  const st = NIVEL_STYLE[nivel] || NIVEL_STYLE.info;
  return (
    <div style={{ ...sl.alert, ...st }}>
      <span style={sl.alertDot} />
      <span>{mesaj}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CashFlowChart
// ---------------------------------------------------------------------------

export function barColor(entry: CashPoint): string {
  if (entry.preDeschidere) return '#B4B2A9';
  if (entry.cash < 0)      return '#E24B4A';
  return ACCENT;
}

export function fmtY(v: number) {
  const abs = Math.abs(v);
  if (abs >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000)     return `${(v / 1_000).toFixed(0)}k`;
  return String(Math.round(v));
}

export function CustomTooltip({ active, payload }: { active?: boolean; payload?: { payload: CashPoint }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div style={{ backgroundColor: '#fff', borderRadius: 8, padding: '8px 12px',
      boxShadow: '0 2px 10px rgba(0,0,0,0.12)', border: '1px solid #e5e7eb', fontSize: '0.8125rem' }}>
      <p style={{ fontWeight: 600, marginBottom: 2 }}>
        {d.luna < 0 ? `Pre-deschidere (luna ${d.luna})` : `Luna ${d.luna}`}
      </p>
      <p style={{ color: d.cash < 0 ? '#E24B4A' : ACCENT }}>
        {Math.round(d.cash).toLocaleString('ro-RO')} lei
      </p>
    </div>
  );
}

export function CashFlowChart({ serie, titlu }: { serie: CashPoint[]; titlu?: string }) {
  return (
    <div style={{...sl.chartPanel, position: 'relative' }}>
      <p style={sl.chartTitle}>{titlu ?? 'Bani în cont, lună cu lună'}</p>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={serie} margin={{ top: 4, right: 4, left: 0, bottom: 0 }} barCategoryGap="15%">
          <XAxis dataKey="luna" ticks={[0, 6, 12, 18, 24, 30, 36]}
            tickFormatter={v => v === 0 ? 'deschidere' : `L${v}`}
            tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={fmtY} tick={{ fontSize: 11, fill: '#9ca3af' }}
            axisLine={false} tickLine={false} width={48} />
          <ReferenceLine y={0} stroke="#e5e7eb" strokeWidth={1} />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0,0,0,0.04)' }} />
          <Bar dataKey="cash" radius={[3, 3, 0, 0]}>
            {serie.map((entry, i) => <Cell key={i} fill={barColor(entry)} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p style={sl.chartLegend}>Roșu = cash negativ.&nbsp; Gri = perioada înainte de deschidere.</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// SensitivitateSection
// ---------------------------------------------------------------------------

