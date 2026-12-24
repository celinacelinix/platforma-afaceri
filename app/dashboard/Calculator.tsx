/** @jsxImportSource @/lib/jsx */
'use client';
import { etichete, UNITATE, scenarii as scenariiDom, arePropriu, type DomeniuDash } from '@/lib/domenii';
import type { LunaProiectie } from '@/lib/decizie';

import React from 'react';
import { fmt } from './shared';
import { Slider } from './Widgets';
import { MissionCard } from './Scenariu';
import { ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { Canale, LUNI, aplicaCanale } from '@/lib/canale';
import { ACCENT } from './shared';

export type ModSim = { clienti?: number; pret?: number; marfa?: number; chirie?: number; personalMinus?: boolean; scen?: 'pesimist' | 'realist' | 'optimist' };

type Props = {
  domeniu?: DomeniuDash;
  rez: Record<string, unknown>;
  buget: number;
  locuri: number;
  clientiZi: number; setClientiZi: (v: number) => void;
  pierderiPct: number; setPierderiPct: (v: number) => void;
  rampaMuni: number; setRampaMuni: (v: number) => void;
  preDeschidereMuni: number; setPreDeschidereMuni: (v: number) => void;
  angajati: number; salariuMediu: number;
  missionStatus: Record<string, string>;
  onConfirmMission: (key: string, val: number) => void;
  calcCu?: (m: ModSim) => Record<string, unknown>;
  aplicaActiune?: (id: string) => void;
  anuleazaActiune?: () => void;
  poateAnula?: boolean;
  personalMinusPosibil?: boolean;
  cheltuieli?: { nume: string; categorie: string; valoare: number; tip: string; origine?: string }[];
  personal?: { nr: number; brut: number; origine?: string }[];
  investitie?: { origine?: string }[];
  produse?: unknown[];
  scenariu?: string;
  costLivrari?: number;
  canale?: Canale;
  decizie?: React.ReactNode;
};

const card: React.CSSProperties = {
  background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: 20, marginBottom: 16,
};
const qTitle: React.CSSProperties = { fontSize: '1rem', fontWeight: 600, margin: '0 0 4px', color: '#111' };
const qHelp: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 14px', lineHeight: 1.5 };
const note: React.CSSProperties = { fontSize: '0.8125rem', color: '#374151', margin: '10px 0 0', lineHeight: 1.5, background: '#f9fafb', borderRadius: 8, padding: '8px 12px' };

function Big({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'bad' | 'neutral' }) {
  const color = tone === 'ok' ? '#166534' : tone === 'bad' ? '#b91c1c' : '#111';
  const bg = tone === 'ok' ? '#f0fdf4' : tone === 'bad' ? '#fef2f2' : '#f9fafb';
  return (
    <div style={{ background: bg, borderRadius: 10, padding: '12px 14px', flex: '1 1 160px', minWidth: 140 }}>
      <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: '1.25rem', fontWeight: 700, color }}>{value}</div>
    </div>
  );
}

export function ClientiCard(p: Props) {
  const { rez } = p;
  const pretMediu = (rez.meniu as { pretMediu: number }).pretMediu || 0;
  const foodCost = (rez.meniu as { foodCostPct: number }).foodCostPct || 0;
  const plafon = rez.plafonFizic as number | undefined;
  const rotatii = p.locuri > 0 ? p.clientiZi / p.locuri : 0;
  const incasariZi = p.clientiZi * pretMediu;
  void foodCost; void plafon; void rotatii; void incasariZi;
  return (
    <>
      <div style={card}>
        <h3 style={qTitle}>Câți clienți intră într-o zi obișnuită?</h3>
        <p style={qHelp}>
          Un client = o persoană care mănâncă la tine. Dacă nu ești sigur, pornește de la valoarea propusă și apoi verifică-o (vezi mai jos).
        </p>
        <Slider id="clienti-zi" label="Clienți pe zi" min={10} max={250} step={5} value={p.clientiZi} unit="clienți" onChange={p.setClientiZi} />
        <div style={note}>
          {p.locuri > 0 ? <>Localul are aproximativ <strong>{p.locuri} locuri</strong>. {p.clientiZi} clienți pe zi înseamnă că fiecare loc se ocupă de circa{' '}
          <strong>{rotatii.toFixed(1).replace('.', ',')} ori pe zi</strong>.</> : <>{p.clientiZi} clienți pe zi.</>} Fiecare client lasă în medie <strong>{pretMediu.toFixed(0)} lei</strong>,
          deci încasezi aproximativ <strong>{fmt(incasariZi)} lei pe zi</strong> (cu TVA inclus în prețuri).
          {typeof plafon === 'number' && plafon > 0 && p.clientiZi > plafon && (
            <span style={{ color: '#b91c1c' }}> Atenție: peste ce încap fizic locurile tale ({fmt(plafon)} clienți/zi).</span>
          )}
        </div>
        <div style={{ marginTop: 12 }}>
          <MissionCard fieldKey="clienti_zi" status={p.missionStatus.clienti_zi as never} value={p.clientiZi} onConfirm={(v) => p.onConfirmMission('clienti_zi', v)} />
        </div>
      </div>

    </>
  );
}

