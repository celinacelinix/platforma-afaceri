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
import { Sidebar } from './Chrome';
import { Slider } from './Widgets';



// ---------------------------------------------------------------------------
// Layout styles
// ---------------------------------------------------------------------------

export const KPI_H  = 52;   // px — height of the fixed KPI bar
export const HDR_H  = 60;   // px — page header height
export const SIDE_W = 224;  // px — sidebar width

export const lay: Record<string, React.CSSProperties> = {
  root: {
      minHeight: '100vh',
      backgroundColor: '#f9fafb',
      display: 'flex',
      flexDirection: 'column',
      paddingTop: KPI_H,
    },

  // Fixed KPI bar
  kpiBar: {
    position: 'fixed',
    top: 0, left: 0, right: 0,
    zIndex: 100,
    height: KPI_H,
    backgroundColor: '#fff',
    borderBottom: '1px solid #e5e7eb',
    display: 'flex',
    alignItems: 'center',
  },
  kpiInner: {
    width: '100%',
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    alignItems: 'center',
    gap: 0,
    paddingLeft: SIDE_W + 24,
    paddingRight: 24,
  },
  kpiCell: {
    flex: '1 1 0',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    borderRight: '1px solid #f3f4f6',
    padding: '4px 12px',
  },
  kpiLabel: {
    fontSize: '0.6875rem',
    fontWeight: 500,
    color: '#9ca3af',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.05em',
    marginBottom: 1,
  },
  kpiValue: {
    fontSize: '0.9375rem',
    fontWeight: 700,
    letterSpacing: '-0.02em',
    color: '#111',
  },

  // Mobile chapter strip (hidden on desktop via CSS class)
  mobileStripWrapper: {
    display: 'none',          // overridden in globals.css @media
    position: 'sticky' as const,
    top: KPI_H,
    zIndex: 90,
    backgroundColor: '#fff',
    borderBottom: '1px solid #e5e7eb',
  },
  mobileStrip: {
    display: 'flex',
    flexDirection: 'row',
    overflowX: 'auto' as const,
    gap: 0,
    WebkitOverflowScrolling: 'touch' as unknown as undefined,
    scrollbarWidth: 'none' as const,
  },
  mobileChip: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    whiteSpace: 'nowrap' as const,
    padding: '10px 16px',
    fontSize: '0.8125rem',
    fontWeight: 500,
    color: '#6b7280',
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    cursor: 'pointer',
    fontFamily: 'inherit',
    flexShrink: 0,
  },
  mobileChipActive: {
    color: ACCENT,
    borderBottomColor: ACCENT,
    fontWeight: 600,
  },

  // Page header (below KPI bar)
  pageHeader: {
    backgroundColor: '#fff',
    borderBottom: '1px solid #e5e7eb',
    /* marginTop removed for mobile fix */
    height: HDR_H,
    flexShrink: 0,
  },
  pageHeaderInner: {
    maxWidth: 'none',
    height: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: SIDE_W + 24,
    paddingRight: 24,
  },
  pageTitle: { fontSize: '1rem', fontWeight: 600, color: '#111', letterSpacing: '-0.01em' },
  pageSub:   { fontSize: '0.8125rem', color: '#6b7280', marginTop: 2 },
  backBtn:   { fontSize: '0.8125rem', color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: '4px 0' },

  // Body = sidebar + content
  body: {
    display: 'flex',
    flex: 1,
    minHeight: 0,
  },

  // Sidebar wrapper
  sidebarWrapper: {
    width: SIDE_W,
    flexShrink: 0,
    position: 'sticky' as const,
    top: KPI_H,
    alignSelf: 'flex-start',
    height: `calc(100dvh - ${KPI_H}px)`,
    overflowY: 'auto' as const,
    backgroundColor: '#fff',
    borderRight: '1px solid #e5e7eb',
  },

  // Sidebar nav
  sidebar: {
    padding: '20px 0 24px',
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100%',
  },
  sidebarBrand: {
    fontSize: '0.6875rem',
    fontWeight: 600,
    color: '#9ca3af',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.07em',
    padding: '0 16px 12px',
  },
  sidebarList: {
    listStyle: 'none',
    flex: 1,
  },
  sidebarItem: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    width: '100%',
    padding: '8px 16px',
    fontSize: '0.8125rem',
    fontWeight: 500,
    color: '#374151',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'inherit',
    textAlign: 'left' as const,
    borderLeft: '3px solid transparent',
    transition: 'background-color 0.12s, color 0.12s',
  },
  sidebarItemActive: {
    color: ACCENT,
    borderLeftColor: ACCENT,
    fontWeight: 600,
  },
  sidebarNum: {
    color: '#9ca3af',
    fontSize: '0.75rem',
    minWidth: 16,
  },
  sidebarTitle: {
    flex: 1,
    lineHeight: 1.35,
  },

  // Legend
  legend: {
    marginTop: 'auto',
    padding: '16px 16px 0',
    borderTop: '1px solid #f3f4f6',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  legendRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  legendLabel: {
    fontSize: '0.75rem',
    color: '#6b7280',
  },

  // Main content area
  content: {
    flex: 1,
    minWidth: 0,
    overflowX: 'hidden' as const,
  },
};

