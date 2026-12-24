/** @jsxImportSource @/lib/jsx */
'use client';
import { UNITATE, etichete, scenarii as scenariiDom, arePropriu, type DomeniuDash } from '@/lib/domenii';

import React from 'react';
import { createPortal } from 'react-dom';
import type { CapitolCfg, Bloc } from './CapitolBlocuri';
import cfgDet from '@/configs/restaurant.detaliat.json';
import { GRUPURI_GHID } from '@/lib/ghidLocal';
import { type LunaProiectie, Finantare, Verdict, rataLunara, serieCuFinantare, proiectie36, peAni } from '@/lib/decizie';
import type { Canale } from '@/lib/canale';
import type { InfoPlan } from '@/app/dashboard/InfoPlan';
import { ZONE_PERSONAL } from '@/lib/financiar';

// Documentul complet al planului, formatat pentru tipar. "Salveaza ca PDF" = dialogul de tiparire al browserului.
const ACCENT = '#0f766e';

type Par = { titlu: string; text: string };
type ChData = { formData?: Record<string, unknown>; assembledData?: Par[] | null; isSaved?: boolean };
type Linie = { id: string | number; nume: string; valoare: number; origine?: string; nota?: string; grup?: string };
type Post = { id: string; nume: string; nr: number; brut: number; origine?: string; zona?: string };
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

type Scen = { eticheta: string; nota: string; profit: number; rec: number | null; lipsa: number; venit: number; cashMinim: number };
type Produs = { id: string; cat: string; nume: string; pret: number; cost: number };
const CAM = 1.0225;
const pctf = (n: number) => `${(Number(n) || 0).toLocaleString('ro-RO', { maximumFractionDigits: 1 })}%`;
const GRUPURI = [...GRUPURI_GHID, ...(cfgDet.grupuri_investitie as { id: string; nume: string }[]).filter(g => !GRUPURI_GHID.some(x => x.id === g.id))];