export function PierderiCard(p: Props) {
  const { rez } = p;
  const pretMediu = (rez.meniu as { pretMediu: number }).pretMediu || 0;
  const foodCost = (rez.meniu as { foodCostPct: number }).foodCostPct || 0;
  const plafon = rez.plafonFizic as number | undefined;
  const rotatii = p.locuri > 0 ? p.clientiZi / p.locuri : 0;
  const incasariZi = p.clientiZi * pretMediu;
  void foodCost; void plafon; void rotatii; void incasariZi;
  return (
    <>
      <div style={card}>
        <h3 style={qTitle}>{(p.domeniu ?? 'restaurant') === 'restaurant' ? 'Cât din mâncare se strică sau se aruncă?' : 'Cât se pierde din materiale și consumabile?'}</h3>
        <p style={qHelp}>{(p.domeniu ?? 'restaurant') === 'restaurant' ? 'Se mai întâmplă: porții greșite, produse expirate, mâncare neconsumată. La început e normal să fie mai mult.' : 'Greșeli, produse stricate sau expirate, consum peste plan.'}</p>
        <Slider id="pierderi" label={(p.domeniu ?? 'restaurant') === 'restaurant' ? 'Mâncare irosită' : 'Pierderi'} min={0} max={20} step={0.5} value={p.pierderiPct} unit="%" onChange={p.setPierderiPct} />
        <div style={note}>
          Din fiecare 100 lei de marfă cumpărată, aproximativ <strong>{p.pierderiPct.toFixed(1).replace('.', ',')} lei</strong> se pierd.
          Costul direct mediu e <strong>{foodCost.toFixed(0)}%</strong> din preț.
        </div>
      </div>

    </>
  );
}

export function RampaCard(p: Props) {
  const { rez } = p;
  const pretMediu = (rez.meniu as { pretMediu: number }).pretMediu || 0;
  const foodCost = (rez.meniu as { foodCostPct: number }).foodCostPct || 0;
  const plafon = rez.plafonFizic as number | undefined;
  const rotatii = p.locuri > 0 ? p.clientiZi / p.locuri : 0;
  const incasariZi = p.clientiZi * pretMediu;
  void foodCost; void plafon; void rotatii; void incasariZi;
  return (
    <>
      <div style={card}>
        <h3 style={qTitle}>{(p.domeniu ?? 'restaurant') === 'restaurant' ? 'În câte luni se umple localul?' : 'În câte luni ajungi la volumul estimat?'}</h3>
        <p style={qHelp}>
          Clienții nu vin toți din prima zi. La început sunt mai puțini, apoi crește până la numărul de mai sus. Cu cât pui mai multe luni,
          cu atât planul e mai prudent.
        </p>
        <Slider id="rampa" label="Luni până la clientela de la întrebarea 1" min={1} max={12} step={1} value={p.rampaMuni} unit="luni" onChange={p.setRampaMuni} />
      </div>

    </>
  );
}

export function PreCard(p: Props) {
  const { rez } = p;
  const pretMediu = (rez.meniu as { pretMediu: number }).pretMediu || 0;
  const foodCost = (rez.meniu as { foodCostPct: number }).foodCostPct || 0;
  const plafon = rez.plafonFizic as number | undefined;
  const rotatii = p.locuri > 0 ? p.clientiZi / p.locuri : 0;
  const incasariZi = p.clientiZi * pretMediu;
  void foodCost; void plafon; void rotatii; void incasariZi;
  return (
    <>
      <div style={card}>
        <h3 style={qTitle}>Câte luni plătești înainte să deschizi?</h3>
        <p style={qHelp}>
          Cât timp amenajezi și obții autorizațiile, plătești deja chirie și alte costuri, dar nu încasezi nimic. Pune 0 dacă începi direct.
        </p>
        <Slider id="pre-deschidere" label="Luni de pregătire fără încasări" min={0} max={6} step={1} value={p.preDeschidereMuni} unit="luni" onChange={p.setPreDeschidereMuni} />
      </div>

    </>
  );
}

const CAM = 1.0225;
const lei = (n: number) => `${fmt(n)} lei`;

function Rand({ nume, lunar, venit, bold, indent }: { nume: string; lunar: number; venit: number; bold?: boolean; indent?: boolean }) {
  return (
    <tr style={{ borderTop: bold ? '2px solid #e5e7eb' : '1px solid #f3f4f6' }}>
      <td style={{ padding: '8px 6px', fontWeight: bold ? 700 : 400, paddingLeft: indent ? 18 : 6 }}>{nume}</td>
      <td style={{ padding: '8px 6px', textAlign: 'right', fontWeight: bold ? 700 : 400, whiteSpace: 'nowrap' }}>{lei(lunar)}</td>
      <td style={{ padding: '8px 6px', textAlign: 'right', fontWeight: bold ? 700 : 400, whiteSpace: 'nowrap' }}>{lei(lunar * 12)}</td>
      <td style={{ padding: '8px 6px', textAlign: 'right', color: '#6b7280', whiteSpace: 'nowrap' }}>{venit > 0 ? ((lunar / venit) * 100).toFixed(0) : '—'}%</td>
    </tr>
  );
}

