/** @jsxImportSource @/lib/jsx */
'use client';
import { etichete, UNITATE, scenarii, arePropriu, titluCapitol, type DomeniuDash } from '@/lib/domenii';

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
import Calculator, { ModSim, PierderiCard, RampaCard, PreCard } from './Calculator';
import { Alert, Card, CashFlowChart, Slider } from './Widgets';
import { SensRow, SensitivitateSection } from './Sensitivitate';
import { ConfidenceBar, MissionCard } from './Scenariu';
import { cf, ch7 } from './styles';
import { InvestitieTable, PersonalTable, TaxeTable } from './FinanciarTabs';
import type { SetariTaxe, TaxeEfective } from '@/lib/taxe';
import type { Canale } from '@/lib/canale';
import { Rezumat, RezItem } from './Rezumat';
import { CapacitateCard, Capacitate } from './Capacitate';
import { VenituriTab } from './Venituri';
import { zileLucrateLuna } from '@/lib/financiar';
import { SimulareCard, FinantareCard, ScenariuRez } from './Decizie';
import type { Finantare, Verdict } from '@/lib/decizie';
import { serieCuFinantare } from '@/lib/decizie';
import comunTaxe from '@/configs/comun/taxe.json';
import { GrupInvestitie, LinieInvestitie, PostPersonal, ProdusMeniu, Program } from '@/lib/financiar';


export type Ch7Tab = 'calculator' | 'meniu' | 'cheltuieli' | 'personal' | 'taxe' | 'investitie' | 'stocuri' | 'cashflow';

