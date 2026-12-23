'use client';

import React from 'react';
import { fmt } from './shared';
import { Slider } from './Widgets';
import { MissionCard } from './Scenariu';
import { ACCENT } from './shared';

type Props = {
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
          Localul are aproximativ <strong>{p.locuri} locuri</strong>. {p.clientiZi} clienți pe zi înseamnă că fiecare loc se ocupă de circa{' '}
          <strong>{rotatii.toFixed(1).replace('.', ',')} ori pe zi</strong>. Fiecare client lasă în medie <strong>{pretMediu.toFixed(0)} lei</strong>,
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
        <h3 style={qTitle}>Cât din mâncare se strică sau se aruncă?</h3>
        <p style={qHelp}>Se mai întâmplă: porții greșite, produse expirate, mâncare neconsumată. La început e normal să fie mai mult.</p>
        <Slider id="pierderi" label="Mâncare irosită" min={0} max={20} step={0.5} value={p.pierderiPct} unit="%" onChange={p.setPierderiPct} />
        <div style={note}>
          Din fiecare 100 lei de marfă cumpărată, aproximativ <strong>{p.pierderiPct.toFixed(1).replace('.', ',')} lei</strong> ajung la gunoi.
          Costul mediu al ingredientelor din meniul tău e <strong>{foodCost.toFixed(0)}%</strong> din preț.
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
        <h3 style={qTitle}>În câte luni se umple localul?</h3>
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

export default function Calculator(p: Props) {
  const { rez } = p;
  const venit = Number(rez.venitLunar) || 0;
  const profit = Number(rez.profitNet) || 0;
  const prag = rez.pragRupere as number | null;
  const cashMinim = Number(rez.cashMinim) || 0;
  const lunaCashMinim = rez.lunaCashMinim as number | null;
  const lunaBe = rez.lunaBreakeven as number | null;
  const lunaRec = rez.lunaRecuperare as number | null;
  const invTot = Number(rez.investitieTotala) || 0;
  const pretMediu = (rez.meniu as { pretMediu: number }).pretMediu || 0;
  const foodCost = (rez.meniu as { foodCostPct: number }).foodCostPct || 0;
  const plafon = rez.plafonFizic as number | undefined;

  const rotatii = p.locuri > 0 ? p.clientiZi / p.locuri : 0;
  const incasariZi = p.clientiZi * pretMediu;
  const dinSut = venit > 0 ? (profit / venit) * 100 : 0;
  const buna = profit > 0;
  const bugetOk = cashMinim >= 0;
  const lipsa = cashMinim < 0 ? -cashMinim : 0;

  return (
    <div>
      <div style={{ ...card, borderColor: buna ? '#86efac' : '#fca5a5' }}>
        <h3 style={{ ...qTitle, fontSize: '1.0625rem' }}>Ce iese din asta</h3>
        <p style={qHelp}>Într-o lună obișnuită, după ce ai ajuns la clientela dorită, fără TVA, după toate costurile și taxele.</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Big label="Încasezi pe lună" value={`${fmt(venit)} lei`} />
          <Big label="Îți rămân (profit net)" value={`${fmt(profit)} lei`} tone={buna ? 'ok' : 'bad'} />
          <Big label="Din 100 lei încasați rămân" value={`${dinSut.toFixed(1).replace('.', ',')} lei`} tone={buna ? 'ok' : 'bad'} />
        </div>

        <div style={note}>
          {buna
            ? <>Cu {p.clientiZi} clienți pe zi, localul face profit. Ca să nu pierzi bani ai nevoie de minim{' '}
                <strong>{prag !== null ? prag : '—'} clienți pe zi</strong>
                {prag !== null && p.clientiZi > 0 && <> (adică {Math.max(0, Math.round((1 - prag / p.clientiZi) * 100))}% mai puțini decât ai estimat)</>}.</>
            : <>Cu {p.clientiZi} clienți pe zi, localul nu iese pe plus. {prag !== null
                ? <>Ai avea nevoie de minim <strong>{prag} clienți pe zi</strong> ca să nu pierzi bani. Verifică ce se poate reduce în fila Cheltuieli sau Personal, sau ce preț poți cere în Meniu.</>
                : <>Nici cu toate locurile pline nu ajungi pe plus cu costurile actuale. Verifică Cheltuieli, Personal și prețurile din Meniu.</>}</>}
        </div>

        <h4 style={{ fontSize: '0.9375rem', margin: '18px 0 8px' }}>Cât de repede și cât de sigur</h4>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Big label="Încep să câștig lunar din luna" value={lunaBe !== null ? String(lunaBe + 1) : 'nu în perioada calculată'} tone={lunaBe !== null ? 'neutral' : 'bad'} />
          <Big label="Investiția se recuperează în luna" value={lunaRec !== null ? String(lunaRec + 1) : 'nu în perioada calculată'} tone={lunaRec !== null ? 'neutral' : 'bad'} />
        </div>
        <div style={{ ...note, background: bugetOk ? '#f0fdf4' : '#fef2f2' }}>
          Investiția de pornire e de <strong>{fmt(invTot)} lei</strong>, iar bugetul tău e de <strong>{fmt(p.buget)} lei</strong>.{' '}
          {bugetOk
            ? <>Cel mai puțin cash îl ai {lunaCashMinim !== null && lunaCashMinim >= 0 ? <>în luna {lunaCashMinim + 1} de la deschidere</> : <>în perioada de pregătire</>}: <strong>{fmt(cashMinim)} lei</strong>. Bugetul tău acoperă planul.</>
            : <>În cel mai greu moment ({lunaCashMinim !== null && lunaCashMinim >= 0 ? <>luna {lunaCashMinim + 1} de la deschidere</> : <>perioada de pregătire</>}) ai nevoie de încă <strong>{fmt(lipsa)} lei</strong> peste bugetul tău. Fie crești bugetul, fie reduci investiția, fie accepți un plan mai lent.</>}
        </div>

        <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '14px 0 0' }}>
          Calculul ia în considerare {p.angajati} angajați (salariu mediu brut {fmt(p.salariuMediu)} lei), cheltuielile lunare, taxele alese și investiția din filele de lângă.
          Sunt estimări, nu garanții: cu cât verifici mai multe date din plan, cu atât rezultatul e mai apropiat de realitate.
        </p>
      </div>
    </div>
  );
}
