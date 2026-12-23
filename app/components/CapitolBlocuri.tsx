'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { norm } from '@/lib/financiar';

// Capitol generic, construit din JSON: utilizatorul alege din butoane, nu scrie.
// Tipuri de blocuri: alege_una, alege_multi, misiune (bifa / numar), tabel.

const ACCENT = '#0f766e';

type Optiune = { id: string; eticheta: string; text: string; icon?: string; zone?: string[] };
type Coloana = { id: string; eticheta: string; tip: 'text' | 'numar'; scurt?: boolean };
export type Bloc = {
  id: string; tip: 'alege_una' | 'alege_multi' | 'misiune' | 'tabel';
  label?: string; ajutor?: string; nu_stiu?: boolean; obligatoriu?: boolean; optiuni?: Optiune[];
  icon?: string; titlu?: string; instructiune?: string; input?: 'bifa' | 'numar';
  eticheta?: string; unitate?: string; compara_pret?: boolean;
  coloane?: Coloana[]; max?: number; max_label?: string; randuri_initiale?: number;
};
type Propozitie = { necesita: string[]; text: string };
type Sablon = { titlu: string; propozitii: Propozitie[] };
type Conditie = { var: string; op: '>' | '<' | '='; val?: number | string; val_var?: string };
type Check = { id: string; tip: 'atentie' | 'blocant'; mesaj: string; conditii: Conditie[] };
export type CapitolCfg = { blocuri?: Bloc[]; sabloane?: Sablon[]; checkuri_v2?: Check[] };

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
  nr, title, cfg, state, rez, zonaForm, chapterData, onChangeChapterData, onComplete,
}: {
  nr: number; title: string; cfg: CapitolCfg;
  state: { clienti_zi?: number; suprafata_mp?: number };
  rez: { meniu?: { pretMediu?: number } };
  zonaForm?: string;
  chapterData?: ChapterData;
  onChangeChapterData: (d: ChapterData) => void;
  onComplete?: (v: boolean) => void;
}) {
  const blocuri = cfg.blocuri || [];
  const formData: FormData = chapterData?.formData || {};
  const isSaved = !!chapterData?.isSaved;
  const [deschis, setDeschis] = useState(!isSaved);
  const [editIdx, setEditIdx] = useState<number | null>(null);

  useEffect(() => { onComplete?.(isSaved); if (isSaved) setDeschis(false); }, [isSaved]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (id: string, val: unknown, saved = false) =>
    onChangeChapterData({ formData: { ...formData, [id]: val }, assembledData: chapterData?.assembledData ?? null, isSaved: saved });

  // valoare efectiva: raspunsul utilizatorului sau varianta implicita (din zona aleasa in formular)
  function implicit(b: Bloc): string | undefined {
    if (b.tip !== 'alege_una' || !zonaForm) return undefined;
    const z = norm(zonaForm);
    return b.optiuni?.find(o => o.zone?.some(x => norm(x) === z))?.id;
  }
  const valoare = (b: Bloc): unknown => formData[b.id] ?? (b.tip === 'alege_una' ? implicit(b) : undefined);

  // ---- variabile pentru sabloane si verificari ----
  const vars = useMemo(() => {
    const v: Record<string, string> = {};
    const raw: Record<string, string | number> = {};
    for (const b of blocuri) {
      const val = formData[b.id] ?? (b.tip === 'alege_una' ? implicit(b) : undefined);
      if (b.tip === 'alege_una' && typeof val === 'string') {
        const o = b.optiuni?.find(x => x.id === val);
        if (o) { v[b.id] = o.text; raw[b.id] = o.id; }
      } else if (b.tip === 'alege_multi' && Array.isArray(val) && val.length) {
        const txt = (val as string[]).map(id => b.optiuni?.find(x => x.id === id)?.text).filter(Boolean) as string[];
        if (txt.length) v[b.id] = listaRo(txt);
      } else if (b.tip === 'misiune' && b.input === 'numar' && nrOk(val)) {
        v[b.id] = String(Number(val)); raw[b.id] = Number(val);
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

  const lipsa = blocuri.filter(b => b.obligatoriu).filter(b => {
    const v = valoare(b);
    return Array.isArray(v) ? v.length === 0 : !v;
  });
  const blocanta = alerte.some(a => a.tip === 'blocant');
  const intrebari = blocuri.filter(b => b.tip !== 'misiune');
  const raspunse = intrebari.filter(b => {
    const v = valoare(b);
    if (b.tip === 'tabel') return Array.isArray(v) && (v as Row[]).some(r => (r.nume || '').trim());
    return Array.isArray(v) ? v.length > 0 : !!v;
  }).length;
  const misiuni = blocuri.filter(b => b.tip === 'misiune');
  const verificate = misiuni.filter(b => (b.input === 'bifa' ? !!formData[b.id] : nrOk(formData[b.id]))).length;

  function confirma() {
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
            {b.nu_stiu && (
              <button type="button" style={chip(formData[b.id] === 'nu_stiu')} onClick={() => set(b.id, 'nu_stiu')}>
                🤷 Nu știu încă
              </button>
            )}
          </div>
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
          </div>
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

          {alerte.map(a => (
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
