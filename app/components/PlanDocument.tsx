'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import type { CapitolCfg, Bloc } from './CapitolBlocuri';

// Documentul complet al planului, formatat pentru tipar. "Salveaza ca PDF" = dialogul de tiparire al browserului.
const ACCENT = '#0f766e';

type Par = { titlu: string; text: string };
type ChData = { formData?: Record<string, unknown>; assembledData?: Par[] | null; isSaved?: boolean };
type Linie = { id: string | number; nume: string; valoare: number; origine?: string; nota?: string };
type Post = { id: string; nume: string; nr: number; brut: number; origine?: string };
type Chelt = { id: number; nume: string; categorie: string; valoare: number; tip: 'fix' | 'pct_venit' };
type Meniu = { id: number; nume: string; pret: number; cost: number; mix_pct: number };
type Sursa = { titlu: string; url: string };

const lei = (n: unknown) => `${Math.round(Number(n) || 0).toLocaleString('ro-RO')} lei`;
const nr = (n: unknown) => Math.round(Number(n) || 0).toLocaleString('ro-RO');
const ETICHETE_VAR: Record<string, string> = {
  pret_mediu: 'Prețul mediu', clienti_zi: 'Clienți pe zi', cost_mediu: 'Costul mărfii',
  cost_personal: 'Costul personalului', chirie: 'Chiria', pierderi_pct: 'Pierderile de marfă',
};
const STARI: Record<string, string> = { nu_am: 'Nu am', in_lucru: 'În lucru', obtinut: 'Obținut', nu_se_aplica: 'Nu se aplică' };

