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


import { ACCENT, CashPoint, CheltuialaItem, MenuItem, StocItem, fmt } from './shared';
import { CheltuieliTable, MenuTable, StocuriTable } from './Tables';
import { Alert, Card, CashFlowChart, Slider } from './Widgets';
import { SensRow, SensitivitateSection } from './Sensitivitate';
import { ConfidenceBar, MissionCard } from './Scenariu';
import { cf, ch7 } from './styles';
import { InvestitieTable, PersonalTable, TaxeTable } from './FinanciarTabs';
import type { SetariTaxe, TaxeEfective } from '@/lib/taxe';
import { GrupInvestitie, LinieInvestitie, PostPersonal } from '@/lib/financiar';


export type Ch7Tab = 'meniu' | 'cheltuieli' | 'personal' | 'taxe' | 'investitie' | 'stocuri' | 'cashflow';

export const CH7_TABS: { id: Ch7Tab; label: string }[] = [
  { id: 'meniu',      label: 'Meniu' },
  { id: 'cheltuieli', label: 'Cheltuieli' },
  { id: 'personal',   label: 'Personal' },
  { id: 'taxe',       label: 'Taxe' },
  { id: 'investitie', label: 'Investiție' },
  { id: 'stocuri',    label: 'Stocuri' },
  { id: 'cashflow',   label: 'Cash-flow' },
];

// ---------------------------------------------------------------------------
// CashFlowIndicators (tab Cash-flow indicators row)
// ---------------------------------------------------------------------------