// ---------------------------------------------------------------------------
// Chapter 7 styles
// ---------------------------------------------------------------------------

export const ch7: Record<string, React.CSSProperties> = {
  wrap:     { padding: '28px 28px 48px', maxWidth: 960, margin: '0 auto' },
  panelFull: { backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 28, marginBottom: 24 },
  grid:     { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' },
  panel:    { backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 28 },
  panelTitle: { fontSize: '0.75rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' as const, letterSpacing: '0.06em', marginBottom: 20 },
  menuStats: { display: 'flex', gap: 32, marginTop: 12, fontSize: '0.875rem', color: '#374151' },
  hint:     { fontSize: '0.75rem', color: '#9ca3af', marginTop: 4, fontStyle: 'italic' },
  cards:    { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 },
  marjaRow: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', backgroundColor: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb', marginBottom: 20 },
  marjaLabel:  { fontSize: '0.875rem', fontWeight: 500, color: '#374151' },
  marjaBadge:  { fontSize: '0.875rem', fontWeight: 700, padding: '2px 10px', borderRadius: 999 },
  alertsSection: { display: 'flex', flexDirection: 'column', gap: 8 },
  alertsTitle:   { fontSize: '0.75rem', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' as const, letterSpacing: '0.06em', marginBottom: 4 },

  // Tab bar
  tabBar: {
    display: 'flex',
    overflowX: 'auto' as const,
    gap: 0,
    borderBottom: '2px solid #e5e7eb',
    marginBottom: 24,
    scrollbarWidth: 'none' as const,
    WebkitOverflowScrolling: 'touch' as unknown as undefined,
  },
  tabBtn: {
    flexShrink: 0,
    padding: '10px 20px',
    fontSize: '0.875rem',
    fontWeight: 500,
    color: '#6b7280',
    background: 'none',
    border: 'none',
    borderBottom: '2px solid transparent',
    marginBottom: -2,
    cursor: 'pointer',
    fontFamily: 'inherit',
    whiteSpace: 'nowrap' as const,
    transition: 'color 0.12s',
  },
  tabBtnActive: {
    color: ACCENT,
    borderBottom: `2px solid ${ACCENT}`,
    fontWeight: 600,
  },

  // Verdict strip (always visible above tabs)
  verdictStrip: {
    backgroundColor: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    padding: '16px 20px',
    marginBottom: 16,
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 8,
  },
  verdictTitle: {
    fontSize: '0.75rem',
    fontWeight: 600,
    color: '#6b7280',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.06em',
  },
  verdictAlerts: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 6,
  },
};

// ---------------------------------------------------------------------------
// Cash-flow indicators styles (cf)
// ---------------------------------------------------------------------------

export const cf: Record<string, React.CSSProperties> = {
  indicatorsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(4, 1fr)',
    gap: 16,
    marginBottom: 16,
  },
  indCard: {
    backgroundColor: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    padding: '16px 18px',
  },
  indLabel: {
    fontSize: '0.6875rem',
    fontWeight: 600,
    color: '#9ca3af',
    textTransform: 'uppercase' as const,
    letterSpacing: '0.06em',
    marginBottom: 6,
  },
  indValue: {
    fontSize: '1.375rem',
    fontWeight: 700,
    color: '#111',
    letterSpacing: '-0.02em',
    lineHeight: 1.2,
    marginBottom: 6,
  },
  indUnit: {
    fontSize: '0.75rem',
    fontWeight: 500,
    color: '#6b7280',
  },
  indSub: {
    fontSize: '0.6875rem',
    color: '#9ca3af',
    lineHeight: 1.4,
  },
};

// ---------------------------------------------------------------------------
// Placeholder styles
// ---------------------------------------------------------------------------