export default function PlanDocument(props: {
  concept: string; numeLocal?: string; localitate: string; suprafata: number;
  chapters: Record<number, ChData | undefined>;
  chapterTitles: { id: number; title: string }[];
  cfg: Record<string, unknown>;
  rez: Record<string, unknown>;
  investitie: Linie[]; personal: Post[]; cheltuieli: Chelt[]; meniu: Meniu[];
  catLabels: Record<string, string>;
  alerte: { nivel: string; mesaj: string }[];
  taxe?: { platitorTva: boolean; cotaTva: number; regim: string; cotaImpozit: number; venitAnualLei: number; venitAnualEur: number; motive: string[] };
  surse: Sursa[];
  onClose: () => void;
}) {
  const { chapters, rez, cfg } = props;
  const r = rez as Record<string, number | null | undefined>;
  const azi = new Date().toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  const par = (n: number) => chapters[n]?.assembledData || [];
  const aut = ((cfg.capitol6 as CapitolCfg)?.blocuri || []).find(b => b.tip === 'autorizatii');
  const c8 = (cfg.capitol8 as CapitolCfg)?.blocuri || [];
  const canale = c8.find(b => b.tip === 'canale');

  const Text = ({ n }: { n: number }) => {
    const p = par(n);
    if (!p.length) return <p className="gol">Acest capitol nu a fost încă confirmat.</p>;
    return <>{p.map((x, i) => (
      <div key={i} className="par">
        {n !== 1 && <h3>{x.titlu}</h3>}
        {n === 1 && x.titlu !== 'Pe scurt' ? <h3>{x.titlu}</h3> : null}
        {x.text.split('\n').filter(Boolean).map((l, j) => <p key={j}>{l}</p>)}
      </div>
    ))}</>;
  };
  const Table = ({ cap, rows, foot, align }: { cap?: string; rows: (string | number)[][]; foot?: (string | number)[]; align?: ('l' | 'r')[] }) => (
    <table>
      {cap && <caption>{cap}</caption>}
      <thead><tr>{rows[0].map((h, i) => <th key={i} className={align?.[i] === 'r' ? 'r' : ''}>{h}</th>)}</tr></thead>
      <tbody>{rows.slice(1).map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j} className={align?.[j] === 'r' ? 'r' : ''}>{c}</td>)}</tr>)}</tbody>
      {foot && <tfoot><tr>{foot.map((c, j) => <td key={j} className={align?.[j] === 'r' ? 'r' : ''}><strong>{c}</strong></td>)}</tr></tfoot>}
    </table>
  );

  // ---- cap 6: autorizatii ----
  const stAut = (chapters[6]?.formData?.[aut?.id || 'autorizatii'] as Record<string, string> | undefined) || {};
  const pretAut = (chapters[6]?.formData?.[(aut?.id || 'autorizatii') + '_pret'] as Record<string, number | string> | undefined) || {};
  const rAut = (aut?.elemente || []).map(e => {
    const st = stAut[e.id] || (e.obligatoriu === 'depinde' ? 'nu_se_aplica' : 'nu_am');
    const real = pretAut[e.id] !== undefined && pretAut[e.id] !== '' ? Number(pretAut[e.id]) : null;
    const cost = real ?? e.cost_tipic ?? null;
    return { e, st, real, cost };
  }).filter(x => x.st !== 'nu_se_aplica');

  // ---- cap 7 ----
  const totalInv = props.investitie.reduce((a, l) => a + (Number(l.valoare) || 0), 0);
  const venit = Number(r.venitLunar) || 0;
  const fixe = props.cheltuieli.filter(c => c.tip === 'fix');
  const pct = props.cheltuieli.filter(c => c.tip === 'pct_venit');
  const totalPersonal = props.personal.reduce((a, p) => a + p.nr * p.brut, 0);
  const serie = ((rez.serieCash as { luna: number; cash: number }[]) || []);

  // ---- cap 8 ----
  const actC = ((chapters[8]?.formData?.[canale?.id || ''] as Record<string, boolean>) || {});
  const sumeC = ((chapters[8]?.formData?.[(canale?.id || '') + '_suma'] as Record<string, number | string>) || {});
  const rCanale = (canale?.canale || []).filter(c => actC[c.id]).map(c => {
    const s = sumeC[c.id] !== undefined && sumeC[c.id] !== '' ? Number(sumeC[c.id]) : null;
    return { c, suma: s ?? c.cost_tipic ?? 0, verificat: s != null };
  });

  const sens = ((rez.sensibilitate as { variabila: string; impactPlus: number; impactMinus: number; eticheta: string }[]) || []);
  const titlu = (id: number) => props.chapterTitles.find(c => c.id === id)?.title || `Capitolul ${id}`;
  const H = ({ n }: { n: number }) => <h2 className={n === 1 ? '' : 'pb'}>{n}. {titlu(n)}</h2>;

  const Doc = (
    <div id="plan-print-root">
      <style>{`
        #plan-print-root{position:fixed;inset:0;z-index:2000;overflow:auto;background:#e5e7eb;}
        #plan-print-root .bara{position:sticky;top:0;z-index:5;display:flex;gap:8px;justify-content:flex-end;padding:10px 16px;background:#fff;border-bottom:1px solid #d1d5db;flex-wrap:wrap}
        #plan-print-root .bara button{min-height:44px;padding:0 18px;border-radius:8px;border:1px solid #d1d5db;background:#fff;cursor:pointer;font-weight:500}
        #plan-print-root .bara button.p{background:${ACCENT};color:#fff;border-color:${ACCENT};font-weight:600}
        #plan-print{max-width:820px;margin:16px auto;background:#fff;padding:48px 56px;color:#111827;font-family:Georgia,'Times New Roman',serif;line-height:1.6;font-size:11pt;box-sizing:border-box}
        #plan-print h1{font-size:30pt;margin:0 0 8px;color:${ACCENT};font-family:system-ui,sans-serif}
        #plan-print h2{font-size:17pt;margin:0 0 14px;padding-bottom:6px;border-bottom:2px solid ${ACCENT};color:${ACCENT};font-family:system-ui,sans-serif}
        #plan-print h3{font-size:12pt;margin:14px 0 4px;font-family:system-ui,sans-serif}
        #plan-print h4{font-size:11pt;margin:16px 0 6px;font-family:system-ui,sans-serif}
        #plan-print p{margin:0 0 8px;text-align:justify}
        #plan-print .gol{color:#9ca3af;font-style:italic}
        #plan-print .coperta{min-height:240px;padding:60px 0 40px}
        #plan-print .sub{color:#4b5563;font-size:13pt}
        #plan-print .mic{font-size:9pt;color:#6b7280}
        #plan-print table{border-collapse:collapse;width:100%;margin:8px 0 16px;font-size:9.5pt;font-family:system-ui,sans-serif}
        #plan-print caption{text-align:left;font-weight:600;margin-bottom:4px}
        #plan-print th,#plan-print td{border:1px solid #d1d5db;padding:5px 8px;text-align:left;vertical-align:top}
        #plan-print th{background:#f0fdfa}
        #plan-print .r{text-align:right;white-space:nowrap}
        #plan-print ul{margin:4px 0 10px 18px;padding:0;font-size:10pt}
        #plan-print .cols{column-count:2;column-gap:24px}
        #plan-print .cuprins li{list-style:none;margin:2px 0;font-family:system-ui,sans-serif}
        @media (max-width:700px){#plan-print{padding:24px 18px;margin:0}#plan-print h1{font-size:22pt}#plan-print table{display:block;overflow-x:auto}#plan-print .cols{column-count:1}}
        @media print{
          html,body{height:auto !important;overflow:visible !important}
          body > *:not(#plan-print-root){display:none !important}
          #plan-print-root{position:static !important;overflow:visible !important;background:#fff !important}
          #plan-print-root .bara{display:none !important}
          #plan-print{margin:0;max-width:none;padding:0;box-shadow:none}
          #plan-print .pb{break-before:page}
          #plan-print tr{break-inside:avoid}
          #plan-print h2,#plan-print h3,#plan-print h4,#plan-print caption{break-after:avoid}
          #plan-print table{display:table;overflow:visible}
          @page{size:A4;margin:16mm}
        }
      `}</style>
      <div className="bara">
        <button onClick={props.onClose}>Închide</button>
        <button className="p" onClick={() => window.print()}>Salvează ca PDF</button>
      </div>
      <div id="plan-print">
        <div className="coperta">
          <h1>{props.numeLocal ? `Plan de afaceri: ${props.numeLocal}` : 'Plan de afaceri'}</h1>
          <div className="sub">{[props.concept, props.localitate].filter(Boolean).join(' · ')}</div>
          <p className="mic" style={{ marginTop: 24 }}>Document generat la {azi} pe planurideafaceri.ro. Cifrele sunt estimări pe baza datelor introduse și a surselor publice citate la final. Nu sunt oferte și nu înlocuiesc sfatul unui contabil sau al unui consultant.</p>
        </div>
        <h3>Cuprins</h3>
        <ul className="cuprins">{props.chapterTitles.map(c => <li key={c.id}>{c.id}. {c.title}</li>)}<li>Surse și precizări</li></ul>

        <H n={1} />
        <Text n={1} />

        <H n={2} /><Text n={2} />
        <H n={3} /><Text n={3} />
        <H n={4} /><Text n={4} />
        <H n={5} /><Text n={5} />

        <H n={6} />
        <Text n={6} />
        {rAut.length > 0 && <>
          <Table cap="Autorizații, avize și documente" align={['l', 'l', 'l', 'r', 'r']}
            rows={[['Document', 'Instituție', 'Stare', 'Cost', 'Durată'],
              ...rAut.map(({ e, st, real, cost }) => [e.nume, e.emitent, STARI[st] || st,
                cost == null ? 'cere ofertă' : `${nr(cost)} lei${real != null ? ' (verificat)' : ' (estimat)'}`,
                e.durata_zile ? `${e.durata_zile} zile` : '-'])]} />
          <h4>Acte necesare (informativ)</h4>
          <p className="mic">Listele de mai jos sunt orientative. Actele cerute diferă de la o primărie la alta, de la județ la județ și după tipul și mărimea localului. Confirmă lista la instituția care emite documentul înainte să depui dosarul.</p>
          {(aut?.acte_generale?.length ?? 0) > 0 && <><h3>Acte generale</h3><ul>{aut!.acte_generale!.map((x, i) => <li key={i}>{x}</li>)}</ul></>}
          {rAut.filter(x => x.e.acte && x.e.acte.length > 0).map(({ e }) => (
            <div key={e.id} style={{ breakInside: 'avoid' }}>
              <h3>{e.nume}</h3>
              <ul>{e.acte!.map((x, i) => <li key={i}>{x}</li>)}</ul>
              {e.acte_nota && <p className="mic">{e.acte_nota}</p>}
            </div>
          ))}
        </>}

        <H n={7} />
        <p>Indicatorii de mai jos sunt calculați de motorul de simulare al platformei, la capacitate normală de funcționare.</p>
        <Table cap="Indicatori principali" align={['l', 'r']} rows={[['Indicator', 'Valoare'],
          ['Investiție inițială totală', lei(r.investitieTotala)],
          ['Venit lunar net', lei(r.venitLunar)],
          ['Profit net lunar', lei(r.profitNet)],
          ['Marjă netă', `${(Number(r.marjaNetaPct) || 0).toLocaleString('ro-RO', { maximumFractionDigits: 1 })}%`],
          ['Prag de rentabilitate', r.pragRupere != null ? `${Math.round(Number(r.pragRupere))} clienți pe zi` : '-'],
          ['Clienți pe zi planificați', `${Math.round(Number(r.clientiZiFinal) || 0)}`],
          ['Recuperarea investiției', r.lunaRecuperare != null ? `luna ${r.lunaRecuperare}` : 'peste orizontul de 24 de luni'],
          ['Sold minim de numerar', `${lei(r.cashMinim)} (luna ${r.lunaCashMinim})`]]} />
        {props.taxe && <>
          <Table cap="Regim fiscal folosit în simulare" align={['l', 'r']} rows={[['Element', 'Valoare'],
            ['Venit anual estimat, fără TVA', `${lei(props.taxe.venitAnualLei)} (aprox. ${nr(props.taxe.venitAnualEur)} EUR)`],
            ['Impozit', props.taxe.regim === 'micro' ? `micro ${props.taxe.cotaImpozit}% din venit` : `pe profit ${props.taxe.cotaImpozit}%`],
            ['TVA', props.taxe.platitorTva ? `plătitor, cotă medie ${props.taxe.cotaTva.toLocaleString('ro-RO', { maximumFractionDigits: 1 })}%` : 'neplătitor']]} />
          <ul>{props.taxe.motive.map((m, i) => <li key={i}>{m}</li>)}</ul>
          <p className="mic">Regulile fiscale se schimbă des, iar cota redusă de TVA pentru restaurante nu este confirmată oficial pentru 2027. Verifică cu un contabil.</p>
        </>}
        <Table cap="Investiția inițială" align={['l', 'r', 'l']} rows={[['Element', 'Valoare', 'Origine'],
          ...props.investitie.map(l => [l.nume, lei(l.valoare), l.origine === 'sursa' ? 'din sursă' : 'estimat'])]}
          foot={['Total', lei(totalInv), '']} />
        <Table cap="Personal" align={['l', 'r', 'r', 'r']} rows={[['Post', 'Număr', 'Salariu brut', 'Cost lunar brut'],
          ...props.personal.map(p => [p.nume, p.nr, lei(p.brut), lei(p.nr * p.brut)])]}
          foot={['Total', props.personal.reduce((a, p) => a + p.nr, 0), '', lei(totalPersonal)]} />
        <Table cap="Cheltuieli lunare fixe" align={['l', 'l', 'r']} rows={[['Cheltuială', 'Categorie', 'Valoare lunară'],
          ...fixe.map(c => [c.nume, props.catLabels[c.categorie] || c.categorie, lei(c.valoare)])]} />
        {pct.length > 0 && <Table cap="Cheltuieli variabile (procent din încasări)" align={['l', 'l', 'r']} rows={[['Cheltuială', 'Categorie', 'Procent'],
          ...pct.map(c => [c.nume, props.catLabels[c.categorie] || c.categorie, `${c.valoare.toLocaleString('ro-RO')}%`])]} />}
        <Table cap="Meniu (coș mediu per client)" align={['l', 'r', 'r', 'r']} rows={[['Produs', 'Preț', 'Cost', 'Pondere'],
          ...props.meniu.map(m => [m.nume, lei(m.pret), lei(m.cost), `${m.mix_pct}%`])]} />
        {serie.length > 0 && <>
          <h4>Proiecția de numerar, lună cu lună</h4>
          <div className="cols">
            <Table align={['l', 'r']} rows={[['Luna', 'Sold (lei)'], ...serie.map(s => [s.luna < 0 ? `${s.luna} (înainte de deschidere)` : s.luna === 0 ? 'Pre-deschidere' : `${s.luna}`, nr(s.cash)])]} />
          </div>
        </>}

        <H n={8} />
        <Text n={8} />
        {rCanale.length > 0 && <Table cap="Buget de marketing pe canale" align={['l', 'r', 'l']} rows={[['Canal', 'Sumă lunară', 'Origine'],
          ...rCanale.map(({ c, suma, verificat }) => [c.nume, lei(suma), verificat ? 'verificat de utilizator' : 'estimat']) ]}
          foot={['Total lunar', lei(rCanale.reduce((a, x) => a + x.suma, 0)), '']} />}

        <H n={9} />
        {par(5).find(p => p.titlu.startsWith('Riscuri')) && <><h3>Riscuri operaționale</h3><p>{par(5).find(p => p.titlu.startsWith('Riscuri'))!.text}</p></>}
        {sens.length > 0 && <>
          <p>Tabelul arată cât se modifică profitul net dacă o variabilă crește sau scade cu 10%. Cu cât procentul e mai mare, cu atât planul depinde mai mult de acea variabilă.</p>
          <Table cap="Sensibilitatea profitului la variații de 10%" align={['l', 'r', 'r', 'l']} rows={[['Variabilă', 'Dacă crește 10%', 'Dacă scade 10%', 'Importanță'],
            ...sens.map(s => [ETICHETE_VAR[s.variabila] || s.variabila, `${s.impactPlus.toLocaleString('ro-RO', { maximumFractionDigits: 0 })}%`, `${s.impactMinus.toLocaleString('ro-RO', { maximumFractionDigits: 0 })}%`, s.eticheta])]} />
        </>}
        {props.alerte.length > 0 && <><h3>Verificări automate</h3><ul>{props.alerte.filter(a => a.nivel !== 'success').map((a, i) => <li key={i}>{a.mesaj}</li>)}</ul></>}

        <H n={10} />
        <Text n={10} />

        <h2 className="pb">Surse și precizări</h2>
        <p>Cifrele din plan provin din valorile introduse de utilizator, din estimări ale platformei (marcate „estimat") și din sursele publice de mai jos. Sursele sunt ghiduri și pagini publice, nu oferte. Prețurile și regulile se pot schimba și diferă de la o localitate la alta.</p>
        <ul>{props.surse.map((s, i) => <li key={i}>{s.titlu}: {s.url}</li>)}</ul>
        <p className="mic">Planul este un instrument de simulare. Verifică cifrele cu oferte reale, cu instituțiile emitente și cu un contabil înainte de a lua decizii financiare.</p>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? null : createPortal(Doc, document.body);
}
export type { Bloc };
