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


import { CATEGORII_MENIU, ProdusMeniu, BENCHMARK } from '@/lib/financiar';
import { ACCENT, CAT_LABELS, CAT_ORDER, CheltuialaItem, MenuItem, StocItem, TipCheltuiala, fmt } from './shared';
import { Slider } from './Widgets';
import { Chapter7 } from './Chapter7';
import { cc, sk, t } from './styles';


let nextMenuId        = 3;
let nextCheltuialaId  = 10;
let nextStocId        = 10;
export function MenuTable({ meniu, onChange, produse = [] }: { meniu: MenuItem[]; onChange: (m: MenuItem[]) => void; produse?: ProdusMeniu[] }) {
  const numeProdus = new Map(produse.map(p => [p.id, p.nume]));
  const mixTotal = meniu.reduce((s, r) => s + (Number(r.mix_pct) || 0), 0);
  function updateRow(id: number, field: keyof MenuItem, raw: string) {
    onChange(meniu.map(r =>
      r.id === id ? { ...r, [field]: field === 'nume' ? raw : raw === '' ? 0 : Number(raw), ...((field === 'pret' || field === 'cost') ? { compo: undefined } : {}) } : r,
    ));
  }
  function deleteRow(id: number) { onChange(meniu.filter(r => r.id !== id)); }
  function addRow() {
    onChange([...meniu, { id: nextMenuId++, nume: 'Coș nou', pret: 0, cost: 0, mix_pct: 0 }]);
  }
  return (
    <div>
      <div style={t.tableWrap}>
        <table style={t.table}>
          <thead>
            <tr>
              <th style={t.thLeft}>Coș (ce cumpără un client)</th>
              <th style={t.thRight}>Preț (lei)</th>
              <th style={t.thRight}>Cost (lei)</th>
              <th style={t.thRight}>Mix %</th>
              <th style={t.thRight}>Marjă</th>
              <th style={t.thDel} />
            </tr>
          </thead>
          <tbody>
            {meniu.map(row => {
              const marja = row.pret > 0
                ? (((Number(row.pret) - Number(row.cost)) / Number(row.pret)) * 100).toFixed(1) + '%'
                : '—';
              return (
                <tr key={row.id} style={t.tr}>
                  <td style={t.tdLeft}>
                    <input value={row.nume} onChange={e => updateRow(row.id, 'nume', e.target.value)} style={t.inputText} />
                    {row.compo && row.compo.length > 0 && (
                      <div style={{ fontSize: '0.6875rem', color: '#6b7280', marginTop: 2 }}>
                        Include: {row.compo.map(i => numeProdus.get(i) ?? i).join(' + ')}
                      </div>
                    )}
                  </td>
                  <td style={t.tdRight}>
                    <input type="number" value={row.pret || ''} onChange={e => updateRow(row.id, 'pret', e.target.value)} style={t.inputNum} min={0} placeholder="0" />
                  </td>
                  <td style={t.tdRight}>
                    <input type="number" value={row.cost || ''} onChange={e => updateRow(row.id, 'cost', e.target.value)} style={t.inputNum} min={0} placeholder="0" />
                  </td>
                  <td style={t.tdRight}>
                    <input type="number" value={row.mix_pct || ''} onChange={e => updateRow(row.id, 'mix_pct', e.target.value)} style={t.inputNum} min={0} max={100} placeholder="0" />
                  </td>
                  <td style={{ ...t.tdRight, color: '#6b7280', fontSize: '0.8125rem' }}>{marja}</td>
                  <td style={t.tdDel}>
                    <button onClick={() => deleteRow(row.id)} style={t.delBtn} title="Șterge">×</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {meniu.length > 0 && Math.abs(mixTotal - 100) > 0.5 && (
        <p style={t.mixWarn}>Mixul însumează {mixTotal.toFixed(0)}% — se normalizează automat.</p>
      )}
      <button onClick={addRow} className="btn-accent-ghost" style={t.addBtn}>+ Adaugă coș</button>
    </div>
  );
}


let nextProdusId = 1;
export function ProduseTable({ produse, onChange }: { produse: ProdusMeniu[]; onChange: (p: ProdusMeniu[]) => void }) {
  function upd(id: string, field: 'nume' | 'pret' | 'cost', raw: string) {
    onChange(produse.map(p => p.id === id ? { ...p, [field]: field === 'nume' ? raw : raw === '' ? 0 : Number(raw) } : p));
  }
  const cats = Object.keys(CATEGORII_MENIU);
  const grupuri = [...cats, ...Array.from(new Set(produse.map(p => p.cat).filter(c => !cats.includes(c))))]
    .map(c => ({ c, rows: produse.filter(p => p.cat === c) })).filter(g => g.rows.length > 0);
  return (
    <div>
      <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px' }}>
        Lista de produse de pornire pentru conceptul tău. Prețurile și costurile sunt estimări orientative, nu liste verificate: înlocuiește-le cu ale tale.
        Costul = cât te costă ingredientele pentru o porție. Prețul și costul coșurilor de mai jos se recalculează din produse.
      </p>
      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 12px' }}>
        Toate prețurile și costurile din această listă sunt estimări orientative ale platformei, nu liste verificate. Un reper general: bonul mediu într-un restaurant e de aproximativ 44 lei.
      </p>
      <div style={t.tableWrap}>
        <table style={t.table}>
          <thead>
            <tr>
              <th style={t.thLeft}>Produs</th>
              <th style={t.thRight}>Preț (lei)</th>
              <th style={t.thRight}>Cost (lei)</th>
              <th style={t.thRight}>Cost %</th>
              <th style={t.thDel} />
            </tr>
          </thead>
          <tbody>
            {grupuri.map(({ c, rows }) => [
              <tr key={'h' + c}><td colSpan={5} style={{ padding: '8px 8px 4px', fontWeight: 600, fontSize: '0.8125rem', background: '#f9fafb' }}>{CATEGORII_MENIU[c] ?? c}</td></tr>,
              ...rows.map(p => (
                <tr key={p.id} style={t.tr}>
                  <td style={t.tdLeft}><input value={p.nume} onChange={e => upd(p.id, 'nume', e.target.value)} style={t.inputText} /></td>
                  <td style={t.tdRight}><input type="number" value={p.pret || ''} onChange={e => upd(p.id, 'pret', e.target.value)} style={t.inputNum} min={0} placeholder="0" /></td>
                  <td style={t.tdRight}><input type="number" value={p.cost || ''} onChange={e => upd(p.id, 'cost', e.target.value)} style={t.inputNum} min={0} placeholder="0" /></td>
                  <td style={{ ...t.tdRight, color: '#6b7280', fontSize: '0.8125rem' }}>{p.pret > 0 ? ((p.cost / p.pret) * 100).toFixed(0) + '%' : '—'}</td>
                  <td style={t.tdDel}><button onClick={() => onChange(produse.filter(x => x.id !== p.id))} style={t.delBtn} title="Șterge">×</button></td>
                </tr>
              )),
            ])}
          </tbody>
        </table>
      </div>
      <button onClick={() => onChange([...produse, { id: 'nou_' + nextProdusId++, cat: 'fp', nume: 'Produs nou', pret: 0, cost: 0 }])} className="btn-accent-ghost" style={t.addBtn}>+ Adaugă produs</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CheltuieliTable
// ---------------------------------------------------------------------------

export function CheltuieliTable({
  cheltuieli, venitLunar, onChange,
}: {
  cheltuieli: CheltuialaItem[]; venitLunar: number; onChange: (c: CheltuialaItem[]) => void;
}) {
  function updateRow(id: number, field: keyof CheltuialaItem, val: string) {
    onChange(cheltuieli.map(r => {
      if (r.id !== id) return r;
      if (field === 'tip') return { ...r, tip: val as TipCheltuiala };
      if (field === 'categorie') return { ...r, categorie: val };
      if (field === 'nume') return { ...r, nume: val };
      return { ...r, [field]: val === '' ? 0 : Number(val) };
    }));
  }
  function deleteRow(id: number) { onChange(cheltuieli.filter(r => r.id !== id)); }
  function addRow() {
    onChange([...cheltuieli, { id: nextCheltuialaId++, nume: 'Cheltuială nouă', categorie: 'operational', valoare: 0, tip: 'fix' }]);
  }
  const groups = CAT_ORDER
    .map(cat => ({ cat, rows: cheltuieli.filter(r => r.categorie === cat) }))
    .filter(g => g.rows.length > 0);
  const uncategorised = cheltuieli.filter(r => !CAT_ORDER.includes(r.categorie));
  if (uncategorised.length > 0) groups.push({ cat: 'other', rows: uncategorised });
  function subtotalLei(rows: CheltuialaItem[]) {
    return rows.reduce((s, r) => {
      const v = Number(r.valoare) || 0;
      return s + (r.tip === 'pct_venit' ? (venitLunar * v) / 100 : v);
    }, 0);
  }
  const totalGeneral = cheltuieli.reduce((s, r) => {
    const v = Number(r.valoare) || 0;
    return s + (r.tip === 'pct_venit' ? (venitLunar * v) / 100 : v);
  }, 0);
  function leiRand(r: CheltuialaItem) {
    const v = Number(r.valoare) || 0;
    return r.tip === 'pct_venit' ? (venitLunar * v) / 100 : v;
  }
  function pctRand(r: CheltuialaItem) {
    const v = Number(r.valoare) || 0;
    return r.tip === 'pct_venit' ? v : venitLunar > 0 ? (v / venitLunar) * 100 : 0;
  }
  function setLei(id: number, raw: string) {
    onChange(cheltuieli.map(r => r.id === id ? { ...r, tip: 'fix' as TipCheltuiala, valoare: raw === '' ? 0 : Number(raw) } : r));
  }
  function setPct(id: number, raw: string) {
    onChange(cheltuieli.map(r => r.id === id ? { ...r, tip: 'pct_venit' as TipCheltuiala, valoare: raw === '' ? 0 : Number(raw) } : r));
  }
  return (
    <div>
      <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 }}>
        Scrii suma în lei <strong>sau</strong> în procent din venit; cealaltă coloană se completează singură. Ce scrii tu se păstrează:
        dacă scrii lei, suma rămâne aceeași chiar dacă vinzi mai mult (de exemplu chiria); dacă scrii procent, suma crește și scade odată cu vânzările
        (de exemplu comisionul cardului). Procentele sunt raportate la venitul lunar fără TVA.
      </p>
      <div style={cc.tableWrap}>
        <table style={cc.table}>
          <thead>
            <tr>
              <th style={cc.thCat} />
              <th style={cc.thLeft}>Nume</th>
              <th style={cc.thRight}>Lei / lună</th>
              <th style={cc.thRight}>% din venit</th>
              <th style={cc.thDel} />
            </tr>
          </thead>
          <tbody>
            {groups.map(({ cat, rows }) => {
              const sub = subtotalLei(rows);
              const subPct = venitLunar > 0 ? (sub / venitLunar) * 100 : 0;
              return [
                <tr key={`hdr-${cat}`} style={cc.trCatHeader}>
                  <td colSpan={5} style={cc.catHeaderCell}>{CAT_LABELS[cat] ?? cat}</td>
                </tr>,
                ...rows.map(row => (
                  <tr key={row.id} style={cc.tr}>
                    <td style={cc.tdCat} />
                    <td style={cc.tdLeft}>
                      <input value={row.nume} onChange={e => updateRow(row.id, 'nume', e.target.value)} style={cc.inputText} />
                      {row.nota && (
                        <div style={{ fontSize: '0.6875rem', color: '#6b7280', marginTop: 2 }}>
                          {row.nota}
                        </div>
                      )}
                    </td>
                    <td style={cc.tdRight}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                        <input type="number" value={Math.round(leiRand(row)) || ''} onChange={e => setLei(row.id, e.target.value)} style={cc.inputNum} min={0} placeholder="0" />
                        <span style={cc.unit}>lei</span>
                      </div>
                    </td>
                    <td style={cc.tdRight}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 4 }}>
                        <input type="number" value={pctRand(row) ? Number(pctRand(row).toFixed(2)) : ''} onChange={e => setPct(row.id, e.target.value)} style={cc.inputNum} min={0} step={0.1} placeholder="0" />
                        <span style={cc.unit}>%</span>
                      </div>
                    </td>
                    <td style={cc.tdDel}>
                      <button onClick={() => deleteRow(row.id)} style={cc.delBtn} title="Șterge">×</button>
                    </td>
                  </tr>
                )),
                <tr key={`sub-${cat}`} style={cc.trSubtotal}>
                  <td colSpan={5} style={{ padding: '6px 8px 14px', borderBottom: '1px solid #e5e7eb' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => onChange([...cheltuieli, { id: nextCheltuialaId++, nume: 'Cheltuială nouă', categorie: cat === 'other' ? 'operational' : cat, valoare: 0, tip: 'fix' }])}
                        style={{ border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '6px 12px', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                        + Adaugă rând aici
                      </button>
                      <span style={{ fontSize: '0.875rem' }}>Subtotal {(CAT_LABELS[cat] ?? cat).toLowerCase()}: <strong>{fmt(sub)} lei</strong> <span style={{ color: '#6b7280' }}>({subPct.toFixed(1)}% din venit)</span></span>
                    </div>
                  </td>
                </tr>,
              ];
            })}
            <tr style={cc.trTotal}>
              <td style={cc.tdCat} />
              <td style={cc.tdTotal}>Total cheltuieli</td>
              <td style={{ ...cc.tdTotal, textAlign: 'right' as const }}>
                {fmt(totalGeneral)} lei
              </td>
              <td style={{ ...cc.tdTotal, textAlign: 'right' as const, color: '#6b7280' }}>
                {venitLunar > 0 ? ((totalGeneral / venitLunar) * 100).toFixed(1) : '—'}%
              </td>
              <td />
            </tr>
          </tbody>
        </table>
      </div>
      <button onClick={addRow} className="btn-accent-ghost" style={cc.addBtn}>+ Adaugă cheltuială (alte cheltuieli)</button>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Slider
// ---------------------------------------------------------------------------

export function StocuriTable({
  stocuri, consumLunar, capitalBlocat, creditFurnizor, onChange, foodCostPct, venitLunar, rest = true,
}: {
  rest?: boolean;
  stocuri: StocItem[]; consumLunar: number; capitalBlocat: number;
  creditFurnizor: number; onChange: (s: StocItem[]) => void; foodCostPct: number; venitLunar: number;
}) {
  function updateRow(id: number, field: keyof StocItem, raw: string) {
    onChange(stocuri.map(r =>
      r.id === id ? { ...r, [field]: field === 'categorie' ? raw : raw === '' ? 0 : Number(raw) } : r,
    ));
  }
  function deleteRow(id: number) { onChange(stocuri.filter(r => r.id !== id)); }
  function addRow() {
    onChange([...stocuri, {
      id: nextStocId++, categorie: 'Categorie nouă',
      pct_din_marfa: 0, zile_stoc: 7, pierderi_pct: 0, termen_plata_zile: 14,
    }]);
  }
  function capitalBlocatRand(row: StocItem) {
    if (!consumLunar || !row.zile_stoc) return 0;
    const consumCat = consumLunar * ((Number(row.pct_din_marfa) || 0) / 100);
    return (consumCat / 30) * (Number(row.zile_stoc) || 0);
  }
  const totalPct = stocuri.reduce((s, r) => s + (Number(r.pct_din_marfa) || 0), 0);
  const [fcLo, fcHi] = BENCHMARK.food_cost_pct;
  const fcOk = foodCostPct >= fcLo - 3 && foodCostPct <= fcHi + 3;
  return (
    <div>
      <div style={{ background: '#f0fdfa', border: '1px solid #99f6e4', borderRadius: 10, padding: 16, marginBottom: 16, fontSize: '0.875rem', lineHeight: 1.6 }}>
        <strong>Ce e pe această pagină?</strong> {rest ? 'Marfa (ingredientele și băuturile) e cel mai mare cost al unui restaurant.' : 'Ce cumperi ca să poți livra: marfă, produse, materiale, consumabile.'} Aici vezi trei lucruri:
        <ol style={{ margin: '8px 0 0 18px', padding: 0 }}>
          <li><strong>Cât te costă marfa</strong> din fiecare leu vândut. Se calculează singur din costurile puse în Venituri.</li>
          <li><strong>Cât din ea se pierde</strong> (se strică, se aruncă). Se setează mai sus.</li>
          <li><strong>Cât capital îți stă „în rafturi”</strong> înainte să vinzi marfa, minus cât primești credit de la furnizori (plătești după câteva zile). Se calculează din categoriile de mai jos.</li>
        </ol>
        Nu trebuie să modifici nimic aici dacă nu știi: valorile de pornire sunt estimări generale.
      </div>

      <div style={sk.summary}>
        <div style={sk.summaryItem}>
          <span style={sk.summaryLabel}>{rest ? 'Food cost estimat (din meniu)' : 'Cost direct, din venit'}</span>
          <span style={{ ...sk.summaryValue, color: !rest ? undefined : fcOk ? '#166534' : '#b91c1c' }}>{foodCostPct.toFixed(0)}%</span>
        </div>
        <div style={sk.summaryItem}>
          <span style={sk.summaryLabel}>Marfă consumată pe lună</span>
          <span style={sk.summaryValue}>{fmt(consumLunar)} lei</span>
        </div>
        <div style={sk.summaryItem}>
          <span style={sk.summaryLabel}>Din venit, merge pe marfă</span>
          <span style={sk.summaryValue}>{venitLunar > 0 ? ((consumLunar / venitLunar) * 100).toFixed(0) : '—'}%</span>
        </div>
        <div style={sk.summaryItem}>
          <span style={sk.summaryLabel}>Capital blocat în stoc</span>
          <span style={sk.summaryValue}>{fmt(capitalBlocat)} lei</span>
        </div>
        <div style={sk.summaryItem}>
          <span style={sk.summaryLabel}>Credit de la furnizori</span>
          <span style={{ ...sk.summaryValue, color: ACCENT }}>{fmt(creditFurnizor)} lei</span>
        </div>
      </div>
      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '8px 0 16px' }}>
        Reper general pentru food cost: {fcLo}–{fcHi}% (orientativ). Food cost-ul tău depinde de prețurile și costurile din fila „4. Venituri”.
        {!fcOk && <span style={{ color: '#b91c1c' }}> Al tău e în afara acestui interval: verifică costurile și prețurile produselor.</span>}
      </p>

      <details>
        <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem', marginBottom: 12 }}>Setări avansate: categorii de marfă, zile de stoc, termene de plată</summary>
        <p style={{ fontSize: '0.8125rem', color: '#4b5563', lineHeight: 1.5 }}>
          Împărțim marfa în două categorii, cu valori de pornire estimate (nu surse publice): perisabile (carne, lactate, legume: se cumpără des, stau puțin) și produse uscate/băuturi (se cumpără rar, stau mai mult).
          „% din marfă” = ce parte din cumpărături e în categoria respectivă. „Zile stoc” = pentru câte zile ții marfă în depozit. „Termen plată” = după câte zile plătești furnizorul.
          Totalul „% din marfă” trebuie să fie 100% (acum: {totalPct.toFixed(0)}%).
        </p>
        <div style={sk.tableWrap}>
          <table style={sk.table}>
            <thead>
              <tr>
                <th style={sk.thLeft}>Categorie</th>
                <th style={sk.thRight}>% din marfă</th>
                <th style={sk.thRight}>Zile stoc</th>
                <th style={sk.thRight}>Termen plată (zile)</th>
                <th style={sk.thRight}>Capital blocat</th>
                <th style={sk.thDel} />
              </tr>
            </thead>
            <tbody>
              {stocuri.map(row => (
                <tr key={row.id} style={sk.tr}>
                  <td style={sk.tdLeft}>
                    <input value={row.categorie} onChange={e => updateRow(row.id, 'categorie', e.target.value)} style={sk.inputText} />
                  </td>
                  <td style={sk.tdRight}>
                    <input type="number" value={row.pct_din_marfa || ''} onChange={e => updateRow(row.id, 'pct_din_marfa', e.target.value)} style={sk.inputNum} min={0} max={100} placeholder="0" />
                    <span style={sk.unit}>%</span>
                  </td>
                  <td style={sk.tdRight}>
                    <input type="number" value={row.zile_stoc || ''} onChange={e => updateRow(row.id, 'zile_stoc', e.target.value)} style={sk.inputNum} min={0} placeholder="0" />
                    <span style={sk.unit}>z</span>
                  </td>
                  <td style={sk.tdRight}>
                    <input type="number" value={row.termen_plata_zile || ''} onChange={e => updateRow(row.id, 'termen_plata_zile', e.target.value)} style={sk.inputNum} min={0} placeholder="0" />
                    <span style={sk.unit}>z</span>
                  </td>
                  <td style={{ ...sk.tdRight, color: '#6b7280', fontSize: '0.8125rem' }}>{fmt(capitalBlocatRand(row))} lei</td>
                  <td style={sk.tdDel}>
                    <button onClick={() => deleteRow(row.id)} style={sk.delBtn} title="Șterge">×</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button onClick={addRow} className="btn-accent-ghost" style={sk.addBtn}>+ Adaugă categorie</button>
      </details>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Chapter7 – tab types
// ---------------------------------------------------------------------------