export const CH7_TABS: { id: Ch7Tab; label: string }[] = [
  { id: 'investitie', label: '1. Investiție' },
  { id: 'personal',   label: '2. Personal' },
  { id: 'cheltuieli', label: '3. Cheltuieli' },
  { id: 'meniu',      label: '4. Venituri' },
  { id: 'taxe',       label: '5. Taxe' },
  { id: 'stocuri',    label: '6. Marfă' },
  { id: 'calculator', label: '7. Simulare generală' },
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
  rez, alerte, meniu, setMeniu, produse, setProduse, program, setProgram, canale, setCanale, costLivrari, mergiLocal, maxClienti, domeniu, venituriDomeniu, capacitate, setCapacitate, suprafata, locuriImplicit, echipaPentru, finantare, setFinantare, verdict, scenariiDecizie, propuneEchipa, calcCu, aplicaActiune, anuleazaActiune, poateAnula, personalMinusPosibil, scenariu, locuri, cheltuieli, setCheltuieli, stocuri, setStocuri,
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
  canale: Canale; setCanale: (c: Canale) => void; costLivrari: number;
  mergiLocal: () => void; maxClienti: number; domeniu: DomeniuDash; venituriDomeniu: React.ReactNode;
  capacitate: Capacitate; setCapacitate: (c: Capacitate) => void; suprafata: number; locuriImplicit: number; echipaPentru: (l: number) => PostPersonal[];
  finantare: Finantare; setFinantare: (f: Finantare) => void; verdict: Verdict; scenariiDecizie: ScenariuRez[];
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
  const [invFaraTva, setInvFaraTva] = useState(true);
  const [cfScen, setCfScen] = useState<'pesimist' | 'realist' | 'optimist'>('realist');
  const [cotaInv, setCotaInv] = useState<number>(comunTaxe.tva.standard.valoare);
  const radRef = useRef<HTMLDivElement>(null);
  // Pe mobil, tabelele devin carduri: punem eticheta coloanei pe fiecare celula
  useEffect(() => {
    const root = radRef.current;
    if (!root) return;
    const eticheteaza = () => {
      root.querySelectorAll('table').forEach(tb => {
        if (tb.classList.contains('nu-carduri')) return;
        tb.classList.add('rt');
        const ths = Array.from(tb.querySelectorAll('thead th')).map(h => (h.textContent || '').trim());
        tb.querySelectorAll('tbody tr').forEach(tr => {
          let i = 0;
          Array.from(tr.children).forEach(td => {
            const span = Number(td.getAttribute('colspan') || 1);
            const val = span > 1 ? '' : ths[i] || '';
            if (td.getAttribute('data-l') !== val) td.setAttribute('data-l', val);
            i += span;
          });
        });
      });
    };
    eticheteaza();
    const mo = new MutationObserver(eticheteaza);
    mo.observe(root, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, []);
  const mergi = (t: Ch7Tab) => {
    setActiveTab(t);
    setTimeout(() => window.scrollTo({ top: (radRef.current?.getBoundingClientRect().top ?? 0) + window.scrollY - 4, behavior: 'smooth' }), 30);
  };

  const calcProps = {
    rez, buget, locuri,
    clientiZi, setClientiZi, pierderiPct, setPierderiPct, rampaMuni, setRampaMuni,
    preDeschidereMuni, setPreDeschidereMuni, angajati, salariuMediu, missionStatus, onConfirmMission,
    calcCu, aplicaActiune, anuleazaActiune, poateAnula, personalMinusPosibil, scenariu,
    cheltuieli, personal, investitie, produse, costLivrari, canale, domeniu,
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

  const lei = (n: number) => `${fmt(n)} lei`;
  const totInv = investitie.reduce((a, x) => a + (Number(x.valoare) || 0), 0);
  const persCost = personal.reduce((a, x) => a + (Number(x.nr) || 0) * (Number(x.brut) || 0) * 1.0225, 0);
  const persN = personal.reduce((a, x) => a + (Number(x.nr) || 0), 0);
  const chirieVal = cheltuieli.filter(c => c.tip !== 'pct_venit' && /^(chirie|taxă loc)/i.test((c.nume || '').trim())).reduce((a, c) => a + (Number(c.valoare) || 0), 0);
  const impozitLuna = Math.max(0, (Number(rez.profitOperational) || 0) - profitNet);
  const ramasBuget = buget - totInv;
  const cashMinim = Number(rez.cashMinim) || 0;
  const lunaBe = rez.lunaBreakeven as number | null;
  const lunaRec = rez.lunaRecuperare as number | null;
  const pctDinVenit = (v: number) => (venitLunar > 0 ? `${((v / venitLunar) * 100).toFixed(0)}% din venit` : '');
  const rezumate: Partial<Record<Ch7Tab, RezItem[]>> = {
    investitie: [
      { label: 'Total investiție', value: lei(totInv), tone: 'acc' },
      { label: 'Buget disponibil', value: lei(buget) },
      { label: 'Rămas pentru capital de lucru', value: lei(ramasBuget), tone: ramasBuget < 0 ? 'bad' : 'ok' },
      { label: 'Rezervă recomandată', value: lei(rezervaRecomandata), sub: 'orientativ' },
    ],
    personal: [
      { label: 'Angajați', value: String(persN) },
      { label: 'Cost total pe lună', value: lei(persCost), tone: 'acc', sub: 'cu contribuții' },
      { label: 'Din venit', value: venitLunar > 0 ? `${((persCost / venitLunar) * 100).toFixed(0)}%` : '–', tone: domeniu === 'restaurant' && venitLunar > 0 && persCost / venitLunar > 0.35 ? 'bad' : undefined, sub: domeniu === 'restaurant' ? 'reper general 25–32%' : undefined },
      { label: 'Program', value: `${program.zile} zile × ${program.ore} h` },
    ],
    cheltuieli: [
      { label: 'Cheltuieli pe lună (fără personal și marfă)', value: lei(Math.max(0, totalCheltuieli)), tone: 'acc', sub: pctDinVenit(totalCheltuieli) },
      { label: 'Chirie', value: lei(chirieVal), sub: pctDinVenit(chirieVal) },
      { label: 'Venit estimat pe lună', value: lei(venitLunar) },
    ],
    meniu: [
      { label: etichete(domeniu).volum, value: UNITATE[domeniu].per === 'an' ? fmt(Math.round(Number(rez.clientiZiFinal) || 0)) : UNITATE[domeniu].per === 'lună' ? (clientiZi * zileLucrateLuna(program)).toFixed(1).replace('.', ',') : domeniu === 'restaurant' ? String(Math.round(clientiZi)) : clientiZi.toFixed(1).replace('.', ',') },
      { label: etichete(domeniu).pret, value: `${pretMediu.toFixed(0)} lei` },
      { label: domeniu === 'restaurant' ? 'Cost marfă' : 'Cost direct pe unitate', value: `${foodCostPct.toFixed(0)}%`, tone: foodCostPct > (domeniu === 'restaurant' ? 40 : 100) ? 'bad' : undefined, sub: 'din preț' },
      { label: 'Venit pe lună', value: lei(venitLunar), tone: 'acc' },
    ],
    taxe: [
      { label: 'TVA de plătit pe lună', value: lei(Number(rez.tvaPlataLunar) || 0) },
      { label: 'Impozit pe lună', value: lei(impozitLuna) },
      { label: 'Profit net pe lună', value: lei(profitNet), tone: profitNet >= 0 ? 'ok' : 'bad' },
    ],
    stocuri: [
      { label: 'Cost marfă', value: `${foodCostPct.toFixed(0)}%`, sub: 'din preț' },
      { label: 'Pierderi', value: `${pierderiPct}%`, sub: 'din marfă' },
      { label: 'Bani blocați în stoc', value: lei(Number(rez.capitalBlocatStoc) || 0) },
      { label: 'Credit de la furnizori', value: lei(Number(rez.creditFurnizor) || 0) },
    ],
    cashflow: [
      { label: 'Cel mai mic sold', value: lei(cashMinim), tone: cashMinim >= 0 ? 'ok' : 'bad' },
      { label: 'Primul profit în luna', value: lunaBe == null ? 'nu apare' : String(lunaBe) },
      { label: 'Investiția se recuperează în', value: lunaRec == null ? (arePropriu(domeniu) ? 'peste 5 ani' : 'peste 3 ani') : `${lunaRec} luni` },
      { label: 'Prag de rentabilitate', value: pragRupere == null ? '–' : domeniu === 'restaurant' ? `${Math.round(pragRupere)} clienți/zi` : UNITATE[domeniu].per === 'an' ? fmt(Math.round(pragRupere)) : UNITATE[domeniu].per === 'lună' ? `${(pragRupere * zileLucrateLuna(program)).toFixed(1).replace('.', ',')} ${UNITATE[domeniu].plural}/lună` : `${Math.round(pragRupere)} ${UNITATE[domeniu].plural}/zi`, sub: domeniu === 'agro' ? `tu ai estimat ${fmt(Math.round(Number(rez.clientiZiFinal) || 0))}` : `tu ai estimat ${Math.round(clientiZi)}` },
    ],
  };
  const sce = scenarii(domeniu);
  const propriu = arePropriu(domeniu);
  const cuMarfa = domeniu === 'restaurant' || domeniu === 'retail' || domeniu === 'magazin';
  const numeTab = (t: { id: Ch7Tab; label: string }) => t.id === 'stocuri' && !cuMarfa ? '6. Costuri' : t.label;
  const sprijin = Number(rez.sprijinLunar) || 0;
  const urmator = CH7_TABS[CH7_TABS.findIndex(t => t.id === activeTab) + 1];

  return (
    <div style={ch7.wrap} className="ch7-wrap" ref={radRef}>
      {/* ── Bară fixă: rezultat live + taburi ── */}
      <div className="ch7-sticky">
        <div className="live-pill">
          <button type="button" onClick={() => mergi('calculator')} title="Vezi simularea generală" className="lp-calc"
            style={{ border: 0, background: 'transparent', color: '#475569', padding: 0, fontSize: '0.8125rem', cursor: 'pointer', fontFamily: 'inherit', minHeight: 0, textAlign: 'left' }}>
            Încasări {lei(venitLunar + sprijin)} − cheltuieli {lei(Math.max(0, venitLunar + sprijin - profitNet))} =
          </button>
          <span>
            <span className="dot" style={{ background: profitNet >= 0 ? '#22c55e' : '#ef4444' }} />
            <strong style={{ color: profitNet >= 0 ? '#15803d' : '#dc2626' }}>{profitNet >= 0 ? 'profit' : 'pierdere'} {lei(Math.abs(profitNet))}<span style={{ fontWeight: 400, fontSize: '0.75rem' }}> / lună</span></strong>
          </span>
        </div>
        <div className="ch7-tab-bar t7grid">
          {CH7_TABS.map((tab, i) => {
            const activ = activeTab === tab.id;
            const scurt = numeTab(tab).replace(/^\d+\.\s*/, '').replace(' generală', '');
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`t7${activ ? ' on' : ''}`} aria-current={activ ? 'step' : undefined} title={numeTab(tab)}>
                <span className="t7n">{i + 1}</span>
                <span className="t7l">{scurt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {rezumate[activeTab] && <Rezumat items={rezumate[activeTab]!} />}

      {/* ── Tab: Rezultate ── */}
      {activeTab === 'calculator' && (
        <>
          <Calculator {...calcProps} decizie={<SimulareCard rez={rez} personalCost={persCost} investitie={totInv} v={verdict} scenarii={scenariiDecizie} mergi={mergi} domeniu={domeniu} zileLuna={zileLucrateLuna(program)} />} />
          <details style={{ ...ch7.panelFull, padding: 16 }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.9375rem' }}>Verdict detaliat și încrederea în date</summary>
            <div style={{ marginTop: 14 }}>
              <ConfidenceBar missionStatus={missionStatus} sensibilitate={(rez.sensibilitate as SensRow[]) || []} />
              {alerte.length > 0 && (
                <div style={{ display: 'grid', gap: 8, marginTop: 14 }}>
                  {alerte.map((al) => <Alert key={al.id} id={al.id} nivel={al.nivel} mesaj={al.mesaj} />)}
                </div>
              )}
            </div>
          </details>
        </>
      )}

      {/* ── Tab: Meniu ── */}
      {activeTab === 'meniu' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Venituri: de unde vin banii</h2>
          {renderBlurred(
            <>
              {venituriDomeniu ?? <VenituriTab rez={rez} clientiZi={clientiZi} setClientiZi={setClientiZi} program={program} zileLuna={zileLucrateLuna(program)} locuri={locuri}
                produse={produse} meniu={meniu} canale={canale} setCanale={setCanale} missionStatus={missionStatus} onConfirmMission={onConfirmMission}
                cotaTva={taxe.cotaTva} platitorTva={taxe.platitorTva} maxClienti={maxClienti} mergiLocal={mergiLocal}
                rampa={<RampaCard {...calcProps} />}
                meniuTabele={<>
                  {produse.length > 0 && <>
                    <h4 style={{ fontSize: '0.9375rem', margin: '0 0 8px' }}>Produsele tale</h4>
                    <ProduseTable produse={produse} onChange={setProduse} />
                    <h4 style={{ fontSize: '0.9375rem', margin: '20px 0 4px' }}>Ce cumpără de obicei un client (coșuri)</h4>
                    <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px' }}>„Mix %” arată ce procent din clienți cumpără acel coș (suma ar trebui să fie 100%).</p>
                  </>}
                  <MenuTable meniu={meniu} onChange={setMeniu} produse={produse} />
                  {meniu.length > 0 && (
                    <div style={ch7.menuStats}>
                      <span>Bon mediu: <strong>{pretMediu.toFixed(2)} lei</strong></span>
                      <span>Cost marfă: <strong style={{ color: foodCostPct > 40 ? '#E24B4A' : '#111' }}>{foodCostPct.toFixed(1)}%</strong> din preț</span>
                    </div>
                  )}
                </>} />}
            </>
          )}
        </section>
      )}

      {/* ── Tab: Cheltuieli ── */}
      {activeTab === 'cheltuieli' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Cheltuieli lunare</h2>
          <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px' }}>Aici sunt cheltuielile lunare, în afară de salarii (fila 2), costurile directe (se calculează din Venituri) și taxe (fila 5).</p>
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
          <div style={{ border: '1px solid #99f6e4', background: '#f0fdfa', borderRadius: 12, padding: '12px 14px', marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: '0.875rem' }}>
            <span>{etichete(domeniu).personal}</span>
            <button type="button" onClick={mergiLocal} style={{ border: 0, background: '#0f766e', color: '#fff', borderRadius: 8, padding: '8px 14px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>{domeniu === 'restaurant' ? 'Deschide Localul tău →' : `Deschide ${titluCapitol(0, '', domeniu)} →`}</button>
          </div>
          {renderBlurred(<PersonalTable rest={domeniu === 'restaurant'} personal={personal} onChange={setPersonal} venitLunar={venitLunar} program={program} setProgram={setProgram} propuneEchipa={propuneEchipa} locuri={locuri} />)}
        </section>
      )}

      {/* ── Tab: Investiție ── */}
      {activeTab === 'investitie' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>Investiție inițială: ce cumperi înainte să deschizi</h2>
          {renderBlurred(<>
            <InvestitieTable investitie={investitie} onChange={setInvestitie} buget={buget} rezervaRecomandata={rezervaRecomandata} grupuri={grupuriInv} />
            {!propriu && <div style={{ marginTop: 24 }}><PreCard {...calcProps} /></div>}
            <div style={{ marginTop: 16 }}><FinantareCard f={finantare} setF={setFinantare} v={verdict} buget={buget} invTot={totInv} /></div>
            <details style={{ marginTop: 20, background: '#f8fafc', border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 14px' }}>
              <summary style={{ cursor: 'pointer', fontWeight: 600, fontSize: '0.9375rem' }}>Avansat: TVA pe investiție</summary>
              <div style={{ marginTop: 12, fontSize: '0.875rem', lineHeight: 1.6 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input type="checkbox" checked={invFaraTva} onChange={e => setInvFaraTva(e.target.checked)} style={{ width: 18, height: 18 }} />
                  Prețurile din listă sunt fără TVA
                </label>
                <label style={{ display: 'block', margin: '10px 0', maxWidth: 220 }}>
                  <span style={{ fontSize: '0.8125rem', color: '#374151' }}>Cota TVA pe echipamente și amenajări (%)</span>
                  <input type="number" min={0} max={30} value={cotaInv} onChange={e => setCotaInv(Math.max(0, Number(e.target.value) || 0))} style={{ width: '100%', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, boxSizing: 'border-box' }} />
                </label>
                {invFaraTva ? (() => {
                  const tvaInv = totInv * (cotaInv / 100);
                  return taxe.platitorTva ? (
                    <p style={{ margin: 0 }}>La început plătești cu TVA: <strong>{lei(totInv + tvaInv)}</strong> (din care TVA <strong>{lei(tvaInv)}</strong>). Fiind plătitor de TVA, o parte din TVA se poate deduce ulterior, dar banii trebuie să-i ai la început.</p>
                  ) : (
                    <p style={{ margin: 0 }}>Nefiind plătitor de TVA, nu poți deduce TVA-ul: investiția costă de fapt circa <strong>{lei(totInv + tvaInv)}</strong> (TVA <strong>{lei(tvaInv)}</strong>).</p>
                  );
                })() : <p style={{ margin: 0 }}>Prețurile includ deja TVA, deci totalul din listă e suma pe care o plătești.</p>}
                <p style={{ margin: '8px 0 0', fontSize: '0.75rem', color: '#6b7280' }}>Calcul informativ: nu schimbă rezultatele de mai sus. Cota standard de 21% e cea din configurarea platformei; verifică la contabil.</p>
              </div>
            </details>
          </>)}
        </section>
      )}

      {/* ── Tab: Stocuri ── */}
      {activeTab === 'stocuri' && (
        <section style={ch7.panelFull}>
          <h2 style={ch7.panelTitle}>{cuMarfa ? 'Marfă și stocuri' : 'Costuri directe'}</h2>
          {propriu ? (
            <div style={{ background: '#f8fafc', borderRadius: 12, padding: 16, lineHeight: 1.6 }}>
              <strong>{etichete(domeniu).marfa}:</strong> {lei(Number(rez.consumLunar) || 0)} pe lună, adică {foodCostPct.toFixed(0)}% din venit.
              <p style={{ margin: '8px 0 0', fontSize: '0.875rem', color: '#4b5563' }}>Se calculează singure din ce ai pus în Venituri; acolo le schimbi.</p>
              <button type="button" onClick={() => mergi('meniu')} style={{ marginTop: 10, border: '1px solid #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '8px 14px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Mergi la Venituri →</button>
            </div>
          ) : renderBlurred(
            <>{domeniu === 'retail' ? <p style={{ fontSize: '0.875rem', color: '#4b5563' }}>Zilele de stoc, termenul la furnizori și pierderile vin din Venituri, pe fiecare categorie de produse; acolo le schimbi.</p> : <PierderiCard {...calcProps} />}<div style={{ marginTop: 16 }} />
            <StocuriTable rest={domeniu === 'restaurant'}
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
          {domeniu === 'restaurant' && renderBlurred(
            <CashFlowIndicators
              pragRupere={pragRupere}
              cashMinim={rez.cashMinim as number}
              venitLunar={venitLunar}
              totalCheltuieli={totalCheltuieli}
              profitNet={profitNet}
              serieCash={serieCash}
            />
          )}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 6, margin: '0 0 10px' }}>
            {([['pesimist', sce.btnProst, ''], ['realist', 'Estimarea ta', ''], ['optimist', sce.btnBun, '']] as const).map(([id, t, n]) => (
              <button key={id} type="button" onClick={() => setCfScen(id)} className={`t7${cfScen === id ? ' on' : ''}`}>
                <span className="t7l" style={{ whiteSpace: 'normal', textAlign: 'center' }}>{t}{n ? ` (${n})` : ''}</span>
              </button>
            ))}
          </div>
          <CashFlowChart titlu={`Bani în cont, lună cu lună (${cfScen === 'realist' ? 'estimarea ta' : cfScen === 'pesimist' ? sce.prost : sce.bun}${finantare.credit + finantare.alteSurse > 0 ? ', cu finanțarea inclusă' : ''})`}
            serie={serieCuFinantare(((cfScen === 'realist' ? rez : (calcCu ? calcCu({ scen: cfScen }) : rez)).serieCash as CashPoint[]) || [], finantare) as CashPoint[]} />
          {!propriu && renderBlurred(<SensitivitateSection rows={(rez.sensibilitate as SensRow[]) ?? []} />)}
        </div>
      )}

      {urmator && (
        <button type="button" className="next-step" onClick={() => mergi(urmator.id)}>
          Pasul următor: {numeTab(urmator).replace(/^\d+\.\s*/, '')} →
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Chapter 9 content
// ---------------------------------------------------------------------------

