/** @jsxImportSource @/lib/jsx */
'use client';

import React from 'react';
import { fmt } from './shared';
import { t } from './styles';
import { TAXE_COMUN, cotaTvaMedie, SetariTaxe, TaxeEfective } from '@/lib/taxe';
import { BENCHMARK, GrupInvestitie, LinieInvestitie, PostPersonal, Origine, Program, ZONE_PERSONAL, ACOPERIRE_PROGRAM, zileLucrateLuna } from '@/lib/financiar';
import { Slider } from './Widgets';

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

const MISIUNE_GRUP: Record<string, string> = {
  proiectare: 'Cere oferte de la 2 arhitecți sau proiectanți. Întreabă ce avize îți trebuie și cât durează.',
  constructie: 'Cere 3 oferte de la constructori, cu materialele și manopera trecute separat.',
  instalatii: 'Cere oferte de la un electrician și un instalator autorizați. Verifică la furnizorul de energie ce putere ai disponibilă.',
  amenajare: 'Cere oferte pentru finisaje; mergi într-un magazin de materiale și notează prețurile alese.',
  exterior: 'Întreabă la primărie ce aviz trebuie pentru fațadă, firmă și terasă, apoi cere oferte.',
  bucatarie: 'Cere oferte de la 2 furnizori HoReCa pentru tot pachetul de bucătărie, cu transport, montaj și garanție.',
  refrigerare: 'Cere la aceiași furnizori oferta pentru frigidere și congelatoare; întreabă de consumul de curent.',
  bar: 'Întreabă furnizorii de cafea și de bere dacă dau aparatele în comodat (gratuit, dacă le cumperi produsele).',
  mobilier: 'Cere oferte de la 2 producători de mobilier HoReCa; cere mostre de scaune.',
  vesela: 'Cere oferta unui distribuitor HoReCa pentru tot pachetul; întreabă de reduceri.',
  siguranta: 'Întreabă o firmă de consultanță HACCP cât costă planul și instruirea echipei.',
  sisteme: 'Cere oferte pentru POS și casa de marcat; întreabă și de abonamentele lunare.',
};