export default function PlanDocument(props: {
  marime?: string; concept: string; numeLocal?: string; localitate: string; suprafata: number;
  chapters: Record<number, ChData | undefined>;
  chapterTitles: { id: number; title: string }[];
  cfg: Record<string, unknown>;
  rez: Record<string, unknown>;
  investitie: Linie[]; personal: Post[]; cheltuieli: Chelt[]; meniu: Meniu[];
  catLabels: Record<string, string>;
  alerte: { nivel: string; mesaj: string }[];
  taxe?: { platitorTva: boolean; cotaTva: number; regim: string; cotaImpozit: number; venitAnualLei: number; venitAnualEur: number; motive: string[] };
  surse: Sursa[];
  domeniu?: DomeniuDash; produse?: Produs[]; program?: { zile: number; ore: number }; buget?: number;
  finantare?: Finantare; verdict?: Verdict; scenarii?: Scen[];
  info?: InfoPlan;
  lipsa?: number[]; onMergiCapitol?: (n: number) => void;
  clientiZi?: number; rampaLuni?: number; canale?: Canale; tipZona?: string; rezRealist?: Record<string, unknown>;
  onClose: () => void;
}) {
  const { chapters, cfg } = props;
  const rez = props.rezRealist ?? props.rez;
  const r = rez as Record<string, number | null | undefined>;
  const azi = new Date().toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  const par = (n: number) => chapters[n]?.assembledData || [];
  const aut = ((cfg.capitol6 as CapitolCfg)?.blocuri || []).find(b => b.tip === 'autorizatii');
  const c8 = (cfg.capitol8 as CapitolCfg)?.blocuri || [];
  const canale = c8.find(b => b.tip === 'canale');
  const buget = props.buget ?? Number(r.investitieTotala) ?? 0;
  const fin: Finantare = props.finantare ?? { credit: 0, dobanda: 0, ani: 5, alteSurse: 0, numeAlteSurse: 'Alte surse' };
  const v = props.verdict;
  const nume = props.numeLocal?.trim() || '';
  const info = props.info;
  const Para = ({ t, x }: { t: string; x?: string }) => x && x.trim() ? <div className="par"><h3>{t}</h3>{x.split('\n').filter(Boolean).map((l, j) => <p key={j}>{l}</p>)}</div> : null;
  const lista = (x: string) => x.split('\n').map(y => y.trim().replace(/^[-•]\s*/, '')).filter(Boolean);

  const Text = ({ n }: { n: number }) => {
    const p = par(n);
    if (!p.length) return <p className="gol">[De completat] Acest capitol nu a fost încă scris. Completează-l în platformă înainte de a prezenta planul.</p>;
    return <>{p.map((x, i) => (
      <div key={i} className="par">
        {(n !== 1 || x.titlu !== 'Pe scurt') && <h3>{x.titlu}</h3>}
        {x.text.split('\n').filter(Boolean).map((l, j) => <p key={j}>{l}</p>)}
      </div>
    ))}</>;
  };
  const Table = ({ cap, rows, foot, align, cls }: { cap?: string; rows: (React.ReactNode)[][]; foot?: (React.ReactNode)[]; align?: ('l' | 'r')[]; cls?: string }) => (
    <table className={cls}>
      {cap && <caption>{cap}</caption>}
      <thead><tr>{rows[0].map((h, i) => <th key={i} className={align?.[i] === 'r' ? 'r' : ''}>{h}</th>)}</tr></thead>
      <tbody>{rows.slice(1).map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j} className={align?.[j] === 'r' ? 'r' : ''}>{c}</td>)}</tr>)}</tbody>
      {foot && <tfoot><tr>{foot.map((c, j) => <td key={j} className={align?.[j] === 'r' ? 'r' : ''}><strong>{c}</strong></td>)}</tr></tfoot>}
    </table>
  );

  // ---- autorizatii ----
  const stAut = (chapters[6]?.formData?.[aut?.id || 'autorizatii'] as Record<string, string> | undefined) || {};
  const pretAut = (chapters[6]?.formData?.[(aut?.id || 'autorizatii') + '_pret'] as Record<string, number | string> | undefined) || {};
  const rAut = (aut?.elemente || []).map(e => {
    const st = stAut[e.id] || (e.obligatoriu === 'depinde' ? 'nu_se_aplica' : 'nu_am');
    const real = pretAut[e.id] !== undefined && pretAut[e.id] !== '' ? Number(pretAut[e.id]) : null;
    const cost = real ?? e.cost_tipic ?? null;
    return { e, st, real, cost };
  }).filter(x => x.st !== 'nu_se_aplica');

  // ---- financiar ----
  const totalInv = props.investitie.reduce((a, l) => a + (Number(l.valoare) || 0), 0);
  const venit = Number(r.venitLunar) || 0;
  const fixe = props.cheltuieli.filter(c => c.tip === 'fix');
  const pct = props.cheltuieli.filter(c => c.tip === 'pct_venit');
  const persCost = props.personal.reduce((a, p) => a + p.nr * p.brut * CAM, 0);
  const persNr = props.personal.reduce((a, p) => a + p.nr, 0);
  const chirie = props.cheltuieli.filter(c => c.tip === 'fix' && /^(chirie|taxă loc)/i.test(c.nume.trim())).reduce((a, c) => a + c.valoare, 0);
  const regim = (props.taxe?.regim === 'micro' ? 'micro' : 'profit') as 'micro' | 'profit';
  const cotaImp = props.taxe?.cotaImpozit ?? 16;
  const luniAgro = r.luniProiectie as LunaProiectie[] | undefined;
  const luni = luniAgro ? luniAgro.slice(0, 36) : proiectie36({ rez, personalCost: persCost, chirie, rampaLuni: props.rampaLuni ?? 3, clientiZi: props.clientiZi ?? Number(r.clientiZiFinal) ?? 0, canale: props.canale, regim, cotaImpozit: cotaImp });
  const ani = peAni(luni);
  // dobanda si principal pe ani, din graficul de rambursare
  const rata = rataLunara(fin.credit, fin.dobanda, fin.ani);
  const nRate = Math.round(fin.ani * 12);
  const credAn = [0, 0, 0, 0, 0].map(() => ({ dob: 0, princ: 0, sold: 0 }));
  { let sold = fin.credit; const i = fin.dobanda / 100 / 12;
    for (let m = 0; m < 60; m++) { const a = Math.floor(m / 12); if (m < nRate && sold > 0) { const d = sold * i; const pr = Math.min(sold, rata - d); credAn[a].dob += d; credAn[a].princ += pr; sold -= pr; } credAn[a].sold = sold; } }
  const depozit = props.investitie.filter(l => /depozit|garanție/i.test(l.nume)).reduce((a, l) => a + l.valoare, 0);
  const amortizabil = Math.max(0, totalInv - depozit);
  const amortAn = amortizabil / 5;
  const ani5 = luniAgro && luniAgro.length >= 60
    ? [0, 1, 2, 3, 4].map(a => { const sl = luniAgro.slice(a * 12, a * 12 + 12); const t = (k: keyof LunaProiectie) => sl.reduce((x, y) => x + (y[k] as number), 0);
        return { an: a + 1, venit: t('venit'), marfa: t('marfa'), personal: t('personal'), chirie: t('chirie'), alte: t('alte'), profitBrut: t('profitBrut'), impozit: t('impozit'), profitNet: t('profitNet') }; })
    : [...ani, { ...ani[2], an: 4 }, { ...ani[2], an: 5 }];
  const pl = ani5.map((a, k) => {
    const pb = a.profitBrut - credAn[k].dob - amortAn;
    const imp = regim === 'micro' ? a.venit * cotaImp / 100 : Math.max(0, pb) * cotaImp / 100;
    return { ...a, dob: credAn[k].dob, amort: amortAn, pbDupaDob: pb, imp, net: pb - imp, numerarNet: pb - imp + amortAn };
  });
  const serieF = serieCuFinantare(((rez.serieCash as { luna: number; cash: number }[]) || []), fin);
  const soldLa = (m: number) => serieF.find(x => x.luna === m)?.cash;
  const minF = serieF.length ? serieF.reduce((a, x) => (x.cash < a.cash ? x : a), serieF[0]) : null;
  const surseTot = buget + fin.credit + fin.alteSurse;
  const pretMediu = Number((rez.meniu as { pretMediu?: number })?.pretMediu) || 0;
  const foodCost = Number((rez.meniu as { foodCostPct?: number })?.foodCostPct) || 0;
  const dom: DomeniuDash = props.domeniu ?? 'restaurant';
  const U = UNITATE[dom], ET = etichete(dom), propriu = arePropriu(dom), rest = dom === 'restaurant';
  const oriz = propriu ? 'peste 5 ani' : 'peste 36 de luni';
  const anexa = r.anexa as string[][] | undefined;
  // pragul exact (motorul rotunjește în sus la întreg; la unități fracționare contează)
  const pragMotor = r.pragRupere as number | null;
  const fixeP = Number(r.cheltuieliFixe) || 0, contribP = (Number(r.profitOperational) || 0) + fixeP, czP = Number(r.clientiZiFinal) || 0;
  const prag = dom === 'restaurant' ? pragMotor : (czP > 0 && contribP > 0 ? fixeP * czP / contribP : pragMotor);
  const czf = Number(r.clientiZiFinal) || 0;
  const marjaSig = prag && czf > 0 ? ((czf - prag) / czf) * 100 : null;
  const roi = totalInv > 0 ? (pl[1].net / totalInv) * 100 : 0;
  const dscr = rata > 0 ? (pl[1].numerarNet + pl[1].dob) / (rata * 12) : null;
  const zileLuna = Math.round((props.program?.zile ?? 6) * 4.345);
  const unit = (x: number) => U.per === 'an' ? `${Math.round(x)} ${U.plural} pe an` : U.per === 'lună' ? `${(x * zileLuna).toFixed(1).replace('.', ',')} ${U.plural} pe lună` : `${dom === 'restaurant' ? Math.round(x) : x.toFixed(1).replace('.', ',')} ${U.plural} pe zi`;
  const grupuri = GRUPURI.map(g => ({ g, linii: props.investitie.filter(l => l.grup === g.id) })).filter(x => x.linii.length > 0);
  const faraGrup = props.investitie.filter(l => !GRUPURI.some(g => g.id === l.grup));

  // ---- marketing ----
  const actC = ((chapters[8]?.formData?.[canale?.id || ''] as Record<string, boolean>) || {});
  const sumeC = ((chapters[8]?.formData?.[(canale?.id || '') + '_suma'] as Record<string, number | string>) || {});
  const rCanale = (canale?.canale || []).filter(c => actC[c.id]).map(c => {
    const s = sumeC[c.id] !== undefined && sumeC[c.id] !== '' ? Number(sumeC[c.id]) : null;
    return { c, suma: s ?? c.cost_tipic ?? 0, verificat: s != null };
  });

  const sens = ((rez.sensibilitate as { variabila: string; impactPlus: number; impactMinus: number; eticheta: string }[]) || []);
  const titlu = (id: number) => props.chapterTitles.find(c => c.id === id)?.title || `Capitolul ${id}`;
  const H = ({ n }: { n: number }) => <h2 className="pb">{n}. {titlu(n)}</h2>;
  const verdictCul = v ? { verde: '#166534', galben: '#92400e', rosu: '#b91c1c' }[v.nivel] : '#111';
  const anLabel = ['Anul 1', 'Anul 2', 'Anul 3'];
  const anLabel5 = propriu ? ['Anul 1', 'Anul 2', 'Anul 3', 'Anul 4', 'Anul 5'] : ['Anul 1', 'Anul 2', 'Anul 3', 'Anul 4*', 'Anul 5*'];

  const Doc = (
    <div id="plan-print-root">
      <style>{`
        #plan-print-root{position:fixed;inset:0;z-index:2000;overflow:auto;background:#e5e7eb;}
        #plan-print-root .bara{position:sticky;top:0;z-index:5;display:flex;gap:8px;justify-content:flex-end;align-items:center;padding:10px 16px;background:#fff;border-bottom:1px solid #d1d5db;flex-wrap:wrap}
        #plan-print-root .bara span{margin-right:auto;font-size:13px;color:#4b5563;font-family:system-ui,sans-serif}
        #plan-print-root .bara button{min-height:44px;padding:0 18px;border-radius:10px;border:1px solid #d1d5db;background:#fff;cursor:pointer;font-weight:500}
        #plan-print-root .bara button.p{background:${ACCENT};color:#fff;border-color:${ACCENT};font-weight:600}
        #plan-print{max-width:820px;margin:16px auto;background:#fff;padding:56px 64px;color:#1f2937;font-family:Georgia,'Times New Roman',serif;line-height:1.55;font-size:11pt;box-sizing:border-box}
        #plan-print .sans{font-family:system-ui,-apple-system,'Segoe UI',sans-serif}
        #plan-print h1{font-size:30pt;line-height:1.15;margin:0 0 10px;color:#0f172a;font-family:system-ui,sans-serif;font-weight:700}
        #plan-print h2{font-size:16pt;margin:0 0 14px;padding-bottom:6px;border-bottom:2px solid ${ACCENT};color:${ACCENT};font-family:system-ui,sans-serif}
        #plan-print h3{font-size:12pt;margin:16px 0 6px;font-family:system-ui,sans-serif;color:#0f172a}
        #plan-print h4{font-size:11pt;margin:14px 0 6px;font-family:system-ui,sans-serif}
        #plan-print p{margin:0 0 8px;text-align:justify}
        #plan-print .gol{color:#9ca3af;font-style:italic}
        #plan-print .mic{font-size:9pt;color:#6b7280}
        #plan-print table{border-collapse:collapse;width:100%;margin:6px 0 16px;font-size:9.5pt;font-family:system-ui,sans-serif}
        #plan-print caption{text-align:left;font-weight:600;margin-bottom:4px;color:#0f172a}
        #plan-print th,#plan-print td{border-bottom:1px solid #e5e7eb;padding:5px 8px;text-align:left;vertical-align:top}
        #plan-print th{background:#f0fdfa;color:#134e4a;font-weight:600;border-bottom:1px solid #99f6e4}
        #plan-print tfoot td{border-top:1.5px solid #0f172a;border-bottom:0}
        #plan-print tr.tot td{font-weight:700;border-top:1px solid #94a3b8}
        #plan-print .r{text-align:right;white-space:nowrap}
        #plan-print .neg{color:#b91c1c}
        #plan-print ul{margin:4px 0 10px 18px;padding:0}
        #plan-print .coperta{min-height:960px;display:flex;flex-direction:column;justify-content:space-between;padding:20px 0}
        #plan-print .eyebrow{font-family:system-ui,sans-serif;letter-spacing:.18em;font-size:10pt;color:${ACCENT};font-weight:700}
        #plan-print .kpis{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:28px 0}
        #plan-print .kpi{border:1px solid #e5e7eb;border-left:4px solid ${ACCENT};padding:12px 14px;font-family:system-ui,sans-serif}
        #plan-print .kpi .l{font-size:9pt;color:#6b7280}
        #plan-print .kpi .v{font-size:15pt;font-weight:700;color:#0f172a}
        #plan-print .semn{display:grid;grid-template-columns:1fr 1fr;gap:24px;font-family:system-ui,sans-serif;font-size:10pt;margin-top:24px}
        #plan-print .semn div{border-top:1px solid #9ca3af;padding-top:6px;color:#4b5563}
        #plan-print .cuprins{list-style:none;margin:0;padding:0;font-family:system-ui,sans-serif}
        #plan-print .cuprins li{display:flex;justify-content:space-between;border-bottom:1px dotted #cbd5e1;padding:5px 0}
        #plan-print .verdict{border:1px solid #e5e7eb;border-left:5px solid ${ACCENT};padding:12px 16px;margin:8px 0 16px;background:#fafafa}
        #plan-print .verdict .t{font-family:system-ui,sans-serif;font-weight:700;color:${verdictCul};font-size:13pt}
        #plan-print .fisa td:first-child{color:#4b5563;width:45%}
        #plan-print table.swot td{width:50%;border:1px solid #e5e7eb;padding:8px 10px}
        #plan-print table.swot ul{margin:4px 0 0 16px;font-size:9.5pt}
        @media (max-width:700px){#plan-print{padding:24px 18px;margin:0}#plan-print h1{font-size:22pt}#plan-print table{display:block;overflow-x:auto}#plan-print .kpis{grid-template-columns:1fr}#plan-print .coperta{min-height:0}}
        @media print{
          html,body{height:auto !important;overflow:visible !important}
          body > *:not(#plan-print-root){display:none !important}
          #plan-print-root{position:static !important;overflow:visible !important;background:#fff !important}
          #plan-print-root .bara{display:none !important}
          #plan-print{margin:0;max-width:none;padding:0;box-shadow:none}
          #plan-print .coperta{min-height:250mm}
          #plan-print .pb{break-before:page}
          #plan-print tr,#plan-print .kpi,#plan-print .verdict{break-inside:avoid}
          #plan-print h2,#plan-print h3,#plan-print h4,#plan-print caption{break-after:avoid}
          #plan-print table{display:table;overflow:visible}
          @page{size:A4;margin:18mm 16mm 20mm;@bottom-center{content:counter(page);font-size:9pt;color:#6b7280}}
          @page:first{@bottom-center{content:none}}
        }
      `}</style>
      <div className="bara">
        {props.lipsa && props.lipsa.length > 0
          ? <span style={{ color: '#92400e' }}>Previzualizare: mai ai de completat {props.lipsa.map((n, i) => <React.Fragment key={n}>{i > 0 ? ', ' : ''}<a href="#" onClick={e => { e.preventDefault(); props.onMergiCapitol?.(n); }} style={{ color: '#92400e', fontWeight: 600 }}>{n}. {titlu(n)}</a></React.Fragment>)}. Le găsești marcate și în document.</span>
          : <span>În fereastra de tipărire alege „Salvează ca PDF”.</span>}
        <button onClick={props.onClose}>Închide</button>
        <button className="p" onClick={() => window.print()}>Salvează ca PDF</button>
      </div>
      <div id="plan-print">

        {/* ===== COPERTA ===== */}
        <div className="coperta">
          <div>
            <div className="eyebrow">PLAN DE AFACERI</div>
            <h1 style={{ marginTop: 18 }}>{nume || `${props.concept || 'Restaurant'}${props.localitate ? `, ${props.localitate}` : ''}`}</h1>
            <div className="sans" style={{ fontSize: '13pt', color: '#4b5563' }}>
              {[props.concept, props.localitate, props.tipZona, props.marime ?? (props.suprafata ? `${Math.round(props.suprafata)} mp` : '')].filter(Boolean).join(' · ')}
            </div>
            <div className="kpis">
              <div className="kpi"><div className="l">Investiție inițială</div><div className="v">{lei(totalInv)}</div></div>
              <div className="kpi"><div className="l">Total surse de finanțare</div><div className="v">{lei(surseTot)}</div></div>
              <div className="kpi"><div className="l">Cifră de afaceri estimată, anul 2</div><div className="v">{lei(pl[1].venit)}</div></div>
              <div className="kpi"><div className="l">Profit net estimat, anul 2</div><div className="v">{lei(pl[1].net)}</div></div>
              <div className="kpi"><div className="l">Recuperarea investiției</div><div className="v">{r.lunaRecuperare != null ? `${r.lunaRecuperare} luni` : oriz}</div></div>
              <div className="kpi"><div className="l">Prag de rentabilitate</div><div className="v">{prag != null ? unit(prag) : '–'}</div></div>
            </div>
          </div>
          <div>
            <div className="semn">
              <div>Întocmit de (nume, funcție)</div>
              <div>Data: {azi}</div>
            </div>
            <p className="mic" style={{ marginTop: 18 }}>Document întocmit cu ajutorul platformei planurideafaceri.ro. Cifrele sunt proiecții pe baza ipotezelor din capitolul 7, nu rezultate realizate și nici oferte ale furnizorilor.</p>
          </div>
        </div>

        {/* ===== CUPRINS + FISA ===== */}
        <h2 className="pb">Cuprins</h2>
        <ol className="cuprins">
          <li><span>Fișa proiectului</span></li>
          {props.chapterTitles.map(c => <li key={c.id}><span>{c.id}. {c.title}</span></li>)}
          <li><span>Anexa A. {rest ? 'Meniu și prețuri' : 'Produse, servicii și prețuri'}</span></li>
          <li><span>Anexa B. Proiecția lunară, anul 1</span></li>
          <li><span>Precizări metodologice</span></li>
        </ol>

        <h2 className="pb">Fișa proiectului</h2>
        <Table cls="fisa" align={['l', 'l']} rows={[['Element', 'Detalii'],
          ['Denumire', info?.firma.denumire || nume || '–'],
          ...(info?.firma.denumire && nume ? [[rest ? 'Numele localului' : 'Numele comercial', nume]] : []),
          ['Forma juridică', info?.firma.forma || '–'],
          ['Cod CAEN', info?.firma.caen || '–'],
          ...(info?.firma.sediu ? [['Sediul', info.firma.sediu]] : []),
          ...(info?.firma.asociati ? [['Asociați', info.firma.asociati]] : []),
          ...(info?.firma.capital ? [['Capital social', `${info.firma.capital} lei`]] : []),
          ...(info?.firma.dataInfiintare ? [['Data înființării', info.firma.dataInfiintare]] : []),
          ['Tipul afacerii', props.concept || 'Restaurant'],
          ['Localitate și zonă', [props.localitate, props.tipZona].filter(Boolean).join(', ') || '–'],
          ...(props.suprafata || rest ? [['Suprafață', props.suprafata ? `${Math.round(props.suprafata)} mp` : '–']] : props.marime ? [['Mărime', props.marime]] : []),
          ['Program', props.program ? `${props.program.zile} zile pe săptămână, ${props.program.ore} ore pe zi` : '–'],
          ['Număr de angajați', `${persNr}`],
          ['Investiție inițială', lei(totalInv)],
          ['Surse de finanțare', [`proprii ${lei(buget)}`, fin.credit > 0 ? `credit ${lei(fin.credit)}` : '', fin.alteSurse > 0 ? `${fin.numeAlteSurse.toLowerCase()} ${lei(fin.alteSurse)}` : ''].filter(Boolean).join('; ')],
          ['Cifră de afaceri (anul 1 / 2 / 3)', pl.slice(0, 3).map(a => lei(a.venit)).join(' / ')],
          ['Profit net (anul 1 / 2 / 3)', pl.slice(0, 3).map(a => lei(a.net)).join(' / ')],
          ['Recuperarea investiției', r.lunaRecuperare != null ? `în circa ${r.lunaRecuperare} luni de la deschidere` : oriz],
        ]} />

        {/* ===== 1 ===== */}
        <H n={1} />
        <Text n={1} />
        <Table cap="Indicatori principali (estimarea de bază, la capacitate)" align={['l', 'r']} rows={[['Indicator', 'Valoare'],
          ['Investiție inițială', lei(totalInv)],
          ['Venit lunar, fără TVA', lei(venit)],
          ['Profit net lunar', lei(r.profitNet)],
          ['Marjă netă', pctf(Number(r.marjaNetaPct))],
          ['Prag de rentabilitate', prag != null ? `${unit(prag)} (planificat: ${unit(czf)})` : '–'],
          ['Necesar de finanțare peste bugetul propriu', v && v.lipsaRealist > 0 ? `${lei(v.lipsaRealist)} (prudent: ${lei(v.lipsaPrudent)})` : v && v.lipsaPrudent > 0 ? `0 lei (prudent: ${lei(v.lipsaPrudent)})` : 'nu este necesar'],
        ]} />

        <H n={2} />
        <Para t="Fondatorii" x={info?.fondatori} />
        <Para t="Misiunea" x={info?.misiune} />
        <Para t="Obiective" x={info?.obiective} />
        <Text n={2} />
        <H n={3} /><Text n={3} />
        <Para t="Piața" x={info?.piata} />
        <Para t="Tendințe" x={info?.tendinte} />
        <H n={4} /><Text n={4} />
        {info && (info.swot.s + info.swot.w + info.swot.o + info.swot.t).trim() && <>
          <h3>Analiza SWOT</h3>
          <table className="swot"><tbody>
            <tr><td><strong>Puncte tari</strong><ul>{lista(info.swot.s).map(x => <li key={x}>{x}</li>)}</ul></td><td><strong>Puncte slabe</strong><ul>{lista(info.swot.w).map(x => <li key={x}>{x}</li>)}</ul></td></tr>
            <tr><td><strong>Oportunități</strong><ul>{lista(info.swot.o).map(x => <li key={x}>{x}</li>)}</ul></td><td><strong>Amenințări</strong><ul>{lista(info.swot.t).map(x => <li key={x}>{x}</li>)}</ul></td></tr>
          </tbody></table>
        </>}
        <H n={5} /><Text n={5} />
        {props.personal.some(p => p.nr > 0) && <>
          <h3>Organigrama</h3>
          <Table align={['l', 'l']} rows={[['Departament', 'Posturi'],
            ...[...Object.entries(ZONE_PERSONAL), ['altele', 'Alte posturi'] as [string, string]].map(([z, n]) => [n, props.personal.filter(p => p.nr > 0 && (z === 'altele' ? !p.zona || !ZONE_PERSONAL[p.zona] : p.zona === z)).map(p => `${p.nr} × ${p.nume}`).join(', ')]).filter(x => x[1])]} />
        </>}
        <Para t="Instruirea personalului" x={info?.instruire} />

        <H n={6} />
        <Text n={6} />
        {rAut.length > 0 && <>
          <Table cap="Autorizații, avize și documente" align={['l', 'l', 'l', 'r', 'r']}
            rows={[['Document', 'Instituție', <span key="s" style={{ whiteSpace: 'nowrap' }}>Stare</span>, 'Cost', 'Durată'],
              ...rAut.map(({ e, st, real, cost }) => [e.nume, e.emitent, <span key="st" style={{ whiteSpace: 'nowrap' }}>{STARI[st] || st}</span>,
                cost == null ? 'cere ofertă' : `${nr(cost)} lei${real != null ? ' (verificat)' : ' (estimat)'}`,
                e.durata_zile ? `${e.durata_zile} zile` : '-'])]} />
          <p className="mic">Lista actelor diferă de la o primărie și un județ la altul. Confirmă cerințele la instituțiile emitente.</p>
        </>}

        {/* ===== 7 FINANCIAR ===== */}
        <H n={7} />
        {propriu ? <p>Proiecțiile sunt calculate lună cu lună pe cinci ani: fiecare venit și fiecare cost apare în luna lui, iar banii intră și ies la datele de plată presupuse. Prețurile rămân la nivelul de azi.</p> : <p>Proiecțiile acoperă primii trei ani de funcționare. Anul 1 include perioada de creștere treptată a numărului de clienți și variația sezonieră; anii 2 și 3 sunt calculați la capacitatea estimată, fără creșteri de preț sau de volum (ipoteză prudentă).</p>}

        <h3>7.1 Ipoteze de calcul</h3>
        <Table align={['l', 'r']} rows={[['Ipoteză', 'Valoare'],
          [propriu ? (dom === 'agro' ? 'Randament' : `${ET.volum} (media anului 2)`) : `${ET.volum}, la capacitate`, propriu || !rest ? unit(czf) : `${Math.round(czf)}`],
          ['Zile lucrate pe lună', `${zileLuna}`],
          [propriu ? `${ET.pret}, fără TVA` : rest ? 'Valoarea medie a unei comenzi (cu TVA)' : `${ET.pret} (cu TVA)`, `${pretMediu.toLocaleString('ro-RO', { maximumFractionDigits: 2 })} lei`],
          [rest ? 'Costul mărfii, din prețul de vânzare' : `${ET.marfa}, din venit`, pctf(foodCost)],
          ...(propriu ? [] : [['Luni până la capacitate normală', `${props.rampaLuni ?? 3}`]]),
          ['Regim de impozitare', regim === 'micro' ? `microîntreprindere, ${cotaImp}% din venit` : `impozit pe profit, ${cotaImp}%`],
          ['TVA', props.taxe?.platitorTva ? `plătitor, cotă medie ${pctf(props.taxe.cotaTva)}` : 'neplătitor'],
          ['Contribuția angajatorului (CAM)', '2,25% din salariul brut'],
        ]} />
        {props.taxe && props.taxe.motive.length > 0 && <ul className="mic">{props.taxe.motive.map((m, i) => <li key={i}>{m}</li>)}</ul>}

        <h3>7.2 Investiția inițială</h3>
        <Table align={['l', 'r', 'r']} rows={[['Categorie', 'Valoare', 'Pondere'],
          ...grupuri.map(({ g, linii }) => { const t = linii.reduce((a, l) => a + l.valoare, 0); return [g.nume, lei(t), totalInv ? pctf((t / totalInv) * 100) : '']; }),
          ...(faraGrup.length ? [['Alte elemente', lei(faraGrup.reduce((a, l) => a + l.valoare, 0)), '']] : []),
        ]} foot={['Total investiție', lei(totalInv), '100%']} />

        <h3>7.3 Planul de finanțare</h3>
        <Table align={['l', 'r', 'r']} rows={[['Sursa', 'Suma', 'Pondere'],
          ['Aport propriu', lei(buget), surseTot ? pctf((buget / surseTot) * 100) : ''],
          ...(fin.credit > 0 ? [['Credit bancar', lei(fin.credit), pctf((fin.credit / surseTot) * 100)]] : []),
          ...(fin.alteSurse > 0 ? [[fin.numeAlteSurse, lei(fin.alteSurse), pctf((fin.alteSurse / surseTot) * 100)]] : []),
        ]} foot={['Total surse', lei(surseTot), '100%']} />
        <p>Sursele acoperă investiția de {lei(totalInv)} și capitalul de lucru pentru primele luni ({lei(Math.max(0, surseTot - totalInv))}).
          {v && (v.cashMinimFin >= 0
            ? ` Soldul minim de numerar din proiecție rămâne pozitiv (${lei(v.cashMinimFin)}).`
            : ` Atenție: soldul de numerar coboară la ${lei(v.cashMinimFin)}, deci finanțarea trebuie mărită sau investiția redusă.`)}</p>
        {fin.credit > 0 && <Table cap="Creditul" align={['l', 'r', 'r', 'r']} rows={[['', anLabel[0], anLabel[1], anLabel[2]],
          ['Dobândă plătită', ...credAn.slice(0, 3).map(c => lei(c.dob))],
          ['Principal rambursat', ...credAn.slice(0, 3).map(c => lei(c.princ))],
          ['Sold credit la final de an', ...credAn.slice(0, 3).map(c => lei(c.sold))],
        ]} />}
        {fin.credit > 0 && <p className="mic">Credit de {lei(fin.credit)} pe {fin.ani} ani, dobândă anuală {pctf(fin.dobanda)}, rate lunare egale de {lei(rata)}. Dobânda este o ipoteză de lucru, nu o ofertă bancară.</p>}

        <h3>7.4 Personal</h3>
        <Table align={['l', 'r', 'r', 'r']} rows={[['Post', 'Număr', 'Salariu brut', 'Cost lunar angajator'],
          ...props.personal.filter(p => p.nr > 0).map(p => [p.nume, p.nr, lei(p.brut), lei(p.nr * p.brut * CAM)])]}
          foot={['Total', persNr, '', lei(persCost)]} />

        <h3>7.5 Cheltuieli de funcționare</h3>
        <Table align={['l', 'l', 'r']} rows={[['Cheltuială', 'Categorie', 'Pe lună'],
          ...fixe.filter(c => c.valoare > 0).map(c => [c.nume, props.catLabels[c.categorie] || c.categorie, lei(c.valoare)]),
          ...pct.map(c => [c.nume, props.catLabels[c.categorie] || c.categorie, `${pctf(c.valoare)} din venit`])]} />

        <h3>7.6 Contul de profit și pierdere proiectat</h3>
        <Table align={['l', 'r', 'r', 'r', 'r', 'r']} rows={[['lei, fără TVA', ...anLabel5],
          ['Venituri', ...pl.map(a => lei(a.venit))],
          [rest ? 'Costul mărfii' : ET.marfa, ...pl.map(a => lei(a.marfa))],
          ['Cheltuieli cu personalul', ...pl.map(a => lei(a.personal))],
          [dom === 'agro' ? 'Arendă' : 'Chirie', ...pl.map(a => lei(a.chirie))],
          ['Alte cheltuieli de funcționare', ...pl.map(a => lei(a.alte))],
          [<strong key="e">Rezultat operațional (înainte de amortizare)</strong>, ...pl.map(a => <strong key={a.an} className={a.profitBrut < 0 ? 'neg' : ''}>{lei(a.profitBrut)}</strong>)],
          ['Amortizare (liniar, 5 ani)', ...pl.map(a => lei(a.amort))],
          ...(fin.credit > 0 ? [['Dobânzi', ...pl.map(a => lei(a.dob))]] : []),
          ['Rezultat înainte de impozit', ...pl.map(a => lei(a.pbDupaDob))],
          [regim === 'micro' ? `Impozit pe venit (${cotaImp}%)` : `Impozit pe profit (${cotaImp}%)`, ...pl.map(a => lei(a.imp))],
        ]} foot={['Profit net', ...pl.map(a => lei(a.net))]} />
        <p className="mic">{propriu ? '' : '* Anii 4 și 5 sunt schițați la nivelul anului 3, fără creșteri. '}Amortizarea este liniară pe 5 ani pentru investiția fără garanția de chirie; duratele reale de amortizare diferă pe categorii și se stabilesc cu un contabil. Impozitul este calculat simplificat pe an. În platformă, profitul lunar este afișat fără amortizare (banii rămași efectiv).</p>

        <h3>7.6.1 Bilanț simplificat previzionat</h3>
        <Table align={['l', 'r', 'r', 'r']} rows={[['lei, la final de an', ...anLabel],
          ['Imobilizări (investiția minus amortizarea)', ...[1, 2, 3].map(a => lei(Math.max(0, amortizabil - amortAn * a)))],
          ['Garanții (depozit chirie)', ...[1, 2, 3].map(() => lei(depozit))],
          ['Stocuri', ...[1, 2, 3].map(() => lei(Number(r.capitalBlocatStoc) || 0))],
          ['Numerar', ...[1, 2, 3].map(a => lei(soldLa(12 * a) ?? 0))],
          [<strong key="ta">Total active</strong>, ...[1, 2, 3].map(a => <strong key={a}>{lei(Math.max(0, amortizabil - amortAn * a) + depozit + (Number(r.capitalBlocatStoc) || 0) + (soldLa(12 * a) ?? 0))}</strong>)],
          ['Credit bancar de rambursat', ...[0, 1, 2].map(k => lei(credAn[k].sold))],
          ['Datorii către furnizori', ...[1, 2, 3].map(() => lei(Number(r.creditFurnizor) || 0))],
          [<strong key="cp">Capitaluri proprii</strong>, ...[1, 2, 3].map(a => { const act = Math.max(0, amortizabil - amortAn * a) + depozit + (Number(r.capitalBlocatStoc) || 0) + (soldLa(12 * a) ?? 0); return <strong key={a}>{lei(act - credAn[a - 1].sold - (Number(r.creditFurnizor) || 0))}</strong>; })],
        ]} />
        <p className="mic">Bilanț orientativ. Capitalurile proprii sunt calculate ca diferență între active și datorii; TVA-ul de plată și alte datorii curente nu sunt detaliate, iar cheltuielile dinainte de deschidere apar în numerar, nu în contul de profit.</p>

        <h3>7.7 Fluxul de numerar</h3>
        <Table align={['l', 'r', 'r', 'r', 'r']} rows={[['Sold numerar (lei)', 'La deschidere', 'Final an 1', 'Final an 2', 'Final an 3'],
          ['Cu finanțarea de mai sus', lei(soldLa(0) ?? 0), lei(soldLa(12) ?? 0), lei(soldLa(24) ?? 0), lei(soldLa(36) ?? 0)],
        ]} />
        <p>Cel mai mic sold din proiecție: <strong className={minF && minF.cash < 0 ? 'neg' : ''}>{lei(minF ? minF.cash : Number(r.cashMinim))}</strong>{minF ? (minF.luna < 0 ? `, înainte de deschidere` : `, în luna ${minF.luna}`) : ''}. Soldul include investiția, perioada de dinainte de deschidere, plata furnizorilor la termen, TVA și ratele creditului.</p>

        <h3>7.8 Indicatori de rentabilitate</h3>
        <Table align={['l', 'r', 'l']} rows={[['Indicator', 'Valoare', 'Ce înseamnă'],
          ['Marjă netă (anul 2)', pl[1].venit ? pctf((pl[1].net / pl[1].venit) * 100) : '–', 'Din 100 lei încasați, cât rămâne profit'],
          ['Rentabilitatea investiției (anul 2)', pctf(roi), 'Profitul net anual raportat la investiție'],
          ['Recuperarea investiției', r.lunaRecuperare != null ? `${r.lunaRecuperare} luni` : oriz, 'Când profitul cumulat acoperă investiția'],
          ['Prag de rentabilitate', prag != null ? unit(prag) : '–', 'Sub acest număr, afacerea pierde bani'],
          ['Marjă de siguranță', marjaSig != null ? pctf(marjaSig) : '–', `Cu cât pot scădea ${U.plural} până la prag`],
          ...(dscr != null ? [['Gradul de acoperire a ratelor (anul 2)', `${dscr.toLocaleString('ro-RO', { maximumFractionDigits: 2 })}`, 'Peste 1 înseamnă că profitul acoperă ratele']] : []),
        ]} />

        {props.scenarii && props.scenarii.length > 0 && <>
          <h3>7.9 Analiza pe scenarii</h3>
          <Table align={['l', 'r', 'r', 'r', 'r']} rows={[['Scenariu', 'Venit lunar', 'Profit net lunar', 'Recuperare', 'Finanțare suplimentară'],
            ...props.scenarii.map(s => [`${s.eticheta} (${s.nota})`, lei(s.venit), <span key="p" className={s.profit < 0 ? 'neg' : ''}>{lei(s.profit)}</span>, s.rec != null ? `${s.rec} luni` : oriz, s.profit <= 0 ? 'pierde lunar' : s.lipsa > 0 ? lei(s.lipsa) : '–'])]} />
        </>}

        {v && <>
          <h3>7.10 Concluzii financiare</h3>
          <div className="verdict">
            <ul>{v.motive.map(m => <li key={m}>{m}</li>)}</ul>
            {v.conditii.length > 0 && <><strong className="sans" style={{ fontSize: '10pt' }}>Condiții și puncte de atenție</strong><ul>{v.conditii.map(m => <li key={m}>{m}</li>)}</ul></>}
          </div>
        </>}

        <H n={8} />
        <Text n={8} />
        {rCanale.length > 0 && <Table cap="Buget de marketing pe canale" align={['l', 'r', 'l']} rows={[['Canal', 'Sumă lunară', 'Origine'],
          ...rCanale.map(({ c, suma, verificat }) => [c.nume, lei(suma), verificat ? 'introdus de utilizator' : 'estimat'])]}
          foot={['Total lunar', lei(rCanale.reduce((a, x) => a + x.suma, 0)), '']} />}

        <H n={9} />
        {par(5).find(p => p.titlu.startsWith('Riscuri')) && <><h3>Riscuri operaționale</h3><p>{par(5).find(p => p.titlu.startsWith('Riscuri'))!.text}</p></>}
        {par(9).length > 0 && <Text n={9} />}
        {sens.length > 0 && <>
          <h3>Sensibilitatea profitului</h3>
          <p>Cât se modifică profitul net dacă o variabilă crește sau scade cu 10%. Cu cât procentul e mai mare, cu atât planul depinde mai mult de acea variabilă.</p>
          <Table align={['l', 'r', 'r', 'l']} rows={[['Variabilă', 'Crește cu 10%', 'Scade cu 10%', 'Importanță'],
            ...sens.map(s => [ETICHETE_VAR[s.variabila] || s.variabila, pctf(s.impactPlus), pctf(s.impactMinus), s.eticheta])]} />
        </>}

        <H n={10} />
        <Text n={10} />

        {/* ===== ANEXE ===== */}
        <h2 className="pb">Anexa A. {rest ? 'Meniu și prețuri' : 'Produse, servicii și prețuri'}</h2>
        {anexa ? <Table align={['l', 'r', 'r', 'r']} rows={anexa} /> : props.produse && props.produse.length > 0
          ? <Table align={['l', 'r', 'r', 'r']} rows={[['Produs', 'Preț de vânzare', 'Cost marfă', 'Cost din preț'],
              ...props.produse.map(p => [p.nume, lei(p.pret), lei(p.cost), p.pret > 0 ? pctf((p.cost / p.pret) * 100) : '–'])]} />
          : <Table align={['l', 'r', 'r', 'r']} rows={[['Produs', 'Preț', 'Cost', 'Pondere'],
              ...props.meniu.map(m => [m.nume, lei(m.pret), lei(m.cost), `${m.mix_pct}%`])]} />}

        <h2 className="pb">Anexa B. Proiecția lunară, anul 1</h2>
        <Table align={['l', 'r', 'r', 'r', 'r', 'r', 'r']} rows={[['Luna', 'Venituri', rest || dom === 'retail' ? 'Marfă' : 'Costuri directe', 'Personal', dom === 'agro' ? 'Arendă' : 'Chirie', 'Alte', 'Rezultat'],
          ...luni.slice(0, 12).map(l => [`${l.idx}. ${l.eticheta}`, nr(l.venit), nr(l.marfa), nr(l.personal), nr(l.chirie), nr(l.alte), <span key="x" className={l.profitBrut < 0 ? 'neg' : ''}>{nr(l.profitBrut)}</span>])]}
          foot={['Total an 1', nr(ani[0].venit), nr(ani[0].marfa), nr(ani[0].personal), nr(ani[0].chirie), nr(ani[0].alte), nr(ani[0].profitBrut)]} />
        <p className="mic">Valori în lei, fără TVA, înainte de dobânzi și impozit.</p>

        <h2 className="pb">Precizări metodologice</h2>
        <p>Proiecțiile pornesc de la datele introduse de antreprenor și de la valori de referință ale platformei, marcate „estimat” în platformă. Ele nu sunt oferte ale furnizorilor și nici rezultate realizate.</p>
        <p>{scenariiDom(dom).metoda}</p>
        <p>Regulile fiscale (cote de TVA, impozite, contribuții) se modifică frecvent. Cifrele trebuie verificate cu oferte reale, cu instituțiile emitente și cu un contabil autorizat înainte de a lua decizii financiare.</p>
        <div className="semn" style={{ marginTop: 40 }}>
          <div>Semnătura antreprenorului</div>
          <div>Data</div>
        </div>
      </div>
    </div>
  );
  return typeof document === 'undefined' ? null : createPortal(Doc, document.body);
}
export type { Bloc };
