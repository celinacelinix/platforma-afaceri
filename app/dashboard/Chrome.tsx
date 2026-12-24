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


import { ACCENT, CHAPTERS, ChapterStatus, fmt } from './shared';
import { lay } from './styles';


export function StatusDot({ status }: { status: ChapterStatus }) {
  const colors: Record<ChapterStatus, string> = {
    green:  '#22c55e',
    yellow: '#f59e0b',
    gray:   '#d1d5db',
  };
  return (
    <span style={{
      display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
      backgroundColor: colors[status], flexShrink: 0,
    }} />
  );
}

// ---------------------------------------------------------------------------
// KPI Bar (fixed top)
// ---------------------------------------------------------------------------

export function KpiBar({
  venitLunar, profitNet, pragRupere, cashMinim
}: {
  venitLunar: number; profitNet: number; pragRupere: number | null; cashMinim: number;
  
}) {
  return (
    <div style={lay.kpiBar} className="kpi-bar-container">
      <div style={lay.kpiInner} className="kpi-inner">
        <KpiCell label="Venit lunar"   value={`${fmt(venitLunar)} lei`}  />
        <KpiCell label="Profit net"    value={`${fmt(profitNet)} lei`}   accent={profitNet > 0}   />
        <KpiCell label="Prag rupere"   value={pragRupere !== null ? `${pragRupere} cl/zi` : 'imposibil'}   />
        <KpiCell label="Cash minim"    value={`${fmt(cashMinim)} lei`}     />
      </div>
    </div>
  );
}

export function KpiCell({ label, value, accent }: { label: string;
  type?: 'text' | 'textarea' | 'number'; value: string; accent?: boolean;
  
}) {
  const content = (
    <div style={lay.kpiCell}>
      <span style={lay.kpiLabel}>{label}</span>
      <span style={{ ...lay.kpiValue, color: accent ? ACCENT : '#111' }}>{value}</span>
    </div>
  );


  return <>{content}</>;
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

export function Sidebar({
  activeChapter, statuses, onSelect, pas0 = 'Localul tău',
}: {
  pas0?: string;
  activeChapter: number;
  statuses: Record<number, ChapterStatus>;
  onSelect: (id: number) => void;
}) {
  const legendItems: { status: ChapterStatus; label: string }[] = [
    { status: 'green',  label: 'Date ok' },
    { status: 'yellow', label: 'Estimări' },
    { status: 'gray',   label: 'Gol' },
  ];

  return (
    <nav style={lay.sidebar}>
      <p style={lay.sidebarBrand}>Capitol</p>
      <ul style={lay.sidebarList}>
        {CHAPTERS.map(ch => {
          const isActive = ch.id === activeChapter;
          return (
            <li key={ch.id}>
              <button
                onClick={() => onSelect(ch.id)}
                style={{
                  ...lay.sidebarItem,
                  ...(isActive ? lay.sidebarItemActive : {}),
                }}
              >
                <StatusDot status={statuses[ch.id]} />
                <span style={lay.sidebarNum}>{ch.id}.</span>
                <span style={lay.sidebarTitle}>{ch.id === 0 ? pas0 : ch.title}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {/* Legend */}
      <div style={lay.legend}>
        {legendItems.map(item => (
          <div key={item.status} style={lay.legendRow}>
            <StatusDot status={item.status} />
            <span style={lay.legendLabel}>{item.label}</span>
          </div>
        ))}
      </div>
    </nav>
  );
}

// ---------------------------------------------------------------------------
// Mobile chapter strip (horizontal scroll, no hamburger)
// ---------------------------------------------------------------------------

export function MobileChapterStrip({
  activeChapter, statuses, onSelect, pas0 = 'Localul tău',
}: {
  pas0?: string;
  activeChapter: number;
  statuses: Record<number, ChapterStatus>;
  onSelect: (id: number) => void;
}) {
  return (
    <div style={lay.mobileStrip} className="mobile-strip">
      {CHAPTERS.map(ch => {
        const isActive = ch.id === activeChapter;
        return (
          <button
            key={ch.id}
            onClick={() => onSelect(ch.id)}
            style={{
              ...lay.mobileChip,
              ...(isActive ? lay.mobileChipActive : {}),
            }}
          >
            <StatusDot status={statuses[ch.id]} />
            <span style={{ marginLeft: 5 }}>{ch.id}. {ch.id === 0 ? pas0 : ch.title}</span>
          </button>
        );
      })}
    </div>
  );
}

