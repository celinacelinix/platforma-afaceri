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


import { ACCENT, CashPoint, buildState, fmt } from './shared';
import { AIGenerator } from './AIGenerator';
import { Card } from './Widgets';
import { MissionCard } from './Scenariu';
import { cf, ch7, t } from './styles';


export function Chapter9({ 
  rez, buget, state, missionStatus, onConfirmMission
}: { 
  rez: Record<string, unknown>; buget: number; state?: any; 
  missionStatus: Record<string, string>; onConfirmMission: (k: string, v: number) => void;
}) {
  const [luniExit, setLuniExit] = useState<number>(6);
  const [recupPct, setRecupPct] = useState<Record<string, number>>({});

  const serieCash = (rez.serieCash as CashPoint[]) || [];
  const punctCash = serieCash.find(p => p.luna === luniExit && !p.preDeschidere) || serieCash[serieCash.length - 1];
  const cashRamas = punctCash ? punctCash.cash : 0;
  
  // Capital consumat (până atunci) = Buget inițial - Cash rămas
  const investitPanaAtunci = buget - cashRamas;
  
  // Active (din buget) - aproximativ 70% este investiție în active (echipamente/amenajare) cf. buildState
  const liniiInv = (state?.investitie as { nume: string; valoare: number }[] | undefined) || [];
  const investitii = liniiInv.length > 0 ? liniiInv : [{ nume: 'Echipamente și amenajare', valoare: buget * 0.7 }];
  const totalInvestitie = investitii.reduce((s, i) => s + (Number(i.valoare) || 0), 0);

  const sumaRecuperabila = investitii.reduce((acc, inv) => {
    const pct = recupPct[inv.nume] ?? 40;
    return acc + (inv.valoare * pct) / 100;
  }, 0);

  const pierdereNeta = investitPanaAtunci - sumaRecuperabila;

  return (
    <div style={ch7.wrap}>
      <section style={ch7.panelFull}>
        <h2 style={ch7.panelTitle}>Risc și exit (Dacă te oprești)</h2>

        {/* Switcher luni */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
          {[4, 6, 12].map(luni => (
            <button
              key={luni}
              onClick={() => setLuniExit(luni)}
              style={{
                padding: '6px 16px',
                borderRadius: 8,
                border: luniExit === luni ? `2px solid ${ACCENT}` : '1px solid #e5e7eb',
                backgroundColor: luniExit === luni ? '#f0fdf4' : '#fff',
                color: luniExit === luni ? ACCENT : '#374151',
                fontWeight: luniExit === luni ? 600 : 500,
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontFamily: 'inherit'
              }}
            >
              La {luni} luni
            </button>
          ))}
        </div>

        {/* Grid de rezultate */}
        <div style={ch7.cards}>
          <Card label="Capital consumat (până atunci)" value={`${fmt(investitPanaAtunci)} lei`} />
          <Card label="Recuperabil din active" value={`${fmt(sumaRecuperabila)} lei`} accent />
          <Card label="Pierdere netă estimată" value={`${fmt(pierdereNeta)} lei`} />
        </div>

        {/* Tabel Active */}
        <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111', marginTop: 32, marginBottom: 12 }}>
          Active și recuperare
        </h3>
        <MissionCard 
          fieldKey="cost_echipament" 
          status={missionStatus.cost_echipament as any} 
          value={Math.round(totalInvestitie)} 
          onConfirm={(v) => onConfirmMission('cost_echipament', v)} 
        />
        <div style={{ marginTop: 16 }} />
        <div style={t.tableWrap}>
          <table style={t.table}>
            <thead>
              <tr>
                <th style={t.thLeft}>Element investiție</th>
                <th style={t.thRight}>Valoare (lei)</th>
                <th style={t.thRight}>% Recuperare</th>
                <th style={t.thRight}>Recuperabil (lei)</th>
              </tr>
            </thead>
            <tbody>
              {investitii.map((inv, idx) => {
                const pct = recupPct[inv.nume] ?? 40;
                const rec = (inv.valoare * pct) / 100;
                return (
                  <tr key={idx} style={t.tr}>
                    <td style={t.tdLeft}>{inv.nume}</td>
                    <td style={t.tdRight}>{fmt(inv.valoare)}</td>
                    <td style={t.tdRight}>
                      <input 
                        type="number" 
                        value={pct} 
                        onChange={e => setRecupPct({...recupPct, [inv.nume]: Number(e.target.value)})}
                        style={t.inputNum} 
                        min={0} max={100} 
                      />
                      <span style={{ fontSize: '0.75rem', color: '#9ca3af', marginLeft: 2 }}>%</span>
                    </td>
                    <td style={t.tdRight}>{fmt(rec)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 8, fontStyle: 'italic' }}>
          * Procentele de recuperare sunt estimări. Verifică pe piața second-hand.
        </p>

        {/* Secțiune "Dacă te oprești" */}
        <div style={{ marginTop: 32, padding: 20, backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 12 }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: '#111', marginBottom: 16 }}>Dacă te oprești (Pași exit)</h3>
          <ul style={{ fontSize: '0.875rem', color: '#374151', paddingLeft: 20, lineHeight: 1.6, margin: 0 }}>
            <li><strong>Preaviz contract chirie:</strong> De obicei 1-3 luni (verifică clauzele contractuale). Costul cu chiria va continua în această perioadă.</li>
            <li><strong>Cost lichidare personal:</strong> Estimat la 1-2 salarii compensatorii / angajat (dacă este cazul).</li>
            <li><strong>Pași legali:</strong> Suspendare firmă &rarr; Radiere &rarr; Protejare bunuri personale.</li>
          </ul>
        </div>
      </section>
      
      <div style={{ marginTop: 24 }}>
        <AIGenerator chapterId={9} chapterTitle="Risc și exit" state={state} rez={rez} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Scenariu Switcher
// ---------------------------------------------------------------------------

