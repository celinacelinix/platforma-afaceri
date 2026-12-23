'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { norm } from '@/lib/financiar';

// Capitol generic, construit din JSON: utilizatorul alege din butoane, nu scrie.
// Tipuri de blocuri: alege_una, alege_multi, misiune (bifa / numar), tabel.

const ACCENT = '#0f766e';

type Optiune = { id: string; eticheta: string; text: string; icon?: string; zone?: string[]; masura?: string; pct?: number; sfat?: string };
type Canal = { id: string; nume: string; text_plan?: string; descriere?: string; cost_min?: number; cost_max?: number; cost_tipic?: number; nota?: string; surse?: string[] };
export type LinieCheltuiala = { nume: string; categorie: string; valoare: number; tip: 'fix' | 'pct_venit'; inlocuieste: { categorie?: string; nume?: string } };
export type Element = {
  id: string; nume: string; emitent: string; obligatoriu: 'da' | 'depinde'; conditie?: string;
  cost_min?: number; cost_max?: number; cost_tipic?: number; durata_zile?: number; nota?: string; sursa?: string;
  acte?: string[]; acte_nota?: string;
};
type StareAut = 'nu_am' | 'in_lucru' | 'obtinut' | 'nu_se_aplica';
type Coloana = { id: string; eticheta: string; tip: 'text' | 'numar'; scurt?: boolean };
export type Bloc = {
  id: string; tip: 'alege_una' | 'alege_multi' | 'misiune' | 'tabel' | 'autorizatii' | 'canale' | 'comision';
  canale?: Canal[]; surse_map?: SurseMap; pondere_bloc?: string; comision_bloc?: string; misiune_bloc?: string; nume_linie?: string; categorie?: string;
  elemente?: Element[]; surse?: string[]; acte_generale?: string[];
  label?: string; ajutor?: string; nu_stiu?: boolean; custom?: boolean; obligatoriu?: boolean; optiuni?: Optiune[];
  icon?: string; titlu?: string; instructiune?: string; input?: 'bifa' | 'numar';
  eticheta?: string; unitate?: string; compara_pret?: boolean;
  coloane?: Coloana[]; max?: number; max_label?: string; randuri_initiale?: number;
};
type Propozitie = { necesita: string[]; text: string };
type Sablon = { titlu: string; propozitii: Propozitie[] };
type Conditie = { var: string; op: '>' | '<' | '='; val?: number | string; val_var?: string };
type Check = { id: string; tip: 'atentie' | 'blocant'; mesaj: string; conditii: Conditie[] };
export type CapitolCfg = { blocuri?: Bloc[]; sabloane?: Sablon[]; checkuri_v2?: Check[] };
export type SurseMap = Record<string, { titlu: string; url: string }>;

type Paragraf = { titlu: string; text: string };
type Row = Record<string, string>;
type FormData = Record<string, unknown>;
type ChapterData = { formData: FormData; assembledData: Paragraf[] | null; isSaved: boolean };

function listaRo(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + ' și ' + items[items.length - 1];
}
const nrOk = (v: unknown) => v !== '' && v != null && !isNaN(Number(v)) && Number(v) > 0;