function MisiuneGrup({ id, nume, linii, toate, onChange }: { id: string; nume: string; linii: LinieInvestitie[]; toate: LinieInvestitie[]; onChange: (i: LinieInvestitie[]) => void }) {
  const [deschis, setDeschis] = React.useState(false);
  const [suma, setSuma] = React.useState('');
  const oferta = linii.find(l => String(l.id).startsWith('oferta_'));
  if (oferta) {
    return (
      <span style={{ marginLeft: 8, fontWeight: 400, fontSize: '0.75rem' }}>
        <span style={{ color: '#166534', background: '#dcfce7', borderRadius: 999, padding: '2px 8px' }}>✓ ofertă reală</span>
        {oferta.inlocuite && oferta.inlocuite.length > 0 && (
          <button type="button" onClick={() => onChange([...toate.filter(l => l.id !== oferta.id), ...oferta.inlocuite!])}
            style={{ marginLeft: 6, border: 0, background: 'none', color: '#0f766e', cursor: 'pointer', fontSize: '0.75rem', padding: 0, minHeight: 0, textDecoration: 'underline' }}>revino la estimare</button>
        )}
      </span>
    );
  }
  return (
    <div style={{ marginTop: 6 }}>
      <button type="button" onClick={() => setDeschis(!deschis)}
        style={{ border: '1px solid #fcd34d', background: '#fffbeb', color: '#92400e', borderRadius: 999, padding: '3px 10px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>
        🎯 Misiune: cere ofertă {deschis ? '▲' : '▼'}
      </button>
      {deschis && (
        <div style={{ marginTop: 6, background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 10, padding: '10px 12px', fontWeight: 400 }}>
          <div style={{ fontSize: '0.8125rem', color: '#92400e', marginBottom: 8, lineHeight: 1.45 }}>{MISIUNE_GRUP[id] ?? 'Cere cel puțin 2 oferte pentru această categorie.'}</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input type="number" min={0} inputMode="numeric" placeholder="suma din ofertă" value={suma} onChange={e => setSuma(e.target.value)}
              style={{ flex: '1 1 140px', padding: '8px 10px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '1rem' }} />
            <button type="button" disabled={!(Number(suma) > 0)}
              onClick={() => onChange([...toate.filter(l => !linii.includes(l)), { id: 'oferta_' + id, grup: id === 'altele' ? undefined : id, nume: `Ofertă primită: ${nume}`, valoare: Math.round(Number(suma)), origine: 'sursa', nota: 'Sumă dintr-o ofertă reală, introdusă de tine.', inlocuite: linii }])}
              style={{ padding: '8px 14px', border: 0, borderRadius: 8, background: Number(suma) > 0 ? '#92400e' : '#d6d3d1', color: '#fff', fontWeight: 600, cursor: Number(suma) > 0 ? 'pointer' : 'default', fontFamily: 'inherit' }}>
              Folosește oferta
            </button>
          </div>
          <div style={{ fontSize: '0.6875rem', color: '#78716c', marginTop: 6 }}>Oferta înlocuiește rândurile estimate din această categorie ({linii.length}); le poți readuce oricând.</div>
        </div>
      )}
    </div>
  );
}
let nextPostId = 1000;

export function InvestitieTable({
  investitie, onChange, buget, rezervaRecomandata, grupuri,
}: {
  investitie: LinieInvestitie[]; onChange: (i: LinieInvestitie[]) => void;
  buget: number; rezervaRecomandata: number; grupuri: GrupInvestitie[];
}) {
  const total = investitie.reduce((s, l) => s + (Number(l.valoare) || 0), 0);
  const ramas = buget - total;

  function update(id: string, field: 'nume' | 'valoare' | 'cant' | 'pu', raw: string) {
    onChange(investitie.map(l => {
      if (l.id !== id) return l;
      if (field === 'nume') return { ...l, nume: raw };
      const n = raw === '' ? 0 : Number(raw);
      if (field === 'valoare') return { ...l, valoare: n, cant: undefined, pu: undefined, origine: 'estimat' as Origine };
      const cant = field === 'cant' ? n : (l.cant ?? 1);
      const pu = field === 'pu' ? n : (l.pu ?? 0);
      return { ...l, cant, pu, valoare: Math.round(cant * pu), origine: field === 'pu' ? 'estimat' as Origine : l.origine };
    }));
  }

  const idsGrup = grupuri.map(g => g.id);
  const sectiuni = [
    ...grupuri.map(g => ({ g, rows: investitie.filter(l => l.grup === g.id) })),
    { g: { id: 'altele', nume: 'Alte elemente (adăugate de tine)', reperLei: null } as GrupInvestitie,
      rows: investitie.filter(l => !l.grup || !idsGrup.includes(l.grup)) },
  ].filter(x => x.rows.length > 0);

  return (
    <div>
      <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px' }}>
        Lista e un deviz pe lucrări și echipamente, făcut din răspunsurile tale de la început (capitolul 0). Modifici cantitatea sau prețul, ștergi ce nu-ți trebuie, adaugi ce lipsește.
        La fiecare categorie ai o misiune: când primești o ofertă reală, pune suma și ea înlocuiește estimarea. Etichetele „estimat” înseamnă că nu avem un preț verificat.
      </p>
      <div style={t.tableWrap}>
        <table style={t.table}>
          <thead>
            <tr>
              <th style={t.thLeft}>Element</th>
              <th style={t.thRight}>Cant.</th>
              <th style={t.thRight}>Preț unitar (lei)</th>
              <th style={t.thRight}>Total (lei)</th>
              <th style={t.thRight}>Origine</th>
              <th style={t.thDel} />
            </tr>
          </thead>
          <tbody>
            {sectiuni.map(({ g, rows }) => {
              const sub = rows.reduce((s, l) => s + (Number(l.valoare) || 0), 0);
              return [
                <tr key={'h' + g.id}>
                  <td colSpan={6} style={{ padding: '10px 8px 4px', fontWeight: 600, fontSize: '0.8125rem', background: '#f9fafb' }}>
                    {g.nume}
                    {g.reperLei && (
                      <span style={{ fontWeight: 400, color: '#6b7280' }}> (reper orientativ pentru acest grup: {fmt(g.reperLei[0])}–{fmt(g.reperLei[1])} lei)</span>
                    )}
                    <MisiuneGrup id={g.id} nume={g.nume} linii={rows} toate={investitie} onChange={onChange} />
                  </td>
                </tr>,
                ...rows.map(l => {
                  const detaliat = l.cant != null && l.pu != null;
                  return (
                    <tr key={l.id} style={t.tr}>
                      <td style={t.tdLeft}>
                        <input value={l.nume} onChange={e => update(l.id, 'nume', e.target.value)} style={t.inputText} />
                        {l.nota && (
                          <div style={{ fontSize: '0.6875rem', color: '#6b7280', marginTop: 2 }}>
                            {l.nota}
                          </div>
                        )}
                      </td>
                      <td style={t.tdRight}>
                        {detaliat ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <input type="number" value={l.cant || ''} onChange={e => update(l.id, 'cant', e.target.value)} style={{ ...t.inputNum, width: 64 }} min={0} placeholder="0" />
                            {l.unitate && <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{l.unitate}</span>}
                          </span>
                        ) : <span style={{ color: '#9ca3af' }}>–</span>}
                      </td>
                      <td style={t.tdRight}>
                        {detaliat ? (
                          <input type="number" value={l.pu || ''} onChange={e => update(l.id, 'pu', e.target.value)} style={t.inputNum} min={0} placeholder="0" />
                        ) : <span style={{ color: '#9ca3af' }}>–</span>}
                      </td>
                      <td style={t.tdRight}>
                        {detaliat ? <strong>{fmt(l.valoare)}</strong> : (
                          <input type="number" value={l.valoare || ''} onChange={e => update(l.id, 'valoare', e.target.value)} style={t.inputNum} min={0} placeholder="0" />
                        )}
                      </td>
                      <td style={t.tdRight}><Badge origine={l.origine} nota={l.nota} /></td>
                      <td style={t.tdDel}>
                        <button onClick={() => onChange(investitie.filter(x => x.id !== l.id))} style={t.delBtn} title="Șterge">×</button>
                      </td>
                    </tr>
                  );
                }),
                <tr key={'f' + g.id}>
                  <td colSpan={6} style={{ padding: '6px 8px 14px', borderBottom: '1px solid #e5e7eb' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => onChange([...investitie, { id: 'nou_' + nextInvId++, grup: g.id === 'altele' ? undefined : g.id, nume: 'Element nou', cant: 1, pu: 0, valoare: 0, origine: 'estimat' as Origine }])} className="btn-accent-ghost"
                        style={{ border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '6px 12px', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                        + Adaugă rând aici
                      </button>
                      <span style={{ fontSize: '0.875rem' }}>Subtotal {g.nume.toLowerCase()}: <strong>{fmt(sub)} lei</strong></span>
                    </div>
                  </td>
                </tr>,
              ];
            })}
          </tbody>
        </table>
      </div>
      <button
        onClick={() => onChange([...investitie, { id: 'nou_' + nextInvId++, nume: 'Element nou', cant: 1, pu: 0, valoare: 0, origine: 'estimat' }])}
        className="btn-accent-ghost" style={t.addBtn}
      >+ Adaugă element într-o categorie nouă</button>

      <div style={{ marginTop: 20, border: '1px solid #e5e7eb', borderRadius: 12, overflow: 'hidden' }}>
        <div style={{ padding: '10px 14px', background: '#f0fdfa', fontWeight: 600, fontSize: '0.9375rem' }}>Totalul investiției, pe categorii</div>
        {sectiuni.map(({ g, rows }) => {
          const sub = rows.reduce((s, l) => s + (Number(l.valoare) || 0), 0);
          return (
            <div key={'r' + g.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 14px', borderTop: '1px solid #f1f5f9', fontSize: '0.875rem' }}>
              <span>{g.nume}</span><span style={{ whiteSpace: 'nowrap' }}>{fmt(sub)} lei <span style={{ color: '#9ca3af' }}>({total > 0 ? Math.round((sub / total) * 100) : 0}%)</span></span>
            </div>
          );
        })}
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', borderTop: '2px solid #0f766e', fontWeight: 700 }}>
          <span>Total investiție</span><span>{fmt(total)} lei</span>
        </div>
      </div>

      <div style={{ marginTop: 14, display: 'grid', gap: 6, fontSize: '0.875rem' }}>
        <div>Buget disponibil: <strong>{fmt(buget)} lei</strong></div>
        <div>
          Rămas pentru capital de lucru: <strong style={{ color: ramas < 0 ? '#b91c1c' : '#111' }}>{fmt(ramas)} lei</strong>
        </div>
        <div>Fond de rezervă recomandat: <strong>{fmt(rezervaRecomandata)} lei</strong></div>
      </div>
      {ramas < 0 && (
        <p style={{ ...t.mixWarn, color: '#b91c1c' }}>
          Investiția depășește bugetul cu {fmt(-ramas)} lei. Reduci elementele (ex.: echipamente second-hand) sau crești bugetul.
        </p>
      )}
      {ramas >= 0 && ramas < rezervaRecomandata && (
        <p style={t.mixWarn}>
          După investiție rămân {fmt(ramas)} lei, sub rezerva recomandată de {fmt(rezervaRecomandata)} lei. Primele luni pot fi pe minus.
        </p>
      )}
      <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 12, fontStyle: 'italic' }}>
        * Reperele pe grupuri sunt scalate după numărul de locuri. Prețurile echipamentelor sunt de obicei pentru modele de bază („de la”), uneori fără TVA.
        Stocul inițial e calculat separat. Cere oferte reale de la furnizori.
      </p>
    </div>
  );
}

export function PersonalTable({
  personal, onChange, venitLunar, program, setProgram, propuneEchipa, locuri, rest = true,
}: {
  rest?: boolean;
  personal: PostPersonal[]; onChange: (p: PostPersonal[]) => void; venitLunar: number;
  program: Program; setProgram: (p: Program) => void; propuneEchipa: () => void; locuri: number;
}) {
  const costLunar = personal.reduce((s, p) => s + (Number(p.nr) || 0) * (Number(p.brut) || 0) * CAM, 0);
  const pct = venitLunar > 0 ? (costLunar / venitLunar) * 100 : 0;
  const [lo, hi] = BENCHMARK.labor_pct;
  const totalAng = personal.reduce((s, p) => s + (Number(p.nr) || 0), 0);
  const oreSapt = program.zile * program.ore;

  function update(id: string, field: 'nume' | 'nr' | 'brut', raw: string) {
    onChange(personal.map(p => p.id === id
      ? { ...p, [field]: field === 'nume' ? raw : raw === '' ? 0 : Number(raw), origine: field === 'brut' ? 'estimat' : p.origine }
      : p));
  }
  const zoneIds = Object.keys(ZONE_PERSONAL);
  const sectiuni = [
    ...zoneIds.map(z => ({ z, nume: ZONE_PERSONAL[z], rows: personal.filter(p => p.zona === z) })),
    { z: 'altele', nume: 'Alte posturi', rows: personal.filter(p => !p.zona || !zoneIds.includes(p.zona)) },
  ].filter(x => x.rows.length > 0);

  return (
    <div>
      <div style={{ border: '1px solid #99f6e4', background: '#f0fdfa', borderRadius: 10, padding: 16, marginBottom: 20 }}>
        <h3 style={{ margin: '0 0 4px', fontSize: '1rem' }}>{rest ? 'Programul localului' : 'Programul de lucru'}</h3>
        <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 }}>
          {rest ? <>Câți oameni îți trebuie depinde de cât timp ții localul deschis. Alege programul, apoi apasă „Propune echipa” și lista de mai jos se completează după număr de locuri ({locuri}) și program. Numărul de zile deschise influențează și venitul lunar.</>
            : <>„Propune echipa” pune la loc echipa recomandată pentru ce ai ales la început și în Venituri.</>}
        </p>
        <Slider id="prog-zile" label="Zile deschise pe săptămână" min={1} max={7} step={1} value={program.zile} unit="zile" onChange={v => setProgram({ ...program, zile: v })} />
        <Slider id="prog-ore" label="Ore deschise pe zi" min={4} max={18} step={1} value={program.ore} unit="ore" onChange={v => setProgram({ ...program, ore: v })} />
        <p style={{ fontSize: '0.8125rem', color: '#374151', margin: '4px 0 12px' }}>
          Deschis <strong>{oreSapt} ore pe săptămână</strong>, aproximativ <strong>{zileLucrateLuna(program)} zile pe lună</strong>. Echipa de acum: <strong>{totalAng} persoane</strong>.
        </p>
        <button onClick={propuneEchipa} className="btn-accent-ghost" style={{ ...t.addBtn, marginTop: 0 }}>Propune echipa pentru acest program</button>
        <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '10px 0 0', lineHeight: 1.5 }}>
          {rest && <>Cum calculăm: {ACOPERIRE_PROGRAM.nota} </>}Aceasta este o estimare a platformei, nu o sursă publică. Apăsarea butonului înlocuiește lista de mai jos.
        </p>
      </div>

      <div style={t.tableWrap}>
        <table style={t.table}>
          <thead>
            <tr>
              <th style={t.thLeft}>Post</th>
              <th style={t.thRight}>Nr.</th>
              <th style={t.thRight}>Salariu brut (lei)</th>
              <th style={t.thRight}>≈ net (lei)</th>
              <th style={t.thRight}>Cost lunar (lei)</th>
              <th style={t.thRight}>Origine</th>
              <th style={t.thDel} />
            </tr>
          </thead>
          <tbody>
            {sectiuni.map(({ z, nume, rows }) => {
              const sub = rows.reduce((s, p) => s + (Number(p.nr) || 0) * (Number(p.brut) || 0) * CAM, 0);
              return [
                <tr key={'h' + z}>
                  <td colSpan={7} style={{ padding: '8px 8px 4px', fontWeight: 600, fontSize: '0.8125rem', background: '#f9fafb' }}>
                    {nume}
                  </td>
                </tr>,
                ...rows.map(p => {
                  return (
                    <tr key={p.id} style={t.tr}>
                      <td style={t.tdLeft}>
                        <input value={p.nume} onChange={e => update(p.id, 'nume', e.target.value)} style={t.inputText} />
                        {p.nota && (
                          <div style={{ fontSize: '0.6875rem', color: '#6b7280', marginTop: 2 }}>
                            {p.nota}
                          </div>
                        )}
                      </td>
                      <td style={t.tdRight}>
                        <input type="number" value={p.nr || ''} onChange={e => update(p.id, 'nr', e.target.value)} style={{ ...t.inputNum, width: 56 }} min={0} placeholder="0" />
                      </td>
                      <td style={t.tdRight}>
                        <input type="number" value={p.brut || ''} onChange={e => update(p.id, 'brut', e.target.value)} style={t.inputNum} min={0} placeholder="0" />
                      </td>
                      <td style={{ ...t.tdRight, color: '#6b7280', fontSize: '0.8125rem' }}>{fmt((Number(p.brut) || 0) * 0.585)}</td>
                      <td style={{ ...t.tdRight, color: '#6b7280', fontSize: '0.8125rem' }}>
                        {fmt((Number(p.nr) || 0) * (Number(p.brut) || 0) * CAM)}
                      </td>
                      <td style={t.tdRight}><Badge origine={p.origine} nota={p.nota} /></td>
                      <td style={t.tdDel}>
                        <button onClick={() => onChange(personal.filter(x => x.id !== p.id))} style={t.delBtn} title="Șterge">×</button>
                      </td>
                    </tr>
                  );
                }),
                <tr key={'f' + z}>
                  <td colSpan={7} style={{ padding: '6px 8px 14px', borderBottom: '1px solid #e5e7eb' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                      <button type="button" onClick={() => onChange([...personal, { id: 'post_' + nextPostId++, zona: z === 'altele' ? undefined : z, nume: 'Post nou', nr: 1, brut: 4325, origine: 'estimat' }])} className="btn-accent-ghost"
                        style={{ border: '1px dashed #0f766e', background: '#fff', color: '#0f766e', borderRadius: 8, padding: '6px 12px', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                        + Adaugă rând aici
                      </button>
                      <span style={{ fontSize: '0.875rem' }}>Subtotal {nume.toLowerCase()}: <strong>{fmt(sub)} lei</strong> / lună</span>
                    </div>
                  </td>
                </tr>,
              ];
            })}
          </tbody>
        </table>
      </div>
      <button
        onClick={() => onChange([...personal, { id: 'post_' + nextPostId++, nume: 'Post nou', nr: 1, brut: 4325, origine: 'estimat' }])}
        className="btn-accent-ghost" style={t.addBtn}
      >+ Adaugă post într-un departament nou</button>

      <div style={{ marginTop: 20, display: 'grid', gap: 6, fontSize: '0.875rem' }}>
        <div>Cost total personal (cu contribuția angajatorului 2,25%): <strong>{fmt(costLunar)} lei / lună</strong></div>
        <div>
          Pondere în venit: <strong style={{ color: rest && pct > hi ? '#b91c1c' : '#111' }}>{pct.toFixed(0)}%</strong>
          {rest && <>{' '}(reper {lo}–{hi}%)</>}
        </div>
      </div>
      {rest && pct > hi && (
        <p style={t.mixWarn}>
          Costul cu personalul depășește reperul de {hi}%. Verifică programul, numărul de angajați sau crește încasările.
        </p>
      )}
      <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 12, fontStyle: 'italic' }}>
        * Salariile sunt repere nete convertite aproximativ în brut (factor 0,585, de verificat cu un contabil); minimul brut folosit e {fmt(4325)} lei.
        Bacșișul nu e inclus.
      </p>
    </div>
  );
}


export function TaxeTable({
  taxe, setari, onChange, profitNet, tvaLunar,
}: {
  taxe: TaxeEfective; setari: SetariTaxe; onChange: (s: SetariTaxe) => void; profitNet: number; tvaLunar: number;
}) {
  const C = TAXE_COMUN;
  const set = (patch: Partial<SetariTaxe>) => onChange({ ...setari, ...patch });
  const chip = (activ: boolean): React.CSSProperties => ({
    minHeight: 44, padding: '8px 14px', borderRadius: 10, cursor: 'pointer', fontSize: '0.875rem',
    border: `1px solid ${activ ? '#0f766e' : '#e5e7eb'}`, backgroundColor: activ ? '#0f766e' : '#fff', color: activ ? '#fff' : '#111827',
  });
  const inp: React.CSSProperties = { width: 90, minHeight: 40, padding: '0 10px', border: '1px solid #e5e7eb', borderRadius: 8 };
  const card: React.CSSProperties = { border: '1px solid #e5e7eb', borderRadius: 10, padding: 16, backgroundColor: '#fff' };
  const mic: React.CSSProperties = { fontSize: '0.8125rem', color: '#6b7280' };
  const medie = cotaTvaMedie(setari);
  const dividende = C.dividende.cota.valoare;
  const ramas = profitNet > 0 ? profitNet * (1 - dividende / 100) : 0;

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <p style={{ ...mic, margin: 0 }}>
        Aici vezi ce regim fiscal folosește simularea. Pornește automat din venitul estimat, iar tu poți schimba orice. Datele fiscale sunt comune tuturor domeniilor și au fost verificate la {C._meta.ultima_verificare}.
      </p>

      <div style={card}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Venitul anual estimat, la capacitate, fără TVA</div>
        <div style={{ fontSize: '1.25rem', fontWeight: 600 }}>{Math.round(taxe.venitAnualLei).toLocaleString('ro-RO')} lei <span style={{ ...mic, fontWeight: 400 }}>(aprox. {Math.round(taxe.venitAnualEur).toLocaleString('ro-RO')} EUR)</span></div>
        <div style={{ ...mic, marginTop: 6 }}>
          Plafon micro: {C.micro.plafon_eur.valoare.toLocaleString('ro-RO')} EUR ({taxe.pesteMicro ? 'depășit' : 'în limită'}) · Plafon TVA: {C.tva.plafon_scutire_lei.valoare.toLocaleString('ro-RO')} lei ({taxe.pesteTva ? 'depășit' : 'în limită'})
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>Regim fiscal</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
          <button type="button" style={chip(setari.mod === 'auto')} onClick={() => set({ mod: 'auto' })}>Automat</button>
          <button type="button" style={chip(setari.mod === 'manual')} onClick={() => set({ mod: 'manual', regim: taxe.regim, platitorTva: taxe.platitorTva, cotaImpozit: taxe.cotaImpozit })}>Aleg eu</button>
        </div>
        <ul style={{ margin: '0 0 8px', paddingLeft: 18, fontSize: '0.875rem' }}>{taxe.motive.map((m, i) => <li key={i}>{m}</li>)}</ul>
        <div style={{ fontSize: '0.875rem' }}>
          Se folosește: <strong>{taxe.regim === 'micro' ? `impozit micro ${taxe.cotaImpozit}% din venit` : `impozit pe profit ${taxe.cotaImpozit}%`}</strong>
          {' · '}<strong>{taxe.platitorTva ? `plătitor de TVA (cotă medie ${medie.toLocaleString('ro-RO', { maximumFractionDigits: 1 })}%)` : 'neplătitor de TVA'}</strong>
        </div>
        {setari.mod === 'manual' && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginTop: 12 }}>
            <label style={{ fontSize: '0.875rem' }}>Impozit:{' '}
              <select value={setari.regim} onChange={e => set({ regim: e.target.value as 'micro' | 'profit', cotaImpozit: e.target.value === 'micro' ? C.micro.cota.valoare : C.profit.cota.valoare })}
                style={{ minHeight: 40, padding: '0 8px', border: '1px solid #e5e7eb', borderRadius: 8 }}>
                <option value="micro">Micro ({C.micro.cota.valoare}% din venit)</option>
                <option value="profit">Profit ({C.profit.cota.valoare}%)</option>
              </select>
            </label>
            <label style={{ fontSize: '0.875rem' }}>Cotă impozit (%):{' '}
              <input type="number" min={0} step="0.5" value={setari.cotaImpozit} onChange={e => set({ cotaImpozit: Number(e.target.value) })} style={inp} />
            </label>
            <label style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox" checked={setari.platitorTva} onChange={e => set({ platitorTva: e.target.checked })} style={{ width: 20, height: 20, accentColor: '#0f766e' }} />
              Plătitor de TVA
            </label>
          </div>
        )}
      </div>

      <div style={card}>
        <div style={{ fontWeight: 600, marginBottom: 8 }}>TVA</div>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
          <label style={{ fontSize: '0.875rem' }}>Cotă redusă de TVA (%):{' '}
            <input type="number" min={0} step="1" value={setari.cotaTva} onChange={e => set({ cotaTva: Number(e.target.value) })} style={inp} />
          </label>
          <label style={{ fontSize: '0.875rem' }}>Vânzări la {C.tva.standard.valoare}% (alcool, băuturi cu zahăr), din total (%):{' '}
            <input type="number" min={0} max={100} step="1" value={setari.pondere21} onChange={e => set({ pondere21: Number(e.target.value) })} style={inp} />
            {' '}<span style={{ fontSize: '0.6875rem', padding: '2px 6px', borderRadius: 4, backgroundColor: '#fffbeb', color: '#92400e' }}>estimat</span>
          </label>
        </div>
        <div style={{ ...mic, marginTop: 8 }}>
          Cotă medie folosită în calcul: <strong>{medie.toLocaleString('ro-RO', { maximumFractionDigits: 1 })}%</strong>. Se folosește aceeași cotă la vânzări și la cumpărările de marfă (aproximare). TVA-ul la chirie, utilități și alte cheltuieli nu e calculat separat.
          {taxe.platitorTva && tvaLunar !== 0 && <> TVA de plată estimat: <strong>{Math.round(tvaLunar).toLocaleString('ro-RO')} lei/lună</strong>.</>}
        </div>
        <div style={{ fontSize: '0.8125rem', color: '#92400e', backgroundColor: '#fffbeb', borderRadius: 8, padding: '8px 12px', marginTop: 10 }}>
          ⚠️ {C.tva.redus_horeca.nota} Verifică cu un contabil înainte să te bazezi pe 11%.
        </div>
      </div>

      <div style={card}>
        <div style={{ fontWeight: 600, marginBottom: 6 }}>Ce rămâne în mâna ta</div>
        <div style={{ fontSize: '0.875rem' }}>
          Profit net lunar al firmei: <strong>{Math.round(profitNet).toLocaleString('ro-RO')} lei</strong>.
          {profitNet > 0
            ? <> Dacă îl scoți ca dividende, după impozitul de {dividende}% rămân aproximativ <strong>{Math.round(ramas).toLocaleString('ro-RO')} lei/lună</strong>.</>
            : <> Nu există profit de scos ca dividende în această configurație.</>}
        </div>
        <div style={{ ...mic, marginTop: 6 }}>{C.dividende.cass_procent.nota} Calculul de mai sus nu include CASS.</div>
      </div>

    </div>
  );
}