export const ph: Record<string, React.CSSProperties> = {
  wrap:    { display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 400, padding: '60px 32px', textAlign: 'center' },
  iconWrap:{ width: 72, height: 72, borderRadius: '50%', backgroundColor: '#f3f4f6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20 },
  icon:    { fontSize: '1.75rem' },
  title:   { fontSize: '1.125rem', fontWeight: 600, color: '#111', letterSpacing: '-0.01em', marginBottom: 8 },
  sub:     { fontSize: '0.8125rem', fontWeight: 600, color: '#9ca3af', textTransform: 'uppercase' as const, letterSpacing: '0.06em', marginBottom: 16 },
  desc:    { fontSize: '0.875rem', color: '#6b7280', maxWidth: 380, lineHeight: 1.6 },
};

// ---------------------------------------------------------------------------
// Slider / card / alert / chart styles (sl)
// ---------------------------------------------------------------------------

export const sl: Record<string, React.CSSProperties> = {
  sliderBlock:  { marginBottom: 28 },
  sliderHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 10 },
  sliderLabel:  { fontSize: '0.9rem', fontWeight: 500, color: '#111' },
  sliderValue:  { fontSize: '0.9rem', fontWeight: 700, color: ACCENT },
  trackWrap:    { position: 'relative', height: 22, display: 'flex', alignItems: 'center' },
  trackRail:    { position: 'absolute', left: 0, right: 0, height: 6, backgroundColor: '#e5e7eb', borderRadius: 999, pointerEvents: 'none' },
  trackFill:    { position: 'absolute', top: '50%', left: 0, height: 6, transform: 'translateY(-50%)', backgroundColor: ACCENT, borderRadius: 999, pointerEvents: 'none' },
  rangeInput:   { position: 'relative', width: '100%', height: 22, margin: 0, padding: 0, background: 'transparent', zIndex: 1 },
  trackEnds:    { display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: '#9ca3af', marginTop: 6 },

  card:            { backgroundColor: '#f9fafb', border: '1px solid #e5e7eb', borderRadius: 10, padding: '14px 16px' },
  cardAccent:      { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' },
  cardLabel:       { fontSize: '0.75rem', color: '#6b7280', marginBottom: 6, fontWeight: 500 },
  cardValue:       { fontSize: '1.25rem', fontWeight: 700, color: '#111', letterSpacing: '-0.02em' },
  cardValueAccent: { color: ACCENT },

  alert:    { display: 'flex', alignItems: 'flex-start', gap: 8, padding: '10px 12px', borderRadius: 8, borderWidth: '1px', borderStyle: 'solid', fontSize: '0.8125rem', lineHeight: 1.5 },
  alertDot: { display: 'inline-block', width: 6, height: 6, borderRadius: '50%', backgroundColor: 'currentColor', flexShrink: 0, marginTop: 5 },

  chartPanel:  { marginTop: 24, backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '24px 28px 16px' },
  chartTitle:  { fontSize: '0.875rem', fontWeight: 600, color: '#111', letterSpacing: '-0.01em', marginBottom: 16 },
  chartLegend: { fontSize: '0.75rem', color: '#9ca3af', marginTop: 10 },
};

// ---------------------------------------------------------------------------
// Menu table styles (t)
// ---------------------------------------------------------------------------

export const t: Record<string, React.CSSProperties> = {
  tableWrap: { overflowX: 'auto' as const },
  table:     { width: '100%', minWidth: 500, borderCollapse: 'collapse' as const, fontSize: '0.875rem' },
  thLeft:    { textAlign: 'left' as const,  padding: '0 8px 10px 0', fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', borderBottom: '1px solid #e5e7eb' },
  thRight:   { textAlign: 'right' as const, padding: '0 8px 10px',   fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap' as const },
  thDel:     { padding: '0 0 10px', borderBottom: '1px solid #e5e7eb', width: 28 },
  tr:        { borderBottom: '1px solid #f3f4f6' },
  tdLeft:    { padding: '7px 8px 7px 0', verticalAlign: 'middle' as const },
  tdRight:   { padding: '7px 8px',       verticalAlign: 'middle' as const, textAlign: 'right' as const },
  tdDel:     { padding: '7px 0',         verticalAlign: 'middle' as const, textAlign: 'center' as const },
  inputText: { width: '100%', minWidth: 100, border: 'none', outline: 'none', fontSize: '0.875rem', color: '#111', fontFamily: 'inherit', backgroundColor: 'transparent', padding: '2px 0' },
  inputNum:  { width: 68, border: 'none', outline: 'none', textAlign: 'right' as const, fontSize: '0.875rem', color: '#111', fontFamily: 'inherit', backgroundColor: 'transparent', padding: '2px 0', appearance: 'none' as const, WebkitAppearance: 'none' as const },
  mixWarn:   { fontSize: '0.75rem', color: '#9ca3af', marginTop: 8, fontStyle: 'italic' },
  addBtn:    { marginTop: 12, fontSize: '0.8125rem', fontWeight: 600, background: 'none', border: 'none', fontFamily: 'inherit', padding: '4px 0' },
  delBtn:    { background: 'none', border: 'none', cursor: 'pointer', color: '#d1d5db', fontSize: '1.1rem', lineHeight: 1, padding: '2px 4px', borderRadius: 4, fontFamily: 'inherit' },
};

// ---------------------------------------------------------------------------
// Cheltuieli table styles (cc)
// ---------------------------------------------------------------------------

export const cc: Record<string, React.CSSProperties> = {
  tableWrap:     { overflowX: 'auto' as const },
  table:         { width: '100%', minWidth: 500, borderCollapse: 'collapse' as const, fontSize: '0.875rem' },
  thCat:         { width: 12, padding: '0 0 10px', borderBottom: '1px solid #e5e7eb' },
  thLeft:        { textAlign: 'left' as const,  padding: '0 8px 10px', fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', borderBottom: '1px solid #e5e7eb' },
  thRight:       { textAlign: 'right' as const, padding: '0 8px 10px', fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap' as const },
  thDel:         { width: 28, padding: '0 0 10px', borderBottom: '1px solid #e5e7eb' },
  trCatHeader:   { backgroundColor: '#f9fafb' },
  catHeaderCell: { padding: '8px 8px 6px', fontWeight: 600, fontSize: '0.75rem', color: '#374151', textTransform: 'uppercase' as const, letterSpacing: '0.05em', borderBottom: '1px solid #e5e7eb' },
  tr:            { borderBottom: '1px solid #f3f4f6' },
  tdCat:         { width: 12, borderLeft: `3px solid ${ACCENT}`, borderRadius: 0 },
  tdLeft:        { padding: '7px 8px', verticalAlign: 'middle' as const },
  tdRight:       { padding: '7px 8px', verticalAlign: 'middle' as const, textAlign: 'right' as const },
  tdDel:         { padding: '7px 0',   verticalAlign: 'middle' as const, textAlign: 'center' as const, width: 28 },
  trSubtotal:    { backgroundColor: '#fafafa', borderBottom: '2px solid #e5e7eb' },
  tdSubtotal:    { padding: '5px 8px', verticalAlign: 'middle' as const },
  trTotal:       { borderTop: '2px solid #374151' },
  tdTotal:       { padding: '10px 8px', fontWeight: 700, fontSize: '0.875rem', color: '#111', verticalAlign: 'middle' as const },
  inputText:     { width: '100%', minWidth: 120, border: 'none', outline: 'none', fontSize: '0.875rem', color: '#111', fontFamily: 'inherit', backgroundColor: 'transparent', padding: '2px 0' },
  inputNum:      { width: 72, border: 'none', outline: 'none', textAlign: 'right' as const, fontSize: '0.875rem', color: '#111', fontFamily: 'inherit', backgroundColor: 'transparent', padding: '2px 0', appearance: 'none' as const, WebkitAppearance: 'none' as const },
  unit:          { fontSize: '0.75rem', color: '#9ca3af', minWidth: 22 },
  select:        { border: 'none', outline: 'none', fontSize: '0.8125rem', color: '#374151', fontFamily: 'inherit', backgroundColor: 'transparent', cursor: 'pointer', padding: '2px 4px' },
  delBtn:        { background: 'none', border: 'none', cursor: 'pointer', color: '#d1d5db', fontSize: '1.1rem', lineHeight: 1, padding: '2px 4px', borderRadius: 4, fontFamily: 'inherit' },
  addBtn:        { marginTop: 12, fontSize: '0.8125rem', fontWeight: 600, background: 'none', border: 'none', fontFamily: 'inherit', padding: '4px 0' },
};

// ---------------------------------------------------------------------------
// Stocuri table styles (sk)
// ---------------------------------------------------------------------------

export const sk: Record<string, React.CSSProperties> = {
  explainer: { fontSize: '0.75rem', color: '#9ca3af', fontStyle: 'italic', marginBottom: 16 },
  tableWrap: { overflowX: 'auto' as const },
  table:     { width: '100%', minWidth: 500, borderCollapse: 'collapse' as const, fontSize: '0.875rem' },
  thLeft:    { textAlign: 'left' as const,  padding: '0 8px 10px 0', fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', borderBottom: '1px solid #e5e7eb' },
  thRight:   { textAlign: 'right' as const, padding: '0 8px 10px',   fontWeight: 600, fontSize: '0.75rem', color: '#6b7280', borderBottom: '1px solid #e5e7eb', whiteSpace: 'nowrap' as const },
  thDel:     { width: 28, padding: '0 0 10px', borderBottom: '1px solid #e5e7eb' },
  tr:        { borderBottom: '1px solid #f3f4f6' },
  tdLeft:    { padding: '7px 8px 7px 0', verticalAlign: 'middle' as const },
  tdRight:   { padding: '7px 8px',       verticalAlign: 'middle' as const, textAlign: 'right' as const },
  tdDel:     { padding: '7px 0',         verticalAlign: 'middle' as const, textAlign: 'center' as const },
  inputText: { width: '100%', minWidth: 120, border: 'none', outline: 'none', fontSize: '0.875rem', color: '#111', fontFamily: 'inherit', backgroundColor: 'transparent', padding: '2px 0' },
  inputNum:  { width: 52, border: 'none', outline: 'none', textAlign: 'right' as const, fontSize: '0.875rem', color: '#111', fontFamily: 'inherit', backgroundColor: 'transparent', padding: '2px 0', appearance: 'none' as const, WebkitAppearance: 'none' as const },
  unit:      { fontSize: '0.75rem', color: '#9ca3af', marginLeft: 2 },
  delBtn:    { background: 'none', border: 'none', cursor: 'pointer', color: '#d1d5db', fontSize: '1.1rem', lineHeight: 1, padding: '2px 4px', borderRadius: 4, fontFamily: 'inherit' },
  addBtn:    { marginTop: 12, fontSize: '0.8125rem', fontWeight: 600, background: 'none', border: 'none', fontFamily: 'inherit', padding: '4px 0' },
  summary:      { display: 'flex', gap: 32, marginTop: 16, padding: '14px 16px', backgroundColor: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb', flexWrap: 'wrap' as const },
  summaryItem:  { display: 'flex', flexDirection: 'column' as const, gap: 2 },
  summaryLabel: { fontSize: '0.75rem', color: '#6b7280', fontWeight: 500 },
  summaryValue: { fontSize: '1rem', fontWeight: 700, color: '#111', letterSpacing: '-0.01em' },
};

// ---------------------------------------------------------------------------
// Sensibilitate styles (sens)
// ---------------------------------------------------------------------------

export const sens: Record<string, React.CSSProperties> = {
  wrap: {
    marginTop: 24,
    backgroundColor: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 12,
    padding: '24px 28px 20px',
  },
  title: {
    fontSize: '0.875rem',
    fontWeight: 600,
    color: '#111',
    letterSpacing: '-0.01em',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: '0.75rem',
    color: '#9ca3af',
    marginBottom: 20,
    lineHeight: 1.5,
  },
  tableWrap: {
    display: 'flex',
    flexDirection: 'column' as const,
    gap: 10,
  },
  row: {
    display: 'grid',
    gridTemplateColumns: '180px 1fr 140px 72px',
    alignItems: 'center',
    gap: 12,
  },
  nameCell: {
    minWidth: 0,
  },
  varName: {
    fontSize: '0.8125rem',
    fontWeight: 500,
    color: '#374151',
    whiteSpace: 'nowrap' as const,
    overflow: 'hidden' as const,
    textOverflow: 'ellipsis' as const,
    display: 'block',
  },
  barCell: {
    minWidth: 0,
  },
  barRail: {
    height: 10,
    backgroundColor: '#f3f4f6',
    borderRadius: 999,
    overflow: 'hidden' as const,
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
    transition: 'width 0.35s ease',
  },
  impactCell: {
    textAlign: 'right' as const,
  },
  impactText: {
    fontSize: '0.8125rem',
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums' as const,
  },
  labelCell: {
    textAlign: 'right' as const,
  },
  badge: {
    display: 'inline-block',
    fontSize: '0.6875rem',
    fontWeight: 700,
    letterSpacing: '0.06em',
    padding: '2px 8px',
    borderRadius: 999,
  },
  conclusion: {
    marginTop: 20,
    padding: '12px 16px',
    backgroundColor: '#f0fdf4',
    border: '1px solid #bbf7d0',
    borderRadius: 8,
    fontSize: '0.875rem',
    color: '#166534',
    lineHeight: 1.5,
  },
};