export default function CapitolBlocuri({
  nr, title, cfg, state, rez, zonaForm, chapterData, onChangeChapterData, onComplete, surseMap, onAplicaInvestitie, onAplicaCheltuieli,
}: {
  nr: number; title: string; cfg: CapitolCfg;
  state: { clienti_zi?: number; suprafata_mp?: number; localitate?: string; locuri?: number };
  rez: { meniu?: { pretMediu?: number } };
  zonaForm?: string;
  chapterData?: ChapterData;
  onChangeChapterData: (d: ChapterData) => void;
  onComplete?: (v: boolean) => void;
  surseMap?: SurseMap;
  onAplicaInvestitie?: (valoare: number, nota: string) => void;
  onAplicaCheltuieli?: (linie: LinieCheltuiala) => void;
}) {
  const blocuri = cfg.blocuri || [];
  const formData: FormData = chapterData?.formData || {};
  const isSaved = !!chapterData?.isSaved;
  const [deschis, setDeschis] = useState(!isSaved);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [altTxt, setAltTxt] = useState<Record<string, string>>({});

  useEffect(() => { onComplete?.(isSaved); if (isSaved) setDeschis(false); }, [isSaved]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (id: string, val: unknown, saved = false) =>
    onChangeChapterData({ formData: { ...formData, [id]: val }, assembledData: chapterData?.assembledData ?? null, isSaved: saved });

  // valoare efectiva: raspunsul utilizatorului sau varianta implicita (din zona aleasa in formular)
  function implicit(b: Bloc): string | undefined {
    if (b.tip !== 'alege_una' || !zonaForm) return undefined;
    const z = norm(zonaForm);
    return b.optiuni?.find(o => o.zone?.some(x => norm(x) === z))?.id;
  }
  const altMulti = (b: Bloc): string[] => {
    const a = formData[b.id + '_alt'];
    return Array.isArray(a) ? (a as string[]) : [];
  };
  const adaugaAlt = (b: Bloc) => {
    const t = (altTxt[b.id] || '').trim();
    if (!t) return;
    const cur = altMulti(b);
    if (!cur.includes(t)) set(b.id + '_alt', [...cur, t]);
    setAltTxt(p => ({ ...p, [b.id]: '' }));
  };
  const stareAut = (b: Bloc, e: Element): StareAut => {
    const st = (formData[b.id] as Record<string, StareAut> | undefined) || {};
    return st[e.id] ?? (e.obligatoriu === 'da' ? 'nu_am' : 'nu_se_aplica');
  };
  const pretReal = (b: Bloc, e: Element): number | null => {
    const m = (formData[b.id + '_pret'] as Record<string, number | string> | undefined) || {};
    return nrOk(m[e.id]) || m[e.id] === 0 ? Number(m[e.id]) : null;
  };
  const costEfectiv = (b: Bloc, e: Element) => pretReal(b, e) ?? e.cost_tipic ?? 0;
  const canalActiv = (b: Bloc, c: Canal) => !!((formData[b.id] as Record<string, boolean> | undefined) || {})[c.id];
  const canalSuma = (b: Bloc, c: Canal): number | null => {
    const m = (formData[b.id + '_suma'] as Record<string, number | string> | undefined) || {};
    return m[c.id] !== undefined && m[c.id] !== '' ? Number(m[c.id]) : null;
  };
  const canalCost = (b: Bloc, c: Canal) => canalSuma(b, c) ?? c.cost_tipic ?? 0;
  const totalCanale = (b: Bloc) => (b.canale || []).filter(c => canalActiv(b, c)).reduce((a, c) => a + canalCost(b, c), 0);
  // procentul de comision si ponderea, din alegerile utilizatorului
  const comisionCalc = (b: Bloc): { pondere: number; comision: number; pct: number; real: boolean } | null => {
    const pb = blocuri.find(x => x.id === b.pondere_bloc);
    const cb = blocuri.find(x => x.id === b.comision_bloc);
    const pv = pb ? formData[pb.id] : undefined;
    const pOpt = pb?.optiuni?.find(o => o.id === pv);
    if (!pOpt || pOpt.pct == null || pOpt.pct <= 0) return null;
    const cOpt = cb?.optiuni?.find(o => o.id === (cb ? formData[cb.id] : undefined));
    const realV = b.misiune_bloc ? formData[b.misiune_bloc] : undefined;
    const real = nrOk(realV);
    const comision = real ? Number(realV) : (cOpt?.pct ?? 30);
    return { pondere: pOpt.pct, comision, pct: Math.round(pOpt.pct * comision) / 100, real };
  };
  const luniDesch = nrOk(formData['luni_deschidere']) ? Number(formData['luni_deschidere']) : null;
  const termenLimita = (e: Element): Date | null => {
    if (luniDesch == null || !e.durata_zile) return null;
    const d = new Date(); d.setDate(d.getDate() + luniDesch * 30 - e.durata_zile);
    return d;
  };
  const valoare = (b: Bloc): unknown => formData[b.id] ?? (b.tip === 'alege_una' ? implicit(b) : undefined);

  // ---- variabile pentru sabloane si verificari ----
  const vars = useMemo(() => {
    const v: Record<string, string> = {};
    const raw: Record<string, string | number> = {};
    for (const b of blocuri) {
      const val = formData[b.id] ?? (b.tip === 'alege_una' ? implicit(b) : undefined);
      if (b.tip === 'alege_una' && typeof val === 'string') {
        const o = b.optiuni?.find(x => x.id === val);
        if (o) { v[b.id] = o.text; raw[b.id] = o.id; if (o.sfat) v[b.id + '_sfaturi'] = o.sfat; }
        else if (val === '_custom') {
          const t = String(formData[b.id + '_alt'] ?? '').trim();
          if (t) { v[b.id] = t; raw[b.id] = '_custom'; }
        }
      } else if (b.tip === 'alege_multi' && ((Array.isArray(val) && val.length) || altMulti(b).length)) {
        const txt = [...((val as string[]) || []).map(id => b.optiuni?.find(x => x.id === id)?.text).filter(Boolean) as string[], ...altMulti(b)];
        if (txt.length) v[b.id] = listaRo(txt);
        const sf = ((val as string[]) || []).map(id => b.optiuni?.find(x => x.id === id)?.sfat).filter(Boolean) as string[];
        if (sf.length) v[b.id + '_sfaturi'] = sf.join(' ');
        if (b.optiuni?.some(o => o.masura)) {
          const m = ((val as string[]) || []).map(id => b.optiuni?.find(x => x.id === id)).filter((o): o is Optiune => !!o && !!o.masura)
            .map(o => `${o.text} (măsură: ${o.masura})`);
          const toate = [...m, ...altMulti(b)];
          if (toate.length) v[b.id + '_masuri'] = toate.join('; ');
        }
      } else if (b.tip === 'misiune' && b.input === 'bifa' && val) {
        v[b.id + '_bifat'] = 'da';
      } else if (b.tip === 'misiune' && b.input === 'numar' && nrOk(val)) {
        v[b.id] = String(Number(val)); raw[b.id] = Number(val);
      } else if (b.tip === 'canale') {
        const act = (b.canale || []).filter(c => canalActiv(b, c));
        if (act.length) {
          v[b.id + '_nume'] = listaRo(act.map(c => c.text_plan || c.nume));
          const t = totalCanale(b);
          if (t > 0) v[b.id + '_total'] = Math.round(t).toLocaleString('ro-RO');
        }
      } else if (b.tip === 'comision') {
        const c = comisionCalc(b);
        if (c) v['comision_pct'] = String(c.comision);
      } else if (b.tip === 'autorizatii') {
        const els = b.elemente || [];
        const ap = els.filter(e => stareAut(b, e) !== 'nu_se_aplica');
        if (ap.length) {
          v['aut_total'] = String(ap.length);
          v['aut_obtinut'] = String(ap.filter(e => stareAut(b, e) === 'obtinut').length);
          v['aut_lucru'] = String(ap.filter(e => stareAut(b, e) === 'in_lucru').length);
          v['aut_neinceput'] = String(ap.filter(e => stareAut(b, e) === 'nu_am').length);
          const cost = ap.filter(e => stareAut(b, e) !== 'obtinut').reduce((a, e) => a + costEfectiv(b, e), 0);
          if (cost > 0) v['aut_cost_ramas'] = Math.round(cost).toLocaleString('ro-RO');
        }
      } else if (b.tip === 'tabel' && Array.isArray(val)) {
        const rows = val as Row[];
        const nume = rows.map(r => (r.nume || '').trim()).filter(Boolean);
        if (nume.length) v[b.id + '_nume'] = listaRo(nume);
        const preturi = rows.map(r => Number(r.pret)).filter(p => p > 0);
        if (preturi.length) { v[b.id + '_pret_mediu'] = String(Math.round(preturi.reduce((a, c) => a + c, 0) / preturi.length)); }
      }
    }
    // preturi: misiunea are prioritate fata de media din tabel
    const pretConc = v['misiune_preturi'] || v['concurenti_pret_mediu'];
    const pretTau = rez.meniu?.pretMediu ? Math.round(rez.meniu.pretMediu) : 0;
    if (pretConc) {
      v['pret_concurenta'] = pretConc; raw['pret_concurenta'] = Number(pretConc);
      if (pretTau > 0) {
        v['pret_tau'] = String(pretTau);
        const dif = Math.round(((pretTau - Number(pretConc)) / Number(pretConc)) * 100);
        v['diferenta_pret'] = dif === 0 ? 'la același nivel' : dif > 0 ? `cu ${dif}% mai mare` : `cu ${-dif}% mai mic`;
        raw['pret_concurenta_x13'] = Number(pretConc) * 1.3;
      }
    }
    if (typeof formData['trafic_nivel'] === 'string' || v['trafic_nivel']) {
      v['trafic_nivel_prefix'] = v['trafic_nivel'] ? ', ' + v['trafic_nivel'] : '';
    }
    if (pretTau > 0) raw['pret_mediu'] = pretTau;
    if (state.localitate) v['localitate'] = state.localitate;
    if (Number(state.suprafata_mp) > 0) v['suprafata'] = String(Math.round(Number(state.suprafata_mp)));
    if (Number(state.locuri) > 0) v['locuri'] = String(Math.round(Number(state.locuri)));
    raw['clienti_zi'] = Number(state.clienti_zi) || 0;
    raw['clienti_max'] = Math.round(((Number(state.suprafata_mp) || 0) / 1.6) * 3);
    return { v, raw };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, rez.meniu?.pretMediu, state.clienti_zi, state.suprafata_mp, zonaForm]);

  const paragrafe: Paragraf[] = useMemo(() => {
    const out: Paragraf[] = [];
    for (const s of cfg.sabloane || []) {
      const fraze: string[] = [];
      for (const p of s.propozitii) {
        if (!p.necesita.every(k => vars.v[k])) continue;
        let t = p.text.replace(/\{(\w+)\}/g, (_, k) => vars.v[k] ?? '');
        t = t.replace(/\s+([.,])/g, '$1');
        fraze.push(t);
      }
      if (fraze.length) out.push({ titlu: s.titlu, text: fraze.join(' ') });
    }
    return out;
  }, [cfg.sabloane, vars]);

  const editate = (formData['_edit'] as Record<string, string> | undefined) || {};
  const paragrafeFinale = paragrafe.map(p => ({ ...p, text: editate[p.titlu] ?? p.text }));

  // ---- verificari (conditii structurate, fara eval) ----
  const alerte = useMemo(() => (cfg.checkuri_v2 || []).filter(c => c.conditii.every(cd => {
    const a = vars.raw[cd.var];
    if (a === undefined) return false;
    const b = cd.val_var ? vars.raw[cd.val_var] : cd.val;
    if (b === undefined) return false;
    if (cd.op === '=') return a === b;
    if (cd.op === '>') return Number(a) > Number(b);
    return Number(a) < Number(b);
  })), [cfg.checkuri_v2, vars]);

  const alerteTermen = useMemo(() => {
    const out: { id: string; tip: 'atentie'; mesaj: string }[] = [];
    const azi = new Date();
    for (const b of blocuri) {
      if (b.tip !== 'autorizatii') continue;
      for (const e of b.elemente || []) {
        const st = stareAut(b, e);
        const lim = termenLimita(e);
        if (e.obligatoriu === 'da' && st === 'nu_am' && lim && lim < azi) {
          out.push({ id: 'termen_' + e.id, tip: 'atentie', mesaj: `${e.nume}: ar fi trebuit început deja ca să deschizi ${luniDesch === 1 ? 'într-o lună' : `în ${luniDesch} luni`}. Începe acum sau mută data deschiderii.` });
        }
      }
    }
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData]);

  const lipsa = blocuri.filter(b => b.obligatoriu).filter(b => {
    const v = valoare(b);
    if (v === '_custom') return !String(formData[b.id + '_alt'] ?? '').trim();
    if (b.tip === 'alege_multi' && altMulti(b).length > 0) return false;
    return Array.isArray(v) ? v.length === 0 : !v;
  });
  const blocanta = alerte.some(a => a.tip === 'blocant');
  const intrebari = blocuri.filter(b => b.tip !== 'misiune' && b.tip !== 'comision');
  const raspunse = intrebari.filter(b => {
    const v = valoare(b);
    if (b.tip === 'tabel') return Array.isArray(v) && (v as Row[]).some(r => (r.nume || '').trim());
    if (b.tip === 'canale') return (b.canale || []).some(c => canalActiv(b, c));
    if (v === '_custom') return !!String(formData[b.id + '_alt'] ?? '').trim();
    if (b.tip === 'alege_multi' && altMulti(b).length > 0) return true;
    return Array.isArray(v) ? v.length > 0 : !!v;
  }).length;
  const misiuni = blocuri.filter(b => b.tip === 'misiune');
  const verificate = misiuni.filter(b => (b.input === 'bifa' ? !!formData[b.id] : nrOk(formData[b.id]))).length;

  function confirma() {
    try { localStorage.setItem(`plan_cap_${nr}_text`, paragrafeFinale.map(p => `${p.titlu}\n${p.text}`).join('\n\n')); } catch { /* ignorat */ }
    onChangeChapterData({ formData, assembledData: paragrafeFinale, isSaved: true });
    setDeschis(false);
  }
  function reia() {
    onChangeChapterData({ formData, assembledData: null, isSaved: false });
    setDeschis(true);
  }

  // ---- stiluri ----
  const chip = (activ: boolean, implicitActiv = false): React.CSSProperties => ({
    minHeight: 44, padding: '8px 14px', borderRadius: 10, cursor: 'pointer', fontSize: '0.875rem',
    border: `1px solid ${activ || implicitActiv ? ACCENT : '#e5e7eb'}`,
    backgroundColor: activ ? ACCENT : implicitActiv ? '#f0fdfa' : '#fff',
    color: activ ? '#fff' : '#111827', textAlign: 'left',
  });
  const card: React.CSSProperties = { border: '1px solid #e5e7eb', borderRadius: 10, padding: 16, backgroundColor: '#fff' };

  function renderBloc(b: Bloc) {
    const val = valoare(b);
    if (b.tip === 'alege_una') {
      const imp = implicit(b);
      return (
        <div key={b.id}>
          <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: b.ajutor ? 2 : 8 }}>{b.label}</div>
          {b.ajutor && <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: 8 }}>{b.ajutor}</div>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {b.optiuni?.map(o => {
              const ales = formData[b.id] === o.id;
              const impl = !formData[b.id] && imp === o.id;
              return (
                <button key={o.id} type="button" style={chip(ales, impl)} onClick={() => set(b.id, o.id)}>
                  {o.icon ? o.icon + ' ' : ''}{o.eticheta}{impl ? ' (sugerat)' : ''}
                </button>
              );
            })}
            {b.custom !== false && (
              <button type="button" style={chip(formData[b.id] === '_custom')} onClick={() => set(b.id, '_custom')}>
                ➕ Adaugă
              </button>
            )}
            {b.nu_stiu && (
              <button type="button" style={chip(formData[b.id] === 'nu_stiu')} onClick={() => set(b.id, 'nu_stiu')}>
                🤷 Nu știu încă
              </button>
            )}
          </div>
          {(() => {
            const sel = (b as Bloc).tip === 'alege_una' ? [formData[b.id] as string] : ((formData[b.id] as string[]) || []);
            const sf = sel.map(id => b.optiuni?.find(x => x.id === id)).filter((o): o is Optiune => !!o && !!o.sfat);
            return sf.length > 0 ? (
              <div style={{ marginTop: 8, padding: '8px 12px', borderRadius: 8, backgroundColor: '#f0fdfa', fontSize: '0.8125rem', color: '#115e59' }}>
                {sf.map(o => <div key={o.id}>💡 <strong>{o.eticheta}:</strong> {o.sfat}</div>)}
              </div>
            ) : null;
          })()}
          {formData[b.id] === '_custom' && (
            <input value={String(formData[b.id + '_alt'] ?? '')} placeholder="Scrie varianta ta" maxLength={80}
              onChange={e => set(b.id + '_alt', e.target.value)}
              style={{ marginTop: 8, width: '100%', minHeight: 44, padding: '0 10px', border: '1px solid #e5e7eb', borderRadius: 8 }} />
          )}
          {formData[b.id] === 'nu_stiu' && (
            <div style={{ fontSize: '0.8125rem', color: '#92400e', marginTop: 8 }}>
              Nicio problemă. Rămâne estimat și îl poți verifica mai târziu, cu misiunile de pe teren.
            </div>
          )}
        </div>
      );
    }
    if (b.tip === 'alege_multi') {
      const sel = (Array.isArray(val) ? val : []) as string[];
      const alt = altMulti(b);
      return (
        <div key={b.id}>
          <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: b.ajutor ? 2 : 8 }}>
            {b.label} <span style={{ fontWeight: 400, color: '#6b7280', fontSize: '0.8125rem' }}>(poți alege mai multe)</span>
          </div>
          {b.ajutor && <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: 8 }}>{b.ajutor}</div>}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {b.optiuni?.map(o => {
              const ales = sel.includes(o.id);
              return (
                <button key={o.id} type="button" style={chip(ales)}
                  onClick={() => set(b.id, ales ? sel.filter(x => x !== o.id) : [...sel, o.id])}>
                  {o.eticheta}
                </button>
              );
            })}
            {alt.map(a => (
              <button key={a} type="button" style={chip(true)} title="Apasă ca să ștergi"
                onClick={() => set(b.id + '_alt', alt.filter(x => x !== a))}>
                {a} ×
              </button>
            ))}
            {b.custom !== false && (
              <button type="button" style={chip(false)} onClick={() => setAltTxt(p => ({ ...p, [b.id]: p[b.id] ?? '' }))}>
                ➕ Adaugă
              </button>
            )}
          </div>
          {(() => {
            const sel = (b as Bloc).tip === 'alege_una' ? [formData[b.id] as string] : ((formData[b.id] as string[]) || []);
            const sf = sel.map(id => b.optiuni?.find(x => x.id === id)).filter((o): o is Optiune => !!o && !!o.sfat);
            return sf.length > 0 ? (
              <div style={{ marginTop: 8, padding: '8px 12px', borderRadius: 8, backgroundColor: '#f0fdfa', fontSize: '0.8125rem', color: '#115e59' }}>
                {sf.map(o => <div key={o.id}>💡 <strong>{o.eticheta}:</strong> {o.sfat}</div>)}
              </div>
            ) : null;
          })()}
          {b.custom !== false && altTxt[b.id] !== undefined && (
            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
              <input value={altTxt[b.id]} placeholder="Scrie varianta ta" maxLength={80}
                onChange={e => setAltTxt(p => ({ ...p, [b.id]: e.target.value }))}
                onKeyDown={e => { if (e.key === 'Enter') adaugaAlt(b); }}
                style={{ flex: '1 1 200px', minHeight: 44, padding: '0 10px', border: '1px solid #e5e7eb', borderRadius: 8 }} />
              <button type="button" onClick={() => adaugaAlt(b)}
                style={{ minHeight: 44, padding: '0 14px', borderRadius: 8, border: 'none', backgroundColor: ACCENT, color: '#fff', cursor: 'pointer' }}>Adaugă</button>
            </div>
          )}
        </div>
      );
    }
    if (b.tip === 'misiune') {
      const gata = b.input === 'bifa' ? !!formData[b.id] : nrOk(formData[b.id]);
      const pretTau = rez.meniu?.pretMediu ? Math.round(rez.meniu.pretMediu) : 0;
      return (
        <div key={b.id} style={{ ...card, backgroundColor: gata ? '#f0fdf4' : '#fff' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start' }}>
            <div style={{ fontWeight: 600 }}>{b.icon} {b.titlu}</div>
            <span style={{ fontSize: '0.6875rem', padding: '2px 6px', borderRadius: 4, whiteSpace: 'nowrap',
              backgroundColor: gata ? '#dcfce7' : '#fffbeb', color: gata ? '#166534' : '#92400e' }}>
              {gata ? 'verificat de tine' : 'opțional'}
            </span>
          </div>
          <p style={{ fontSize: '0.8125rem', color: '#6b7280', margin: '6px 0 10px' }}>{b.instructiune}</p>
          {b.input === 'bifa' ? (
            <button type="button" style={chip(!!formData[b.id])} onClick={() => set(b.id, !formData[b.id])}>
              {formData[b.id] ? '✓ ' : ''}{b.eticheta}
            </button>
          ) : (
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.875rem' }}>
              {b.eticheta}:
              <input type="number" min={0} value={(formData[b.id] as number | string | undefined) ?? ''}
                onChange={e => set(b.id, e.target.value === '' ? '' : Number(e.target.value))}
                style={{ width: 110, minHeight: 40, padding: '0 10px', border: '1px solid #e5e7eb', borderRadius: 8 }} />
              <span style={{ color: '#6b7280' }}>{b.unitate}</span>
            </label>
          )}
          {b.compara_pret && gata && pretTau > 0 && (
            <p style={{ fontSize: '0.8125rem', marginTop: 10 }}>
              Prețul tău mediu din simulare: <strong>{pretTau} lei</strong> · concurența: <strong>{Number(formData[b.id])} lei</strong>
              {' '}({vars.v['diferenta_pret']}).
            </p>
          )}
        </div>
      );
    }
    if (b.tip === 'canale') {
      const total = totalCanale(b);
      const setActiv = (id: string) => set(b.id, { ...((formData[b.id] as Record<string, boolean>) || {}), [id]: !((formData[b.id] as Record<string, boolean> | undefined) || {})[id] });
      const setSuma = (id: string, raw: string) =>
        set(b.id + '_suma', { ...((formData[b.id + '_suma'] as Record<string, number | string>) || {}), [id]: raw === '' ? '' : Number(raw) });
      return (
        <div key={b.id}>
          <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: 2 }}>{b.label}</div>
          {b.ajutor && <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: 10 }}>{b.ajutor}</div>}
          <div style={{ display: 'grid', gap: 10 }}>
            {(b.canale || []).map(c => {
              const act = canalActiv(b, c);
              const suma = canalSuma(b, c);
              const interval = c.cost_min != null && c.cost_max != null ? `${c.cost_min.toLocaleString('ro-RO')}–${c.cost_max.toLocaleString('ro-RO')} lei/lună` : null;
              return (
                <div key={c.id} style={{ ...card, backgroundColor: act ? '#f0fdf4' : '#fff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{c.nume}</div>
                      {c.descriere && <div style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{c.descriere}</div>}
                    </div>
                    <button type="button" style={chip(act)} onClick={() => setActiv(c.id)}>{act ? '✓ Folosesc' : 'Folosesc'}</button>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: 6 }}>
                    {interval ? `Interval din surse: ${interval}` : c.cost_tipic === 0 ? 'Fără cost fix cunoscut' : ''}
                    {(c.surse || []).map(sid => b.surse_map?.[sid]).filter(Boolean).map((sr, i) => (
                      <span key={i}> · <a href={sr!.url} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT }}>sursă</a></span>
                    ))}
                  </div>
                  {c.nota && <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 4 }}>{c.nota}</div>}
                  {act && (
                    <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.875rem', marginTop: 10, flexWrap: 'wrap' }}>
                      📞 Suma ta pe lună:
                      <input type="number" min={0} value={suma ?? ''} placeholder={String(c.cost_tipic ?? 0)}
                        onChange={e => setSuma(c.id, e.target.value)}
                        style={{ width: 120, minHeight: 40, padding: '0 10px', border: '1px solid #e5e7eb', borderRadius: 8 }} />
                      <span style={{ color: '#6b7280' }}>lei</span>
                      <span style={{ fontSize: '0.6875rem', padding: '2px 6px', borderRadius: 4, backgroundColor: suma != null ? '#dcfce7' : '#fffbeb', color: suma != null ? '#166534' : '#92400e' }}>
                        {suma != null ? 'verificat de tine' : 'estimat'}
                      </span>
                    </label>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{ ...card, marginTop: 10, backgroundColor: '#f9fafb' }}>
            <div style={{ fontWeight: 600 }}>Total marketing pe lună: {Math.round(total).toLocaleString('ro-RO')} lei</div>
            <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: 4 }}>Sumele estimate sunt mijlocul intervalului din surse. Ele nu sunt oferte reale.</div>
            {onAplicaCheltuieli && (
              <button type="button" onClick={() => onAplicaCheltuieli({ nume: 'Marketing', categorie: 'marketing', valoare: Math.round(total), tip: 'fix', inlocuieste: { categorie: 'marketing' } })}
                style={{ marginTop: 10, minHeight: 44, padding: '0 16px', borderRadius: 8, border: 'none', backgroundColor: ACCENT, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
                Pune în Cheltuieli lunare
              </button>
            )}
          </div>
        </div>
      );
    }
    if (b.tip === 'comision') {
      const c = comisionCalc(b);
      if (!c) return null;
      const sr = b.surse_map ? Object.values(b.surse_map)[0] : undefined;
      return (
        <div key={b.id} style={{ ...card, backgroundColor: '#f9fafb' }}>
          <div style={{ fontWeight: 600 }}>Comision aplicații: {c.pct.toLocaleString('ro-RO')}% din încasările totale</div>
          <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: 4 }}>
            {c.pondere}% din vânzări × {c.comision}% comision {c.real ? '(procentul tău real)' : '(estimat; Glovo publică 30% și 15%, Wolt și Bolt Food nu publică)'}.
            {sr && <> <a href={sr.url} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT }}>sursă</a></>}
          </div>
          {onAplicaCheltuieli && (
            <button type="button" onClick={() => onAplicaCheltuieli({ nume: b.nume_linie || 'Comision aplicații de livrare', categorie: b.categorie || 'operational', valoare: c.pct, tip: 'pct_venit', inlocuieste: { nume: b.nume_linie || 'Comision aplicații de livrare' } })}
              style={{ marginTop: 10, minHeight: 44, padding: '0 16px', borderRadius: 8, border: 'none', backgroundColor: ACCENT, color: '#fff', fontWeight: 600, cursor: 'pointer' }}>
              Pune comisionul în Cheltuieli lunare
            </button>
          )}
        </div>
      );
    }
    if (b.tip === 'autorizatii') {
      const els = b.elemente || [];
      const aplicabile = els.filter(e => stareAut(b, e) !== 'nu_se_aplica');
      const ramase = aplicabile.filter(e => stareAut(b, e) !== 'obtinut');
      const totalTipic = ramase.reduce((a, e) => a + costEfectiv(b, e), 0);
      const totalMin = ramase.reduce((a, e) => a + (pretReal(b, e) ?? e.cost_min ?? 0), 0);
      const totalMax = ramase.reduce((a, e) => a + (pretReal(b, e) ?? e.cost_max ?? 0), 0);
      const verificateN = ramase.filter(e => pretReal(b, e) !== null).length;
      const setPret = (id: string, raw: string) =>
        set(b.id + '_pret', { ...((formData[b.id + '_pret'] as Record<string, number | string>) || {}), [id]: raw === '' ? '' : Number(raw) });
      const stari: { id: StareAut; et: string }[] = [
        { id: 'nu_am', et: 'Nu am' }, { id: 'in_lucru', et: 'În lucru' }, { id: 'obtinut', et: 'Obținut' }, { id: 'nu_se_aplica', et: 'Nu se aplică' },
      ];
      const setSt = (id: string, st: StareAut) =>
        set(b.id, { ...((formData[b.id] as Record<string, StareAut>) || {}), [id]: st });
      const luniTxt = (d: Date) => d.toLocaleDateString('ro-RO', { month: 'long', year: 'numeric' });
      return (
        <div key={b.id}>
          <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: 2 }}>{b.label}</div>
          {b.ajutor && <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: 10 }}>{b.ajutor}</div>}
          {b.acte_generale && b.acte_generale.length > 0 && (
            <details style={{ ...card, marginBottom: 10, backgroundColor: '#f9fafb' }}>
              <summary style={{ cursor: 'pointer', fontSize: '0.875rem', fontWeight: 600 }}>📄 Acte generale, cerute la mai multe instituții</summary>
              <ul style={{ margin: '8px 0', paddingLeft: 18, fontSize: '0.8125rem', color: '#374151' }}>
                {b.acte_generale.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
              <p style={{ margin: 0, fontSize: '0.8125rem', color: '#6b7280', fontStyle: 'italic' }}>Informativ: lista și formularele diferă de la o primărie la alta, de la județ la județ și după tipul și mărimea localului. Confirmă lista la instituția care emite documentul înainte să depui dosarul.</p>
            </details>
          )}
          <div style={{ display: 'grid', gap: 10 }}>
            {els.map(e => {
              const st = stareAut(b, e);
              const lim = termenLimita(e);
              const cost = e.cost_min == null ? 'cost necunoscut, cere ofertă'
                : e.cost_min === e.cost_max ? `${e.cost_min} lei`
                : `${e.cost_min}–${e.cost_max} lei`;
              return (
                <div key={e.id} style={{ ...card, opacity: st === 'nu_se_aplica' ? 0.6 : 1, backgroundColor: st === 'obtinut' ? '#f0fdf4' : '#fff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{e.nume}</div>
                    <span style={{ fontSize: '0.6875rem', padding: '2px 6px', borderRadius: 4, backgroundColor: e.obligatoriu === 'da' ? '#fef2f2' : '#f3f4f6', color: e.obligatoriu === 'da' ? '#b91c1c' : '#4b5563', whiteSpace: 'nowrap' }}>
                      {e.obligatoriu === 'da' ? 'obligatoriu' : 'doar dacă e cazul'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginTop: 4 }}>
                    {e.emitent} · {cost}{e.durata_zile ? ` · aprox. ${e.durata_zile} zile` : ''}
                  </div>
                  {e.conditie && <div style={{ fontSize: '0.8125rem', color: '#92400e', marginTop: 4 }}>Se aplică: {e.conditie}.</div>}
                  {e.nota && <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 4 }}>{e.nota}</div>}
                  <details style={{ marginTop: 8 }}>
                    <summary style={{ cursor: 'pointer', fontSize: '0.8125rem', color: ACCENT, fontWeight: 600 }}>📄 Acte necesare (informativ)</summary>
                    <div style={{ marginTop: 6, fontSize: '0.8125rem', color: '#374151' }}>
                      {e.acte && e.acte.length > 0 ? (
                        <ul style={{ margin: '0 0 6px', paddingLeft: 18 }}>
                          {e.acte.map((x, i) => <li key={i}>{x}</li>)}
                        </ul>
                      ) : (
                        <p style={{ margin: '0 0 6px' }}>Sursele consultate nu detaliază actele pentru acest document.</p>
                      )}
                      {e.acte_nota && <p style={{ margin: '0 0 6px', color: '#92400e' }}>{e.acte_nota}</p>}
                      <p style={{ margin: 0, color: '#6b7280', fontStyle: 'italic' }}>Informativ: lista și formularele diferă de la o primărie la alta, de la județ la județ și după tipul și mărimea localului. Confirmă lista la instituția care emite documentul înainte să depui dosarul.</p>
                    </div>
                  </details>
                  {st !== 'nu_se_aplica' && st !== 'obtinut' && (
                    <div style={{ marginTop: 10, padding: 10, borderRadius: 8, backgroundColor: pretReal(b, e) !== null ? '#f0fdf4' : '#f9fafb' }}>
                      <div style={{ fontSize: '0.8125rem', fontWeight: 600, marginBottom: 4 }}>
                        📞 Misiune: întreabă prețul real
                        <span style={{ marginLeft: 8, fontSize: '0.6875rem', padding: '2px 6px', borderRadius: 4, fontWeight: 400,
                          backgroundColor: pretReal(b, e) !== null ? '#dcfce7' : '#fffbeb', color: pretReal(b, e) !== null ? '#166534' : '#92400e' }}>
                          {pretReal(b, e) !== null ? 'verificat de tine' : 'estimat'}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: 6 }}>
                        Sună sau scrie la {e.emitent} (sau la firma care face dosarul) și cere prețul pentru spațiul tău. Trece-l aici.
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.875rem' }}>
                        Preț primit:
                        <input type="number" min={0} value={(((formData[b.id + '_pret'] as Record<string, number | string> | undefined) || {})[e.id] as number | string | undefined) ?? ''}
                          onChange={ev => setPret(e.id, ev.target.value)}
                          style={{ width: 110, minHeight: 40, padding: '0 10px', border: '1px solid #e5e7eb', borderRadius: 8 }} />
                        lei
                      </label>
                    </div>
                  )}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                    {stari.map(x => (
                      <button key={x.id} type="button" style={{ ...chip(st === x.id), minHeight: 40, padding: '6px 12px' }} onClick={() => setSt(e.id, x.id)}>{x.et}</button>
                    ))}
                  </div>
                  {lim && st !== 'obtinut' && st !== 'nu_se_aplica' && (
                    <div style={{ fontSize: '0.8125rem', marginTop: 8, color: lim < new Date() ? '#b91c1c' : '#374151' }}>
                      {lim < new Date() ? 'Ar fi trebuit început deja.' : `Începe cel târziu în ${luniTxt(lim)}.`}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div style={{ ...card, backgroundColor: '#f9fafb', marginTop: 12, fontSize: '0.875rem' }}>
            <div>Documente rămase de făcut: <strong>{ramase.length}</strong> · cu preț verificat de tine: <strong>{verificateN}</strong></div>
            <div>Cost orientativ: <strong>{Math.round(totalTipic).toLocaleString('ro-RO')} lei</strong>
              {totalMax > 0 && <span style={{ color: '#6b7280' }}> (interval {Math.round(totalMin).toLocaleString('ro-RO')}–{Math.round(totalMax).toLocaleString('ro-RO')} lei)</span>}
            </div>
            {onAplicaInvestitie && totalTipic > 0 && (
              <button type="button" onClick={() => onAplicaInvestitie(Math.round(totalTipic), `Autorizații și avize rămase (${verificateN} din ${ramase.length} cu preț verificat; restul orientativ, interval ${Math.round(totalMin)}–${Math.round(totalMax)} lei). Include casa de marcat.`)}
                style={{ marginTop: 10, minHeight: 40, padding: '0 14px', border: `1px solid ${ACCENT}`, color: ACCENT, background: '#fff', borderRadius: 8, cursor: 'pointer' }}>
                Pune costul în Investiție
              </button>
            )}
            {onAplicaInvestitie && totalTipic > 0 && (
              <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 6 }}>Înlocuiește linia „Sisteme și documentație” din fila Investiție, ca să nu se numere de două ori.</div>
            )}
          </div>
          {b.surse && surseMap && (
            <p style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 10, fontStyle: 'italic' }}>
              Surse: {b.surse.map((k, i) => surseMap[k] ? (
                <span key={k}>{i > 0 ? '; ' : ''}<a href={surseMap[k].url} target="_blank" rel="noreferrer">{surseMap[k].titlu}</a></span>
              ) : null)}. Verifică cu primăria și instituțiile din zona ta, pentru că regulile pot varia.
            </p>
          )}
        </div>
      );
    }
    // tabel
    const rows: Row[] = Array.isArray(val) ? (val as Row[]) :
      Array.from({ length: b.randuri_initiale || 1 }, () => ({}));
    const upd = (i: number, col: string, v: string) =>
      set(b.id, rows.map((r, k) => (k === i ? { ...r, [col]: v } : r)));
    return (
      <div key={b.id}>
        <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: b.ajutor ? 2 : 8 }}>
          {b.label} <span style={{ fontWeight: 400, color: '#6b7280', fontSize: '0.8125rem' }}>(opțional)</span>
        </div>
        {b.ajutor && <div style={{ fontSize: '0.8125rem', color: '#6b7280', marginBottom: 8 }}>{b.ajutor}</div>}
        <div style={{ display: 'grid', gap: 8 }}>
          {rows.map((r, i) => (
            <div key={i} style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {b.coloane?.map(c => (
                <input key={c.id} type={c.tip === 'numar' ? 'number' : 'text'} min={0}
                  placeholder={c.tip === 'numar' ? c.eticheta : `${c.eticheta} ${i + 1}`}
                  value={r[c.id] ?? ''} onChange={e => upd(i, c.id, e.target.value)}
                  style={{ flex: c.scurt ? '1 1 160px' : '0 1 150px', minHeight: 44, padding: '0 10px', border: '1px solid #e5e7eb', borderRadius: 8 }} />
              ))}
              {rows.length > 1 && (
                <button type="button" onClick={() => set(b.id, rows.filter((_, k) => k !== i))}
                  style={{ border: 'none', background: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '1.25rem' }} title="Șterge">×</button>
              )}
            </div>
          ))}
        </div>
        {rows.length < (b.max || 5) && (
          <button type="button" onClick={() => set(b.id, [...rows, {}])}
            style={{ marginTop: 8, minHeight: 40, padding: '0 12px', border: `1px dashed ${ACCENT}`, color: ACCENT, background: '#fff', borderRadius: 8, cursor: 'pointer' }}>
            + {b.max_label || 'Adaugă'}
          </button>
        )}
      </div>
    );
  }

  return (
    <div style={{ padding: 20, backgroundColor: '#fff', borderRadius: 8, boxShadow: '0 1px 3px rgba(0,0,0,0.1)', marginBottom: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: isSaved ? ACCENT : '#111827' }}>
          {nr}. {title} {isSaved && '✓'}
        </h2>
        <span style={{ fontSize: '0.8125rem', color: '#6b7280' }}>
          {raspunse}/{intrebari.length} alese{misiuni.length > 0 ? ` · ${verificate}/${misiuni.length} misiuni` : ''}
        </span>
      </div>
      <div style={{ height: 4, backgroundColor: '#f3f4f6', borderRadius: 2, margin: '10px 0 16px' }}>
        <div style={{ height: 4, width: `${intrebari.length ? (raspunse / intrebari.length) * 100 : 0}%`, backgroundColor: ACCENT, borderRadius: 2, transition: 'width .2s' }} />
      </div>

      {isSaved && !deschis ? (
        <div>
          {paragrafeFinale.map((p, i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{p.titlu}</div>
              <div style={{ fontSize: '0.875rem', color: '#374151' }}>{p.text}</div>
            </div>
          ))}
          <button type="button" onClick={reia} className="btn-accent-ghost" style={{ marginTop: 8, minHeight: 40, padding: '0 14px' }}>Modifică</button>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: 20 }}>
          {blocuri.filter(b => b.tip !== 'misiune').map(renderBloc)}
          {misiuni.length > 0 && (
            <div>
              <div style={{ fontWeight: 600, fontSize: '0.9375rem', marginBottom: 8 }}>
                Misiuni pe teren <span style={{ fontWeight: 400, color: '#6b7280', fontSize: '0.8125rem' }}>(opționale, dar fac cifrele mai credibile)</span>
              </div>
              <div style={{ display: 'grid', gap: 10 }}>{misiuni.map(renderBloc)}</div>
            </div>
          )}

          {[...alerte, ...alerteTermen].map(a => (
            <div key={a.id} style={{ padding: 12, borderRadius: 8, fontSize: '0.875rem',
              backgroundColor: a.tip === 'blocant' ? '#fef2f2' : '#fffbeb', color: a.tip === 'blocant' ? '#b91c1c' : '#92400e' }}>
              {a.tip === 'blocant' ? '🛑 ' : '⚠️ '}{a.mesaj}
            </div>
          ))}

          {paragrafeFinale.length > 0 && (
            <div style={{ ...card, backgroundColor: '#f9fafb' }}>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>Textul din plan <span style={{ fontWeight: 400, color: '#6b7280', fontSize: '0.8125rem' }}>(se scrie singur din alegerile tale)</span></div>
              {paragrafeFinale.map((p, i) => (
                <div key={p.titlu} style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.8125rem' }}>{p.titlu}</div>
                  {editIdx === i ? (
                    <textarea value={p.text} rows={3}
                      onChange={e => set('_edit', { ...editate, [p.titlu]: e.target.value })}
                      onBlur={() => setEditIdx(null)} autoFocus
                      style={{ width: '100%', padding: 8, border: '1px solid #e5e7eb', borderRadius: 8, fontSize: '0.875rem' }} />
                  ) : (
                    <div style={{ fontSize: '0.875rem', color: '#374151' }}>
                      {p.text}{' '}
                      <button type="button" onClick={() => setEditIdx(i)}
                        style={{ border: 'none', background: 'none', color: ACCENT, cursor: 'pointer', fontSize: '0.8125rem' }}>Editează</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          <div>
            <button type="button" onClick={confirma} disabled={lipsa.length > 0 || blocanta}
              style={{ minHeight: 44, padding: '0 20px', borderRadius: 10, border: 'none', fontWeight: 600,
                backgroundColor: lipsa.length > 0 || blocanta ? '#d1d5db' : ACCENT, color: '#fff',
                cursor: lipsa.length > 0 || blocanta ? 'not-allowed' : 'pointer' }}>
              Confirmă capitolul
            </button>
            {lipsa.length > 0 && (
              <span style={{ marginLeft: 12, fontSize: '0.8125rem', color: '#6b7280' }}>
                Alege mai întâi: {lipsa.map(b => b.label).join('; ')}
              </span>
            )}
            {blocanta && <span style={{ marginLeft: 12, fontSize: '0.8125rem', color: '#b91c1c' }}>Rezolvă problema de mai sus.</span>}
          </div>
        </div>
      )}
    </div>
  );
}