export function CashFlowIndicators({
  pragRupere, cashMinim, venitLunar, totalCheltuieli, profitNet, serieCash,
}: {
  pragRupere: number | null;
  cashMinim: number;
  venitLunar: number;
  totalCheltuieli: number;
  profitNet: number;
  serieCash: CashPoint[];
}) {
  // Breakeven = venit la care profit = 0  (already expressed as clients/zi = pragRupere)
  // Recuperare investiție = prima lună cu cash > 0 după faza de rampă
  const recuperareLuna = serieCash.find(p => !p.preDeschidere && p.cash > 0)?.luna ?? null;

  return (
    <div style={cf.indicatorsGrid}>
      <div style={cf.indCard}>
        <p style={cf.indLabel}>Prag rupere</p>
        <p style={cf.indValue}>
          {pragRupere !== null ? <>{pragRupere} <span style={cf.indUnit}>cl/zi</span></> : <span style={{ color: '#E24B4A' }}>imposibil</span>}
        </p>
        <p style={cf.indSub}>Minim clienți pe zi pentru a nu pierde bani</p>
      </div>
      <div style={cf.indCard}>
        <p style={cf.indLabel}>Cash minim</p>
        <p style={{ ...cf.indValue, color: cashMinim < 0 ? '#E24B4A' : '#111' }}>
          {fmt(cashMinim)} <span style={cf.indUnit}>lei</span>
        </p>
        <p style={cf.indSub}>Cel mai mic sold proiectat (include pre-deschidere)</p>
      </div>
      <div style={cf.indCard}>
        <p style={cf.indLabel}>Breakeven lunar</p>
        <p style={cf.indValue}>
          {venitLunar > 0 ? <>{fmt(totalCheltuieli)} <span style={cf.indUnit}>lei/lună</span></> : '—'}
        </p>
        <p style={cf.indSub}>Cifra de afaceri necesară pentru profit zero</p>
      </div>
      <div style={cf.indCard}>
        <p style={cf.indLabel}>Recuperare</p>
        <p style={{ ...cf.indValue, color: recuperareLuna !== null && recuperareLuna <= 12 ? ACCENT : '#111' }}>
          {recuperareLuna !== null ? <>L{recuperareLuna} <span style={cf.indUnit}>după deschidere</span></> : '—'}
        </p>
        <p style={cf.indSub}>Prima lună cu sold pozitiv în cont</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Chapter7 content
// ---------------------------------------------------------------------------

export function Chapter7({
  rez, alerte, meniu, setMeniu, cheltuieli, setCheltuieli, stocuri, setStocuri,
  clientiZi, setClientiZi, pierderiPct, setPierderiPct, rampaMuni, setRampaMuni,
  preDeschidereMuni, setPreDeschidereMuni, angajati, setAngajati,
  salariuMediu, setSalariuMediu,
  personal, setPersonal, investitie, setInvestitie, buget, rezervaRecomandata, grupuriInv, taxe, taxeSetari, setTaxeSetari,
  missionStatus, onConfirmMission, renderBlurred
}: {
  rez: Record<string, unknown>;
  alerte: { id: string; nivel: string; mesaj: string }[];
  meniu: MenuItem[]; setMeniu: (m: MenuItem[]) => void;
  cheltuieli: CheltuialaItem[]; setCheltuieli: (c: CheltuialaItem[]) => void;
  stocuri: StocItem[]; setStocuri: (s: StocItem[]) => void;
  clientiZi: number; setClientiZi: (v: number) => void;
  pierderiPct: number; setPierderiPct: (v: number) => void;
  rampaMuni: number; setRampaMuni: (v: number) => void;
  preDeschidereMuni: number; setPreDeschidereMuni: (v: number) => void;
  angajati: number; setAngajati: (v: number) => void;
  salariuMediu: number; setSalariuMediu: (v: number) => void;
  personal: PostPersonal[]; setPersonal: (p: PostPersonal[]) => void;
  investitie: LinieInvestitie[]; setInvestitie: (i: LinieInvestitie[]) => void;
  buget: number; rezervaRecomandata: number; grupuriInv: GrupInvestitie[];
  taxe: TaxeEfective; taxeSetari: SetariTaxe; setTaxeSetari: (s: SetariTaxe) => void;
  missionStatus: Record<string, string>;
  onConfirmMission: (key: string, val: number) => void;
  renderBlurred: (node: React.ReactNode) => React.ReactNode;
  
  
}) {
  const [activeTab, setActiveTab] = useState<Ch7Tab>('meniu');

  const pretMediu    = (rez.meniu as { pretMediu: number }).pretMediu;
  const foodCostPct  = (rez.meniu as { foodCostPct: number }).foodCostPct;
  const venitLunar   = rez.venitLunar as number;
  const profitNet    = rez.profitNet as number;
  const pragRupere   = rez.pragRupere as number | null;
  const marjaNetaPct = rez.marjaNetaPct as number;
  const serieCash    = rez.serieCash as CashPoint[];

  // Total cheltuieli (pentru breakeven indicator)
  const totalCheltuieli = cheltuieli.reduce((s, r) => {
    const v = Number(r.valoare) || 0;
    return s + (r.tip === 'pct_venit' ? (venitLunar * v) / 100 : v);
  }, 0);

  return (
    <div style={ch7.wrap}>
      <div style={{ marginBottom: 24 }}>
        <ConfidenceBar missionStatus={missionStatus} sensibilitate={(rez.sensibilitate as SensRow[]) || []} />
      </div>

      {/* ── Verdict strip (always visible) ── */}
      {alerte.length > 0 && (
        <div style={ch7.verdictStrip}>
          <span style={ch7.verdictTitle}>Verdict:</span>
          <div style={ch7.verdictAlerts}>
            {alerte.map((al) => (
              <Alert key={al.id} id={al.id} nivel={al.nivel} mesaj={al.mesaj} />
            ))}
          </div>
        </div>
      )}

      {/* ── Tab bar ── */}
      <div style={ch7.tabBar} className="ch7-tab-bar">
        {CH7_TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              ...ch7.tabBtn,
              ...(activeTab === tab.id ? ch7.tabBtnActive : {}),
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab: Meniu ── */}
      {activeTab === 'meniu' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Meniu și structura venitului</h2>
          {renderBlurred(
            <>
              <MenuTable meniu={meniu} onChange={setMeniu} />
              {meniu.length > 0 && (
                <div style={ch7.menuStats}>
                  <span>Preț mediu ponderat: <strong>{pretMediu.toFixed(2)} lei</strong></span>
                  <span>Food cost mediu: <strong style={{ color: foodCostPct > 40 ? '#E24B4A' : '#111' }}>{foodCostPct.toFixed(1)}%</strong></span>
                </div>
              )}
              <div style={{ marginTop: 16 }}>
                <MissionCard fieldKey="pret_mediu" status={missionStatus.pret_mediu as any} value={Math.round(pretMediu)} onConfirm={(v) => onConfirmMission('pret_mediu', v)} />
              </div>
            </>
          )}

          {/* Parametri + Rezultate */}
          <div style={{ ...ch7.grid, marginTop: 24 }}>
            <section style={ch7.panel}>
              <h2 style={ch7.panelTitle}>Parametri operaționali</h2>
              <Slider id="clienti-zi" label="Clienți pe zi" min={10} max={250} step={5} value={clientiZi} unit="clienți" onChange={setClientiZi} />
              <MissionCard fieldKey="clienti_zi" status={missionStatus.clienti_zi as any} value={clientiZi} onConfirm={(v) => onConfirmMission('clienti_zi', v)} />
              <div style={{ marginTop: 24 }} />
              
              {renderBlurred(
                <>
                  <Slider id="pierderi" label="Pierderi / perisabilitate" min={0} max={20} step={0.5} value={pierderiPct} unit="%" onChange={setPierderiPct} />
                  <Slider id="rampa" label="Rampă la capacitate" min={1} max={12} step={1} value={rampaMuni} unit="luni" onChange={setRampaMuni} />
                  <Slider id="pre-deschidere" label="Perioadă pre-deschidere" min={0} max={6} step={1} value={preDeschidereMuni} unit="luni" onChange={setPreDeschidereMuni} />
                  <p style={ch7.hint}>Personal: {angajati} angajați, salariu mediu brut {fmt(salariuMediu)} lei. Se editează în fila „Personal”.</p>
                  <MissionCard fieldKey="salarii" status={missionStatus.salarii as any} value={salariuMediu} onConfirm={(v) => onConfirmMission('salarii', v)} />
                </>
              )}
              <div style={{ marginTop: 24 }} />

              <p style={ch7.hint}>Modificările se reflectă instant în rezultate.</p>
            </section>

            <section style={ch7.panel}>
              <h2 style={ch7.panelTitle}>Rezultate la capacitate</h2>
              <div style={ch7.cards}>
                <Card label="Venit lunar"          value={`${fmt(venitLunar)} lei`} />
                {renderBlurred(
                  <>
                    <Card label="Profit net"           value={`${fmt(profitNet)} lei`} accent={profitNet > 0} />
                    <Card label="Prag de rupere"       value={pragRupere !== null ? `${pragRupere} clienți/zi` : 'imposibil'} />
                    <Card label="Cash minim proiectat" value={`${fmt(rez.cashMinim as number)} lei`} />
                  </>
                )}
              </div>

              {renderBlurred(
                <div style={ch7.marjaRow}>
                  <span style={ch7.marjaLabel}>Marjă netă</span>
                  <span style={{
                    ...ch7.marjaBadge,
                    backgroundColor: marjaNetaPct >= 3 && marjaNetaPct <= 8 ? '#f0fdf4' : marjaNetaPct > 8 ? '#fffbeb' : '#fef2f2',
                    color:           marjaNetaPct >= 3 && marjaNetaPct <= 8 ? '#166534' : marjaNetaPct > 8 ? '#92400e' : '#b91c1c',
                  }}>
                    {marjaNetaPct.toFixed(1)}%
                  </span>
                </div>
              )}
            </section>
          </div>
        </section>
      )}

      {/* ── Tab: Cheltuieli ── */}
      {activeTab === 'cheltuieli' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Cheltuieli lunare</h2>
          {renderBlurred(
            <>
              <CheltuieliTable cheltuieli={cheltuieli} venitLunar={venitLunar} onChange={setCheltuieli} />
              <div style={{ marginTop: 24 }}>
                <MissionCard 
                  fieldKey="chirie" 
                  status={missionStatus.chirie as any} 
                  value={Number(cheltuieli.find(c => c.nume.toLowerCase().includes('chiri'))?.valoare || 0)} 
                  onConfirm={(v) => onConfirmMission('chirie', v)} 
                />
              </div>
            </>
          )}
        </section>
      )}

      {/* ── Tab: Taxe ── */}
      {activeTab === 'taxe' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Taxe și impozite</h2>
          {renderBlurred(<TaxeTable taxe={taxe} setari={taxeSetari} onChange={setTaxeSetari}
            profitNet={Number(rez.profitNet) || 0} tvaLunar={Number(rez.tvaPlataLunar) || 0} />)}
        </section>
      )}

      {/* ── Tab: Personal ── */}
      {activeTab === 'personal' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Personal</h2>
          {renderBlurred(<PersonalTable personal={personal} onChange={setPersonal} venitLunar={venitLunar} />)}
        </section>
      )}

      {/* ── Tab: Investiție ── */}
      {activeTab === 'investitie' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Investiție inițială</h2>
          {renderBlurred(<InvestitieTable investitie={investitie} onChange={setInvestitie} buget={buget} rezervaRecomandata={rezervaRecomandata} grupuri={grupuriInv} />)}
        </section>
      )}

      {/* ── Tab: Stocuri ── */}
      {activeTab === 'stocuri' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Structura stocurilor</h2>
          {renderBlurred(
            <StocuriTable
              stocuri={stocuri}
              consumLunar={Number(rez.consumLunar) || 0}
              capitalBlocat={Number(rez.capitalBlocatStoc) || 0}
              creditFurnizor={Number(rez.creditFurnizor) || 0}
              onChange={setStocuri}
            />
          )}
        </section>
      )}

      {/* ── Tab: Cash-flow ── */}
      {activeTab === 'cashflow' && (
        <div>
          {renderBlurred(
            <CashFlowIndicators
              pragRupere={pragRupere}
              cashMinim={rez.cashMinim as number}
              venitLunar={venitLunar}
              totalCheltuieli={totalCheltuieli}
              profitNet={profitNet}
              serieCash={serieCash}
            />
          )}
          <CashFlowChart serie={serieCash}   />
          {renderBlurred(<SensitivitateSection rows={(rez.sensibilitate as SensRow[]) ?? []} />)}
        </div>
      )}

    </div>
  );
}

// ---------------------------------------------------------------------------
// Chapter 9 content
// ---------------------------------------------------------------------------

