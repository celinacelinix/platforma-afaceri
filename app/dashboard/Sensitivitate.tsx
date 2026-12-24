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


import { StocuriTable } from './Tables';
import { barColor } from './Widgets';
import { sens } from './styles';


export const SENS_VAR_LABELS: Record<string, string> = {
  pret_mediu:    'Preț mediu vânzare',
  clienti_zi:    'Număr de clienți (volum)',
  cost_mediu:    'Cost mediu marfă',
  cost_personal: 'Cost personal',
  chirie:        'Chirie',
  pierderi_pct:  'Pierderi / perisabilitate',
};

export type SensRow = {
  variabila: string;
  impactPlus: number;
  impactMinus: number;
  impactMax: number;
  eticheta: 'critic' | 'mare' | 'mic';
};

export const ETICHETA_CFG: Record<string, { label: string;
  type?: 'text' | 'textarea' | 'number'; bg: string; color: string; barColor: string }> = {
  critic: { label: 'CRITIC',  bg: '#fef2f2', color: '#b91c1c', barColor: '#E24B4A' },
  mare:   { label: 'MARE',    bg: '#fffbeb', color: '#92400e', barColor: '#f59e0b' },
  mic:    { label: 'MIC',     bg: '#f3f4f6', color: '#6b7280', barColor: '#d1d5db' },
};

export function SensitivitateSection({ rows }: { rows: SensRow[] }) {
  if (!rows || rows.length === 0) return null;

  const maxImpact = Math.max(...rows.map(r => r.impactMax), 1);
  const primaVar  = SENS_VAR_LABELS[rows[0].variabila] ?? rows[0].variabila;

  return (
    <div style={sens.wrap}>
      <p style={sens.title}>Analiză de sensibilitate</p>
      <p style={sens.subtitle}>
        Impact asupra profitului net la variație de ±10% pe fiecare factor cheie.
        Ordonat descrescător după amplitudine.
      </p>

      <div style={sens.tableWrap}>
        {rows.map(row => {
          const cfg   = ETICHETA_CFG[row.eticheta] ?? ETICHETA_CFG.mic;
          const barW  = (row.impactMax / maxImpact) * 100;
          const label = SENS_VAR_LABELS[row.variabila] ?? row.variabila;
          const signPlus  = row.impactPlus >= 0 ? '+' : '';
          const signMinus = row.impactMinus >= 0 ? '+' : '';

          return (
            <div key={row.variabila} style={sens.row}>
              {/* Nume variabilă */}
              <div style={sens.nameCell}>
                <span style={sens.varName}>{label}</span>
              </div>

              {/* Bară proporțională */}
              <div style={sens.barCell}>
                <div style={sens.barRail}>
                  <div style={{
                    ...sens.barFill,
                    width: `${barW}%`,
                    backgroundColor: cfg.barColor,
                  }} />
                </div>
              </div>

              {/* ±X% impact */}
              <div style={sens.impactCell}>
                <span style={{ ...sens.impactText, color: cfg.color }}>
                  {signPlus}{row.impactPlus.toFixed(1)}% / {signMinus}{row.impactMinus.toFixed(1)}%
                </span>
              </div>

              {/* Etichetă */}
              <div style={sens.labelCell}>
                <span style={{
                  ...sens.badge,
                  backgroundColor: cfg.bg,
                  color: cfg.color,
                }}>
                  {cfg.label}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <p style={sens.conclusion}>
        💡 Afacerea depinde cel mai mult de <strong>{primaVar}</strong>.
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// StocuriTable
// ---------------------------------------------------------------------------