export default function Calculator(p: Props) {
  const { rez } = p;
  const dom: DomeniuDash = p.domeniu ?? 'restaurant';
  const rest = dom === 'restaurant', propriu = arePropriu(dom), et = etichete(dom), sce = scenariiDom(dom);
  const numeMarfa = rest || dom === 'retail' ? 'Marfă' : 'Costuri directe', numeChirie = dom === 'agro' ? 'Arendă' : 'Chirie';
  const luniProprii = (rez.luniProiectie as LunaProiectie[] | undefined)?.slice(0, 12);
  const sprijin = Number(rez.sprijinLunar) || 0;
  const venit = Number(rez.venitLunar) || 0;
  const profit = Number(rez.profitNet) || 0;
  const prag = rez.pragRupere as number | null;
  const cashMinim = Number(rez.cashMinim) || 0;
  const lunaCashMinim = rez.lunaCashMinim as number | null;
  const lunaBe = rez.lunaBreakeven as number | null;
  const lunaRec = rez.lunaRecuperare as number | null;
  const invTot = Number(rez.investitieTotala) || 0;
  const marfa = Number(rez.consumLunar) || 0;
  const tva = Number(rez.tvaPlataLunar) || 0;
  const impozit = Math.max(0, (Number(rez.profitOperational) || 0) - profit);
  const personalCost = (p.personal ?? []).reduce((s, x) => s + (Number(x.nr) || 0) * (Number(x.brut) || 0) * CAM, 0);
  const ch = p.cheltuieli ?? [];
  const chirie = rez.chirieLunar != null ? Number(rez.chirieLunar) : ch.filter(c => c.tip !== 'pct_venit' && /^chirie/i.test(c.nume.trim())).reduce((s, c) => s + (Number(c.valoare) || 0), 0);
  const lista = (c: { valoare: number; tip: string }) => (c.tip === 'pct_venit' ? (venit * (Number(c.valoare) || 0)) / 100 : Number(c.valoare) || 0);
  const alteTotal = propriu ? Math.max(0, venit + sprijin - marfa - personalCost - chirie - (Number(rez.profitOperational) || 0)) : ch.reduce((s, c) => s + lista(c), 0) - chirie + (p.costLivrari ?? 0);
  const totalCheltuieli = marfa + personalCost + chirie + alteTotal;
  const dinSut = venit > 0 ? (profit / venit) * 100 : 0;
  const bugetOk = cashMinim >= 0;
  const lipsa = cashMinim < 0 ? -cashMinim : 0;
  const pctPersonal = venit > 0 ? (personalCost / venit) * 100 : 0;
  const pctMarfa = venit > 0 ? (marfa / venit) * 100 : 0;

  // Semafor
  let stare: 'verde' | 'galben' | 'rosu' = 'rosu';
  let titlu = 'Planul nu iese pe plus';
  if (profit > 0) {
    if (bugetOk && dinSut >= 3 && lunaRec !== null && lunaRec <= 36) { stare = 'verde'; titlu = 'Planul iese pe plus'; }
    else { stare = 'galben'; titlu = 'Planul iese pe plus, dar cu riscuri'; }
  }
  const culori = { verde: ['#f0fdf4', '#86efac', '#166534'], galben: ['#fffbeb', '#fcd34d', '#92400e'], rosu: ['#fef2f2', '#fca5a5', '#b91c1c'] }[stare];
  const probleme: string[] = [];
  if (profit <= 0) probleme.push(`Cheltuielile depășesc încasările cu ${fmt(Math.abs(profit))} lei pe lună.`);
  if (!bugetOk) probleme.push(`Bugetul nu ajunge: în cel mai greu moment lipsesc ${fmt(lipsa)} lei.`);
  if (pctPersonal > 35) probleme.push(`Personalul costă ${pctPersonal.toFixed(0)}% din venit (un reper general e 25–32%).`);
  if (pctMarfa > 38) probleme.push(`Marfa costă ${pctMarfa.toFixed(0)}% din venit.`);
  if (profit > 0 && lunaRec === null) probleme.push('Investiția nu se recuperează în perioada calculată.');

  // Ce-ar fi dacă
  const calc = p.calcCu;
  const dif = (m: ModSim) => {
    if (!calc) return 0;
    const r = calc(m);
    return (Number(r.profitNet) || 0) - profit;
  };
  const actiuniBrut = propriu ? [
    { id: 'pret', text: 'Crești prețurile cu 5%', mod: { pret: 1.05 }, ok: true },
    { id: 'clienti', text: dom === 'agro' ? 'Produci cu 10% mai mult pe unitate' : 'Ai cu 10% mai mulți clienți sau comenzi', mod: { clienti: 1.1 }, ok: true },
  ] : !rest ? [
    { id: 'pret', text: 'Crești prețurile cu 5%', mod: { pret: 1.05 }, ok: true },
    { id: 'marfa', text: 'Scazi costurile directe cu 5%', mod: { marfa: 0.95 }, ok: true },
    { id: 'clienti', text: `Ai cu 10% mai mult volum (${UNITATE[dom].plural})`, mod: { clienti: 1.1 }, ok: true },
    { id: 'personal', text: 'Ai un angajat mai puțin', mod: { personalMinus: true }, ok: !!p.personalMinusPosibil },
  ] : [
    { id: 'pret', text: 'Crești prețurile din meniu cu 5%', mod: { pret: 1.05 }, ok: true },
    { id: 'marfa', text: 'Reduci costul mărfii cu 5% (furnizori, porții, mai puține pierderi)', mod: { marfa: 0.95 }, ok: true },
    { id: 'clienti', text: 'Aduci 10% mai mulți clienți (marketing, livrări, program prelungit)', mod: { clienti: 1.1 }, ok: true },
    { id: 'personal', text: 'Ai un angajat mai puțin (de ex. un ospătar)', mod: { personalMinus: true }, ok: !!p.personalMinusPosibil },
  ];
  const actiuni = actiuniBrut.map(x => ({ ...x, delta: x.ok ? dif(x.mod as ModSim) : 0 }));
  const stres = (propriu ? [
    { text: dom === 'agro' ? 'Produci cu 20% mai puțin' : 'Ai cu 20% mai puțini clienți sau comenzi', mod: { clienti: 0.8 } },
    { text: 'Prețurile scad cu 5%', mod: { pret: 0.95 } },
    { text: 'Prețurile scad cu 15%', mod: { pret: 0.85 } },
  ] : [
    { text: rest ? 'Vin cu 20% mai puțini clienți' : `Ai cu 20% mai puțin volum (${UNITATE[dom].plural})`, mod: { clienti: 0.8 } },
    { text: 'Chiria crește cu 20%', mod: { chirie: 1.2 } },
    { text: rest ? 'Marfa se scumpește cu 10%' : 'Costurile directe cresc cu 10%', mod: { marfa: 1.1 } },
    { text: 'Scazi prețurile cu 5% ca să atragi clienți', mod: { pret: 0.95 } },
  ]).map(x => ({ ...x, profit: calc ? Number(calc(x.mod as ModSim).profitNet) || 0 : 0 }));
  const scenarii = (['pesimist', 'realist', 'optimist'] as const).map(sc => {
    const r = calc ? calc({ scen: sc }) : rez;
    return {
      sc, eticheta: sc === 'pesimist' ? 'Dacă merge prost' : sc === 'realist' ? 'Estimarea de bază' : 'Dacă merge bine',
      nota: sc === 'pesimist' ? sce.prost : sc === 'realist' ? 'cifrele estimate de tine' : sce.bun,
      venit: Number(r.venitLunar) || 0, profit: Number(r.profitNet) || 0,
      rec: r.lunaRecuperare as number | null, cash: Number(r.cashMinim) || 0,
    };
  });

  // Cât din cifre sunt estimate
  const toate = [...(p.investitie ?? []), ...(p.personal ?? []), ...ch, ...(p.produse ?? []).map(() => ({ origine: 'estimat' }))];
  const nrEst = toate.filter(x => x.origine === 'estimat').length;
  const pctEst = toate.length > 0 ? Math.round((nrEst / toate.length) * 100) : 0;

  const segmente = [
    { nume: numeMarfa, v: marfa, c: '#0f766e' },
    { nume: 'Personal', v: personalCost, c: '#14b8a6' },
    { nume: numeChirie, v: chirie, c: '#5eead4' },
    { nume: 'Alte cheltuieli', v: alteTotal, c: '#99f6e4' },
    { nume: 'Impozit pe profit/venit', v: impozit, c: '#fbbf24' },
    { nume: profit >= 0 ? 'Ce rămâne (profit)' : 'Pierdere', v: Math.abs(profit), c: profit >= 0 ? '#22c55e' : '#ef4444' },
  ].filter(x => x.v > 0);
  const totSeg = segmente.reduce((s, x) => s + x.v, 0) || 1;

  // Prime cost = marfa + personal, ca % din venit
  const pctPrime = pctMarfa + pctPersonal;
  const pctChirie = venit > 0 ? (chirie / venit) * 100 : 0;

  // Evolutie lunara in primul an (rampa + sezon). Pana la impozit.
  const fixeLuna = Number(rez.cheltuieliFixe) || 0;
  const contrib = (Number(rez.profitOperational) || 0) + fixeLuna; // venit - marfa - cheltuieli variabile
  const canaleEf = p.canale ? aplicaCanale(p.canale, p.clientiZi) : null;
  const luni12 = luniProprii ? luniProprii.map(l => ({ luna: l.eticheta, venit: Math.round(l.venit), cheltuieli: Math.round(l.venit - l.profitBrut), profit: Math.round(l.profitBrut), marfa: Math.round(l.marfa), personal: Math.round(l.personal), chirie: Math.round(l.chirie), alte: Math.round(l.alte) })) : Array.from({ length: 12 }, (_, m) => {
    const r = p.rampaMuni > 0 ? Math.min(1, (m + 1) / p.rampaMuni) : 1;
    const idx = ((canaleEf ? canaleEf.lunaStart : 0) + m) % 12;
    const f = r * (canaleEf ? canaleEf.sezonalitate[idx] : 1);
    const v = venit * f;
    const prof = contrib * f - fixeLuna;
    const mf = marfa * f;
    const chT = v - prof;
    return { luna: LUNI[idx], venit: Math.round(v), cheltuieli: Math.round(chT), profit: Math.round(prof), marfa: Math.round(mf), personal: Math.round(personalCost), chirie: Math.round(chirie), alte: Math.round(chT - mf - personalCost - chirie) };
  });
  const exportCsv = () => {
    const cap = ['Luna', 'Incasari (lei)', `${numeMarfa} (lei)`, 'Personal (lei)', `${numeChirie} (lei)`, 'Alte cheltuieli (lei)', 'Profit inainte de impozit (lei)', 'Profit cumulat (lei)'];
    let cum = 0;
    const randuri = luni12.map((x, i) => { cum += x.profit; return [`Luna ${i + 1} (${x.luna})`, x.venit, x.marfa, x.personal, x.chirie, x.alte, x.profit, cum].join(';'); });
    const blob = new Blob(['\ufeff' + [cap.join(';'), ...randuri].join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'plan-primul-an.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const lunirosii = luni12.filter(x => x.profit < 0).map(x => x.luna);
  const pctLivrari = (Number(rez.venitBrut) || 0) > 0 && p.canale?.delivery.activ ? ((p.canale.delivery.comenzi * p.canale.delivery.bon) / (Number(rez.venitBrut) || 1)) * 100 : 0;

  type Dg = { nivel: 'rosu' | 'galben' | 'verde'; titlu: string; text: string };
  const dg: Dg[] = [];
  if (venit > 0 && !rest) {
    if (lunirosii.length > 0) dg.push({ nivel: 'galben', titlu: 'Luni cu pierdere', text: lunirosii.length === 12 ? 'Tot primul an e pe pierdere, lună de lună. Ai nevoie de bani de rezervă pentru el.' : `În primul an ai pierdere în ${lunirosii.length} luni: ${lunirosii.join(', ')}. Ține bani de rezervă pentru ele.` });
    if (!bugetOk) dg.push({ nivel: 'rosu', titlu: 'Bugetul nu ajunge', text: `În cel mai greu moment lipsesc ${fmt(lipsa)} lei.` });
    if (lunirosii.length === 0 && bugetOk) dg.push({ nivel: 'verde', titlu: 'Primul an, fără luni pe pierdere', text: 'Și bugetul acoperă cel mai greu moment.' });
  }
  if (venit > 0 && rest) {
    dg.push(pctPrime > 65
      ? { nivel: 'rosu', titlu: 'Marfa și personalul consumă prea mult', text: `Marfa și personalul iau ${pctPrime.toFixed(0)}% din venit. Un reper general: sub 60% e bine, peste 65% rămâne prea puțin pentru chirie și restul.` }
      : pctPrime > 60
        ? { nivel: 'galben', titlu: 'Marfă plus personal, la limită', text: `${pctPrime.toFixed(0)}% din venit se duce pe marfă și personal. Peste 65% devine riscant.` }
        : { nivel: 'verde', titlu: 'Marfă plus personal, în limite', text: `${pctPrime.toFixed(0)}% din venit (reper general: sub 60%).` });
    dg.push(pctChirie > 10
      ? { nivel: 'rosu', titlu: 'Chiria e mare față de venit', text: `Chiria e ${pctChirie.toFixed(0)}% din venit. Un reper general e sub 10%.` }
      : { nivel: 'verde', titlu: 'Chiria se încadrează', text: `Chiria e ${pctChirie.toFixed(1).replace('.', ',')}% din venit (reper general: sub 10%).` });
    if (pctLivrari > 30) dg.push({ nivel: 'galben', titlu: 'Depinzi mult de livrări', text: `Livrările aduc circa ${pctLivrari.toFixed(0)}% din venit, iar platformele iau comision mare.` });
    if (lunirosii.length > 0) dg.push({ nivel: 'galben', titlu: 'Luni cu pierdere', text: `În primul an ai pierdere în: ${lunirosii.join(', ')}. Ține bani de rezervă pentru ele.` });
  }
  const dgCul = { rosu: ['#fef2f2', '#fca5a5', '#b91c1c'], galben: ['#fffbeb', '#fcd34d', '#92400e'], verde: ['#f0fdf4', '#86efac', '#166534'] };

  return (
    <div>
      {p.decizie}
      {!p.decizie && (
      <div style={{ ...card, ...(p.decizie ? {} : { background: culori[0], borderColor: culori[1] }) }}>
        {!p.decizie && <>
        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: culori[2], letterSpacing: '0.04em' }}>
          {stare === 'verde' ? '● VERDE' : stare === 'galben' ? '● GALBEN' : '● ROȘU'}
        </div>
        <h2 style={{ fontSize: '1.25rem', margin: '4px 0 8px', color: culori[2] }}>{titlu}</h2>
        </>}
        {p.decizie && <h3 style={{ ...qTitle, fontSize: '1.0625rem', marginBottom: 8 }}>Pe scurt, la capacitate</h3>}
        <p style={{ margin: 0, fontSize: '0.9375rem', lineHeight: 1.6, color: '#111' }}>
          Cu {Math.round(p.clientiZi)} clienți pe zi, încasezi <strong>{lei(venit)}</strong> pe lună, cheltuiești <strong>{lei(totalCheltuieli + impozit)}</strong> (cu taxe)
          și {profit >= 0 ? <>îți rămân <strong>{lei(profit)}</strong></> : <>pierzi <strong>{lei(Math.abs(profit))}</strong></>}.
          {' '}Pe an: <strong>{lei(profit * 12)}</strong>.
        </p>
        {!p.decizie && probleme.length > 0 && (
          <ul style={{ margin: '10px 0 0', paddingLeft: 18, fontSize: '0.8125rem', lineHeight: 1.6 }}>
            {probleme.map(x => <li key={x}>{x}</li>)}
          </ul>
        )}
      </div>
      )}

      <div style={card}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Estimările tale, pe lună și pe an</h3>
        <p style={qHelp}>{dom === 'agro' ? 'Un an cu producție întreagă, împărțit la 12.' : propriu ? 'Media anului 2, după pornire.' : rest ? 'La capacitate (după ce localul se umple).' : 'La volumul estimat de tine, după pornire.'} Fără TVA. Cifrele vin din filele 1–6.</p>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: 460, borderCollapse: 'collapse', fontSize: '0.875rem' }}>
            <thead>
              <tr style={{ color: '#6b7280', fontSize: '0.75rem' }}>
                <th style={{ textAlign: 'left', padding: '4px 6px' }} />
                <th style={{ textAlign: 'right', padding: '4px 6px' }}>Pe lună</th>
                <th style={{ textAlign: 'right', padding: '4px 6px' }}>Pe an</th>
                <th style={{ textAlign: 'right', padding: '4px 6px' }}>% din venit</th>
              </tr>
            </thead>
            <tbody>
              <Rand nume="Venituri (încasări fără TVA)" lunar={venit} venit={venit} bold />
              {sprijin > 0 && <Rand nume="Sprijin (subvenții), incert" lunar={sprijin} venit={venit} indent />}
              <Rand nume={rest ? 'Marfă (ingrediente, băuturi, inclusiv pierderi)' : et.marfa} lunar={marfa} venit={venit} indent />
              <Rand nume="Personal (salarii + contribuții angajator)" lunar={personalCost} venit={venit} indent />
              <Rand nume={numeChirie} lunar={chirie} venit={venit} indent />
              <Rand nume="Alte cheltuieli (utilități, comisioane, contabilitate etc.)" lunar={alteTotal} venit={venit} indent />
              <Rand nume="Total cheltuieli" lunar={totalCheltuieli} venit={venit} bold />
              <Rand nume="Profit înainte de impozit" lunar={venit + sprijin - totalCheltuieli} venit={venit} />
              <Rand nume="Impozit (pe profit sau pe venit, vezi fila 5)" lunar={impozit} venit={venit} indent />
              <Rand nume="Profit net (ce rămâne)" lunar={profit} venit={venit} bold />
            </tbody>
          </table>
        </div>
        {tva > 0 && (
          <div style={note}>
            TVA de plătit statului: aproximativ <strong>{lei(tva)}</strong> pe lună. Nu e cost al tău (o încasezi de la clienți), dar trebuie să ai banii pentru ea.
          </div>
        )}
        <div style={note}>
          Din fiecare 100 lei încasați, îți rămân <strong>{dinSut.toFixed(1).replace('.', ',')} lei</strong>.{rest && ' Pentru restaurante, un reper general e 3–8% marjă netă (orientativ).'}
        </div>
      </div>

      <div style={card}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Unde se duc banii</h3>
        <p style={qHelp}>Un leu încasat, împărțit pe categorii.</p>
        <div style={{ display: 'flex', height: 22, borderRadius: 6, overflow: 'hidden' }}>
          {segmente.map(x => <div key={x.nume} title={x.nume} style={{ width: `${(x.v / totSeg) * 100}%`, background: x.c }} />)}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 16px', marginTop: 10, fontSize: '0.8125rem' }}>
          {segmente.map(x => (
            <span key={x.nume} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: x.c, display: 'inline-block' }} />
              {x.nume}: {Math.round((x.v / totSeg) * 100)} bani din 100
            </span>
          ))}
        </div>
      </div>

      {dg.length > 0 && (
        <div style={card}>
          <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Verificări automate</h3>
          {rest && <p style={qHelp}>Comparăm planul tău cu repere generale pentru restaurante (orientative, nu reguli).</p>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
            {dg.map(x => (
              <div key={x.titlu} style={{ background: dgCul[x.nivel][0], border: `1px solid ${dgCul[x.nivel][1]}`, borderRadius: 10, padding: '10px 12px' }}>
                <div style={{ fontWeight: 600, fontSize: '0.875rem', color: dgCul[x.nivel][2] }}>{x.titlu}</div>
                <div style={{ fontSize: '0.8125rem', color: '#374151', marginTop: 2, lineHeight: 1.45 }}>{x.text}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={card}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Primul an, lună de lună</h3>
        <p style={qHelp}>Încasări, cheltuieli și profit înainte de impozit, {propriu ? 'în luna în care apar.' : 'ținând cont de creșterea treptată și de sezon.'} Linia neagră e profitul: sub zero înseamnă pierdere în luna respectivă.</p>
        <div style={{ width: '100%', height: 260 }}>
          <ResponsiveContainer>
            <ComposedChart data={luni12} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="luna" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 11 }} width={52} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
              <Tooltip formatter={(v: unknown, n: unknown) => [`${fmt(Number(v))} lei`, String(n)]} />
              <Bar dataKey="venit" name="Încasări" fill="#0f766e" radius={[3, 3, 0, 0]} />
              <Bar dataKey="cheltuieli" name="Cheltuieli" fill="#99f6e4" radius={[3, 3, 0, 0]} />
              <Line dataKey="profit" name="Profit" stroke="#111827" strokeWidth={2} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', fontSize: '0.8125rem', marginTop: 6 }}>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#0f766e', marginRight: 6 }} />Încasări</span>
          <span><span style={{ display: 'inline-block', width: 10, height: 10, background: '#99f6e4', marginRight: 6 }} />Cheltuieli</span>
          <span><span style={{ display: 'inline-block', width: 10, height: 2, background: '#111827', marginRight: 6, verticalAlign: 'middle' }} />Profit</span>
        </div>
      </div>

      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
          <div>
            <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Tabelul primului an</h3>
            <p style={qHelp}>Toate cifrele, lună de lună, în lei. Profitul e înainte de impozit.</p>
          </div>
          <button type="button" onClick={exportCsv} style={{ padding: '10px 14px', border: '1px solid #0f766e', color: '#0f766e', background: '#fff', borderRadius: 10, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
            Descarcă pentru Excel (.csv)
          </button>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8125rem', minWidth: 520 }}>
            <thead>
              <tr style={{ color: '#6b7280', textAlign: 'right' }}>
                <th style={{ textAlign: 'left', padding: '6px' }}>Luna</th>
                <th style={{ padding: '6px' }}>Încasări</th>
                <th style={{ padding: '6px' }}>{numeMarfa}</th>
                <th style={{ padding: '6px' }}>Personal</th>
                <th style={{ padding: '6px' }}>{numeChirie}</th>
                <th style={{ padding: '6px' }}>Alte cheltuieli</th>
                <th style={{ padding: '6px' }}>Profit</th>
              </tr>
            </thead>
            <tbody>
              {luni12.map((x, i) => (
                <tr key={i} style={{ borderTop: '1px solid #f1f5f9', textAlign: 'right' }}>
                  <td style={{ textAlign: 'left', padding: '6px', fontWeight: 600 }}>{i + 1}. {x.luna}</td>
                  <td style={{ padding: '6px' }}>{fmt(x.venit)}</td>
                  <td style={{ padding: '6px' }}>{fmt(x.marfa)}</td>
                  <td style={{ padding: '6px' }}>{fmt(x.personal)}</td>
                  <td style={{ padding: '6px' }}>{fmt(x.chirie)}</td>
                  <td style={{ padding: '6px' }}>{fmt(x.alte)}</td>
                  <td style={{ padding: '6px', fontWeight: 700, color: x.profit >= 0 ? '#15803d' : '#dc2626' }}>{fmt(x.profit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div style={card}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Din ce sunt făcute cheltuielile</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 200, height: 200 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={[{ n: numeMarfa, v: marfa }, { n: 'Personal', v: personalCost }, { n: numeChirie, v: chirie }, { n: 'Alte cheltuieli', v: alteTotal }].filter(x => x.v > 0)} dataKey="v" nameKey="n" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {['#0f766e', '#14b8a6', '#5eead4', '#99f6e4'].map(c => <Cell key={c} fill={c} />)}
                </Pie>
                <Tooltip formatter={(v: unknown, n: unknown) => [`${fmt(Number(v))} lei pe lună`, String(n)]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ fontSize: '0.875rem', lineHeight: 1.9 }}>
            {[[numeMarfa, marfa, '#0f766e'], ['Personal', personalCost, '#14b8a6'], [numeChirie, chirie, '#5eead4'], ['Alte cheltuieli', alteTotal, '#99f6e4']].map(([n, v, c]) => (
              <div key={String(n)}><span style={{ display: 'inline-block', width: 10, height: 10, background: String(c), marginRight: 8, borderRadius: 2 }} />{String(n)}: <strong>{fmt(Number(v))} lei</strong> pe lună</div>
            ))}
          </div>
        </div>
      </div>

      <div style={card}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Ce poți face ca să iasă mai bine</h3>
        <p style={qHelp}>Fiecare variantă arată cât s-ar schimba profitul lunar. {rest ? 'Apeși „Aplică” ca să o pui în plan; o poți anula.' : 'Ca să o pui în plan, schimbă cifra în Venituri.'}</p>
        <div style={{ display: 'grid', gap: 8 }}>
          {actiuni.map(x => (
            <div key={x.id} style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', background: '#f9fafb', borderRadius: 8, padding: '10px 12px' }}>
              <div style={{ flex: '1 1 220px', fontSize: '0.875rem' }}>{x.text}</div>
              <div style={{ fontWeight: 700, color: x.delta >= 0 ? '#166534' : '#b91c1c', whiteSpace: 'nowrap', fontSize: '0.875rem' }}>
                {x.ok ? `${x.delta >= 0 ? '+' : '−'}${fmt(Math.abs(x.delta))} lei / lună` : 'nu se poate aplica'}
              </div>
              {(rest || x.id === 'personal') && <button disabled={!x.ok || !p.aplicaActiune} onClick={() => p.aplicaActiune?.(x.id)}
                className="btn-accent-ghost" style={{ padding: '6px 12px', fontSize: '0.8125rem', cursor: x.ok ? 'pointer' : 'not-allowed' }}>Aplică</button>}
            </div>
          ))}
        </div>
        {p.poateAnula && (
          <button onClick={p.anuleazaActiune} style={{ marginTop: 10, background: 'none', border: 'none', color: '#0f766e', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: 600, padding: 0 }}>
            ↶ Anulează ultima modificare
          </button>
        )}
        <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '10px 0 0' }}>
          Efectele sunt calculate cu aceleași formule ca restul planului; nu garantează că rezultatul real va fi la fel (de exemplu, la prețuri mai mari pot veni mai puțini clienți).
        </p>
      </div>

      <div style={card}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Trei scenarii</h3>
        <p style={qHelp}>Procentele sunt ipoteze ale platformei, nu date măsurate.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {scenarii.map(x => (
            <div key={x.sc} style={{ flex: '1 1 180px', border: x.sc === (p.scenariu ?? 'realist') ? '2px solid #0f766e' : '1px solid #e5e7eb', borderRadius: 10, padding: 12 }}>
              <div style={{ fontWeight: 700, fontSize: '0.875rem' }}>{x.eticheta}</div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginBottom: 8 }}>{x.nota}</div>
              <div style={{ fontSize: '0.8125rem', lineHeight: 1.7 }}>
                Încasări: <strong>{lei(x.venit)}</strong><br />
                Profit net: <strong style={{ color: x.profit > 0 ? '#166534' : '#b91c1c' }}>{lei(x.profit)}</strong> / lună<br />
                Recuperare investiție: <strong>{x.rec !== null ? `luna ${x.rec + 1}` : 'nu în perioada calculată'}</strong>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={card}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Ce se întâmplă dacă merge mai prost (test de stres)</h3>
        <div style={{ display: 'grid', gap: 6, marginTop: 8 }}>
          {stres.map(x => (
            <div key={x.text} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: '0.875rem', borderBottom: '1px solid #f3f4f6', padding: '6px 0' }}>
              <span>{x.text}</span>
              <strong style={{ color: x.profit > 0 ? '#166534' : '#b91c1c', whiteSpace: 'nowrap' }}>{x.profit >= 0 ? 'profit' : 'pierdere'} {lei(Math.abs(x.profit))} / lună</strong>
            </div>
          ))}
        </div>
      </div>

      <div style={card}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Cât de repede și cât de sigur</h3>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Big label="Încep să câștig lunar din luna" value={lunaBe !== null ? String(lunaBe + 1) : 'nu în perioada calculată'} tone={lunaBe !== null ? 'neutral' : 'bad'} />
          <Big label="Investiția se recuperează în luna" value={lunaRec !== null ? String(lunaRec + 1) : 'nu în perioada calculată'} tone={lunaRec !== null ? 'neutral' : 'bad'} />
          {rest && <Big label="Clienți minimi pe zi, ca să nu pierzi" value={prag !== null ? String(prag) : 'imposibil'} tone={prag !== null && prag <= p.clientiZi ? 'ok' : 'bad'} />}
        </div>
        <div style={{ ...note, background: bugetOk ? '#f0fdf4' : '#fef2f2' }}>
          Investiția de pornire e de <strong>{lei(invTot)}</strong>, iar bugetul tău e de <strong>{lei(p.buget)}</strong>.{' '}
          {bugetOk
            ? <>Cel mai puțin cash îl ai {lunaCashMinim !== null && lunaCashMinim >= 0 ? <>în luna {lunaCashMinim + 1} de la deschidere</> : <>în perioada de pregătire</>}: <strong>{lei(cashMinim)}</strong>. Bugetul tău acoperă planul.</>
            : <>În cel mai greu moment ({lunaCashMinim !== null && lunaCashMinim >= 0 ? <>luna {lunaCashMinim + 1} de la deschidere</> : <>perioada de pregătire</>}) ai nevoie de încă <strong>{lei(lipsa)}</strong> peste bugetul tău. Fie crești bugetul, fie reduci investiția, fie accepți un plan mai lent.</>}
        </div>
      </div>

      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '0 0 8px', lineHeight: 1.6 }}>
        <strong>Cât de sigure sunt cifrele:</strong> aproximativ {pctEst}% din valorile din listele tale ({nrEst} din {toate.length}) sunt estimări ale platformei, nu prețuri verificate.
        Rezultatul e orientativ: înlocuiește estimările cu oferte reale (în ordinea impactului) și verifică planul cu un contabil înainte de a investi.
      </p>
    </div>
  );
}
