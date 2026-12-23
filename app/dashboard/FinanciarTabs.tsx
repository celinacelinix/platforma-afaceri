'use client';

import React from 'react';
import { fmt } from './shared';
import { t } from './styles';
import { BENCHMARK, SURSE_FINANCIAR, LinieInvestitie, PostPersonal, Origine } from '@/lib/financiar';

const CAM = 1.0225;

function Badge({ origine, nota }: { origine: Origine; nota?: string }) {
  const sursa = origine === 'sursa';
  return (
    <span
      title={nota || (sursa ? 'Valoare dintr-o sursă publică' : 'Estimare, de verificat')}
      style={{
        fontSize: '0.6875rem', padding: '2px 6px', borderRadius: 4, whiteSpace: 'nowrap',
        backgroundColor: sursa ? '#f0fdf4' : '#fffbeb',
        color: sursa ? '#166534' : '#92400e',
      }}
    >
      {sursa ? 'din sursă' : 'estimat'}
    </span>
  );
}

let nextInvId = 1000;
let nextPostId = 1000;

export function InvestitieTable({
  investitie, onChange, buget, rezervaRecomandata,
}: {
  investitie: LinieInvestitie[]; onChange: (i: LinieInvestitie[]) => void;
  buget: number; rezervaRecomandata: number;
}) {
  const total = investitie.reduce((s, l) => s + (Number(l.valoare) || 0), 0);
  const ramas = buget - total;

  function update(id: string, field: 'nume' | 'valoare', raw: string) {
    onChange(investitie.map(l => l.id === id
      ? { ...l, [field]: field === 'nume' ? raw : raw === '' ? 0 : Number(raw), origine: field === 'valoare' ? 'estimat' : l.origine }
      : l));
  }

  return (
    <div>
      <div style={t.tableWrap}>
        <table style={t.table}>
          <thead>
            <tr>
              <th style={t.thLeft}>Element investiție</th>
              <th style={t.thRight}>Valoare (lei)</th>
              <th style={t.thRight}>Origine</th>
              <th style={t.thDel} />
            </tr>
          </thead>
          <tbody>
            {investitie.map(l => (
              <tr key={l.id} style={t.tr}>
                <td style={t.tdLeft}>
                  <input value={l.nume} onChange={e => update(l.id, 'nume', e.target.value)} style={t.inputText} />
                </td>
                <td style={t.tdRight}>
                  <input type="number" value={l.valoare || ''} onChange={e => update(l.id, 'valoare', e.target.value)} style={t.inputNum} min={0} placeholder="0" />
                </td>
                <td style={t.tdRight}><Badge origine={l.origine} nota={l.nota} /></td>
                <td style={t.tdDel}>
                  <button onClick={() => onChange(investitie.filter(x => x.id !== l.id))} style={t.delBtn} title="Șterge">×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        onClick={() => onChange([...investitie, { id: 'nou_' + nextInvId++, nume: 'Element nou', valoare: 0, origine: 'estimat' }])}
        className="btn-accent-ghost" style={t.addBtn}
      >+ Adaugă element</button>

      <div style={{ marginTop: 20, display: 'grid', gap: 6, fontSize: '0.875rem' }}>
        <div>Total investiție inițială: <strong>{fmt(total)} lei</strong></div>
        <div>Buget disponibil: <strong>{fmt(buget)} lei</strong></div>
        <div>
          Rămas pentru capital de lucru: <strong style={{ color: ramas < 0 ? '#b91c1c' : '#111' }}>{fmt(ramas)} lei</strong>
        </div>
        <div>Fond de rezervă recomandat: <strong>{fmt(rezervaRecomandata)} lei</strong></div>
      </div>
      {ramas < 0 && (
        <p style={{ ...t.mixWarn, color: '#b91c1c' }}>
          Investiția depășește bugetul cu {fmt(-ramas)} lei. Reduci elementele sau crești bugetul.
        </p>
      )}
      {ramas >= 0 && ramas < rezervaRecomandata && (
        <p style={t.mixWarn}>
          După investiție rămân {fmt(ramas)} lei, sub rezerva recomandată de {fmt(rezervaRecomandata)} lei. Primele luni pot fi pe minus.
        </p>
      )}
      <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 12, fontStyle: 'italic' }}>
        * Valorile „din sursă” sunt scalate după numărul de locuri dintr-un exemplu public (
        <a href={SURSE_FINANCIAR.investitie.url} target="_blank" rel="noreferrer">{SURSE_FINANCIAR.investitie.titlu}</a>
        ). Stocul inițial e calculat separat. Cere oferte reale de la furnizori.
      </p>
    </div>
  );
}

export function PersonalTable({
  personal, onChange, venitLunar,
}: {
  personal: PostPersonal[]; onChange: (p: PostPersonal[]) => void; venitLunar: number;
}) {
  const costLunar = personal.reduce((s, p) => s + (Number(p.nr) || 0) * (Number(p.brut) || 0) * CAM, 0);
  const pct = venitLunar > 0 ? (costLunar / venitLunar) * 100 : 0;
  const [lo, hi] = BENCHMARK.labor_pct;

  function update(id: string, field: 'nume' | 'nr' | 'brut', raw: string) {
    onChange(personal.map(p => p.id === id
      ? { ...p, [field]: field === 'nume' ? raw : raw === '' ? 0 : Number(raw), origine: field === 'brut' ? 'estimat' : p.origine }
      : p));
  }

  return (
    <div>
      <div style={t.tableWrap}>
        <table style={t.table}>
          <thead>
            <tr>
              <th style={t.thLeft}>Post</th>
              <th style={t.thRight}>Nr.</th>
              <th style={t.thRight}>Salariu brut (lei)</th>
              <th style={t.thRight}>Cost lunar (lei)</th>
              <th style={t.thRight}>Origine</th>
              <th style={t.thDel} />
            </tr>
          </thead>
          <tbody>
            {personal.map(p => (
              <tr key={p.id} style={t.tr}>
                <td style={t.tdLeft}>
                  <input value={p.nume} onChange={e => update(p.id, 'nume', e.target.value)} style={t.inputText} />
                </td>
                <td style={t.tdRight}>
                  <input type="number" value={p.nr || ''} onChange={e => update(p.id, 'nr', e.target.value)} style={t.inputNum} min={0} placeholder="0" />
                </td>
                <td style={t.tdRight}>
                  <input type="number" value={p.brut || ''} onChange={e => update(p.id, 'brut', e.target.value)} style={t.inputNum} min={0} placeholder="0" />
                </td>
                <td style={{ ...t.tdRight, color: '#6b7280', fontSize: '0.8125rem' }}>
                  {fmt((Number(p.nr) || 0) * (Number(p.brut) || 0) * CAM)}
                </td>
                <td style={t.tdRight}><Badge origine={p.origine} nota={p.nota} /></td>
                <td style={t.tdDel}>
                  <button onClick={() => onChange(personal.filter(x => x.id !== p.id))} style={t.delBtn} title="Șterge">×</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        onClick={() => onChange([...personal, { id: 'post_' + nextPostId++, nume: 'Post nou', nr: 1, brut: 4325, origine: 'estimat' }])}
        className="btn-accent-ghost" style={t.addBtn}
      >+ Adaugă post</button>

      <div style={{ marginTop: 20, display: 'grid', gap: 6, fontSize: '0.875rem' }}>
        <div>Cost total personal (cu contribuția angajatorului 2,25%): <strong>{fmt(costLunar)} lei / lună</strong></div>
        <div>
          Pondere în venit: <strong style={{ color: pct > hi ? '#b91c1c' : '#111' }}>{pct.toFixed(0)}%</strong>
          {' '}(reper {lo}–{hi}%)
        </div>
      </div>
      {pct > hi && (
        <p style={t.mixWarn}>
          Costul cu personalul depășește reperul de {hi}%. Verifică numărul de angajați sau crește încasările.
        </p>
      )}
      <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 12, fontStyle: 'italic' }}>
        * Salariile „din sursă” pornesc de la repere nete (
        <a href={SURSE_FINANCIAR.salarii_horeca.url} target="_blank" rel="noreferrer">{SURSE_FINANCIAR.salarii_horeca.titlu}</a>
        ) convertite aproximativ în brut; minimul brut folosit e {fmt(4325)} lei. Numărul de angajați e o estimare după locuri. Verifică cu un contabil.
      </p>
    </div>
  );
}
