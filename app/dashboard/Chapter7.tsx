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
import { CheltuieliTable, MenuTable, ProduseTable, StocuriTable } from './Tables';
import Calculator, { ModSim, ClientiCard, PierderiCard, RampaCard, PreCard } from './Calculator';
import { Alert, Card, CashFlowChart, Slider } from './Widgets';
import { SensRow, SensitivitateSection } from './Sensitivitate';
import { ConfidenceBar, MissionCard } from './Scenariu';
import { cf, ch7 } from './styles';
import { InvestitieTable, PersonalTable, TaxeTable } from './FinanciarTabs';
import { TAXE_COMUN } from '@/lib/taxe';
import type { SetariTaxe, TaxeEfective } from '@/lib/taxe';
import { SURSE_FINANCIAR, SURSE_DETALIAT, GrupInvestitie, LinieInvestitie, PostPersonal, ProdusMeniu, Program } from '@/lib/financiar';


export type Ch7Tab = 'calculator' | 'meniu' | 'cheltuieli' | 'personal' | 'taxe' | 'investitie' | 'stocuri' | 'cashflow';

export const CH7_TABS: { id: Ch7Tab; label: string }[] = [
  { id: 'investitie', label: '1. Investiție' },
  { id: 'personal',   label: '2. Personal' },
  { id: 'cheltuieli', label: '3. Cheltuieli' },
  { id: 'meniu',      label: '4. Venituri' },
  { id: 'taxe',       label: '5. Taxe' },
  { id: 'stocuri',    label: '6. Marfă' },
  { id: 'calculator', label: '7. Rezultate' },
  { id: 'cashflow',   label: '8. Cash-flow' },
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
  rez, alerte, meniu, setMeniu, produse, setProduse, program, setProgram, propuneEchipa, calcCu, aplicaActiune, anuleazaActiune, poateAnula, personalMinusPosibil, scenariu, locuri, cheltuieli, setCheltuieli, stocuri, setStocuri,
  clientiZi, setClientiZi, pierderiPct, setPierderiPct, rampaMuni, setRampaMuni,
  preDeschidereMuni, setPreDeschidereMuni, angajati, setAngajati,
  salariuMediu, setSalariuMediu,
  personal, setPersonal, investitie, setInvestitie, buget, rezervaRecomandata, grupuriInv, taxe, taxeSetari, setTaxeSetari,
  missionStatus, onConfirmMission, renderBlurred
}: {
  rez: Record<string, unknown>;
  alerte: { id: string; nivel: string; mesaj: string }[];
  meniu: MenuItem[]; setMeniu: (m: MenuItem[]) => void;
  produse: ProdusMeniu[]; setProduse: (p: ProdusMeniu[]) => void; locuri: number;
  program: Program; setProgram: (p: Program) => void; propuneEchipa: () => void;
  calcCu: (m: ModSim) => Record<string, unknown>; aplicaActiune: (id: string) => void; anuleazaActiune: () => void;
  poateAnula: boolean; personalMinusPosibil: boolean; scenariu: string;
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
  const [activeTab, setActiveTab] = useState<Ch7Tab>('investitie');

  const surseFin = [
    ...Object.values(SURSE_FINANCIAR as unknown as Record<string, { titlu: string; url: string }>),
    ...Object.values(SURSE_DETALIAT),
    ...Object.values(TAXE_COMUN.surse as Record<string, { titlu: string; url: string }>),
  ].filter((x, i, arr) => x && x.url && arr.findIndex(y => y.url === x.url) === i);
  const calcProps = {
    rez, buget, locuri,
    clientiZi, setClientiZi, pierderiPct, setPierderiPct, rampaMuni, setRampaMuni,
    preDeschidereMuni, setPreDeschidereMuni, angajati, salariuMediu, missionStatus, onConfirmMission,
    calcCu, aplicaActiune, anuleazaActiune, poateAnula, personalMinusPosibil, scenariu,
    cheltuieli, personal, investitie, produse,
  };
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

      {/* ── Tab: Rezultate ── */}
      {activeTab === 'calculator' && <Calculator {...calcProps} />}

      {/* ── Tab: Meniu ── */}
      {activeTab === 'meniu' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Venituri: de unde vin banii</h2>
          {renderBlurred(
            <>
              <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px' }}>
                Venitul = câți clienți vin × cât lasă fiecare. Mai întâi estimezi clienții, apoi ce vinzi (produse și coșuri), apoi cât durează până se umple localul.
              </p>
              <ClientiCard {...calcProps} />
              {produse.length > 0 && (
                <>
                  <h3 style={{ fontSize: '0.9375rem', margin: '0 0 8px' }}>1. Produsele tale</h3>
                  <ProduseTable produse={produse} onChange={setProduse} />
                  <h3 style={{ fontSize: '0.9375rem', margin: '24px 0 4px' }}>2. Ce cumpără de obicei un client (coșuri)</h3>
                  <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px' }}>
                    Un client comandă de obicei câteva produse împreună. „Mix %” arată ce procent din clienți cumpără acel coș (suma ar trebui să fie 100%).
                    Calculul folosește aceste coșuri, nu produsele luate separat. Dacă modifici manual prețul sau costul unui coș, el nu se mai recalculează din produse.
                  </p>
                </>
              )}
              <MenuTable meniu={meniu} onChange={setMeniu} produse={produse} />
              {meniu.length > 0 && (
                <div style={ch7.menuStats}>
                  <span>Preț mediu ponderat: <strong>{pretMediu.toFixed(2)} lei</strong></span>
                  <span>Food cost mediu: <strong style={{ color: foodCostPct > 40 ? '#E24B4A' : '#111' }}>{foodCostPct.toFixed(1)}%</strong></span>
                </div>
              )}
              <div style={{ marginTop: 16 }}>
                <MissionCard fieldKey="pret_mediu" status={missionStatus.pret_mediu as any} value={Math.round(pretMediu)} onConfirm={(v) => onConfirmMission('pret_mediu', v)} />
              </div>
              <div style={{ marginTop: 24 }}><RampaCard {...calcProps} /></div>
            </>
          )}
        </section>
      )}

      {/* ── Tab: Cheltuieli ── */}
      {activeTab === 'cheltuieli' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Cheltuieli lunare</h2>
          <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px' }}>Aici sunt costurile localului, în afară de salarii (fila 2), marfă (se calculează din meniu) și taxe (fila 5).</p>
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
          {renderBlurred(<PersonalTable personal={personal} onChange={setPersonal} venitLunar={venitLunar} program={program} setProgram={setProgram} propuneEchipa={propuneEchipa} locuri={locuri} />)}
        </section>
      )}

      {/* ── Tab: Investiție ── */}
      {activeTab === 'investitie' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Investiție inițială: ce cumperi înainte să deschizi</h2>
          {renderBlurred(<>
            <InvestitieTable investitie={investitie} onChange={setInvestitie} buget={buget} rezervaRecomandata={rezervaRecomandata} grupuri={grupuriInv} />
            <div style={{ marginTop: 24 }}><PreCard {...calcProps} /></div>
          </>)}
        </section>
      )}

      {/* ── Tab: Stocuri ── */}
      {activeTab === 'stocuri' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Marfă și stocuri</h2>
          {renderBlurred(
            <><PierderiCard {...calcProps} /><div style={{ marginTop: 16 }} />
            <StocuriTable
              stocuri={stocuri}
              consumLunar={Number(rez.consumLunar) || 0}
              capitalBlocat={Number(rez.capitalBlocatStoc) || 0}
              creditFurnizor={Number(rez.creditFurnizor) || 0}
              onChange={setStocuri}
              foodCostPct={foodCostPct}
              venitLunar={venitLunar}
            /></>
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

      <details style={{ marginTop: 32, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 10, padding: '12px 16px' }}>
        <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem' }}>Surse și cum au fost calculate cifrele ({surseFin.length} surse)</summary>
        <p style={{ fontSize: '0.8125rem', color: '#4b5563', lineHeight: 1.5 }}>
          Fiecare rând din tabele arată dacă valoarea e „din sursă” sau „estimat”, cu nota și linkul sursei dedesubt. Valorile „estimat” sunt estimări ale platformei, nu prețuri verificate: înlocuiește-le cu oferte reale.
          Sursele sunt pagini publice (unele cu material de promovare al furnizorilor); prețurile și regulile se schimbă și diferă între localități.
        </p>
        <ul style={{ fontSize: '0.8125rem', lineHeight: 1.7, paddingLeft: 18, margin: 0 }}>
          {surseFin.map(x => (
            <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.titlu}</a></li>
          ))}
        </ul>
      </details>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Chapter 9 content
// ---------------------------------------------------------------------------

