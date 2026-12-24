/** @jsxImportSource @/lib/jsx */
'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { CapitolCfg } from './CapitolBlocuri';

// Plan de actiune: lista cronologica construita automat din alegerile din celelalte capitole.
const ACCENT = '#0f766e';

type Pas = { id: string; titlu: string; zile_inainte: number; grup: string; ajutor?: string };
export type CapitolActiuneCfg = { nota?: string; pasi_fixe?: Pas[] };
type ChData = { formData: Record<string, unknown>; assembledData: { titlu: string; text: string }[] | null; isSaved: boolean };
type Sursa = { nr: number; cfg: CapitolCfg; data?: ChData };
type Task = Pas & { auto?: boolean };

const GRUPURI = ['Pregătire', 'Autorizații', 'Lansare', 'Misiuni', 'Pașii tăi'];

export default function PlanActiune({
  title, cfg, surse, chapterData, onChangeChapterData, onComplete,
}: {
  title: string; cfg: CapitolActiuneCfg; surse: Sursa[];
  chapterData?: ChData; onChangeChapterData: (d: ChData) => void; onComplete?: (v: boolean) => void;
}) {
  const formData = chapterData?.formData || {};
  const isSaved = !!chapterData?.isSaved;
  const bife = (formData.bife as Record<string, boolean>) || {};
  const proprii = (formData.proprii as string[]) || [];
  const [nou, setNou] = useState('');
  useEffect(() => { onComplete?.(isSaved); }, [isSaved]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = (patch: Record<string, unknown>, saved = false) =>
    onChangeChapterData({ formData: { ...formData, ...patch }, assembledData: saved ? chapterData?.assembledData ?? null : null, isSaved: saved });

  const sursa = (nr: number) => surse.find(s => s.nr === nr);
  const fd = (nr: number) => sursa(nr)?.data?.formData || {};
  const luni = Number(fd(6)['luni_deschidere']);
  const luniOk = !isNaN(luni) && luni > 0;
  const azi = useMemo(() => new Date(), []);
  const deschidere = luniOk ? new Date(azi.getTime() + luni * 30 * 86400000) : null;

  const tasks: Task[] = useMemo(() => {
    const t: Task[] = [];
    for (const p of cfg.pasi_fixe || []) t.push({ ...p });
    // autorizatii ramase
    const c6 = sursa(6)?.cfg.blocuri?.find(b => b.tip === 'autorizatii');
    const st = (fd(6)['autorizatii'] as Record<string, string>) || {};
    let obtinute = 0;
    for (const e of c6?.elemente || []) {
      const s = st[e.id] || (e.obligatoriu === 'depinde' ? 'nu_se_aplica' : 'nu_am');
      if (s === 'nu_se_aplica') continue;
      if (s === 'obtinut') { obtinute++; continue; }
      t.push({ id: 'aut_' + e.id, titlu: `${e.nume} (${e.emitent})`, zile_inainte: e.durata_zile ?? 14, grup: 'Autorizații',
        ajutor: e.durata_zile ? `Durată estimată: aprox. ${e.durata_zile} zile.` : 'Durata nu e cunoscută, întreabă la instituție.' });
    }
    // idei de lansare si masuri de risc
    const c8 = sursa(8)?.cfg.blocuri?.find(b => b.id === 'idei_lansare');
    const sel8 = ((fd(8)['idei_lansare'] as string[]) || []).filter(x => x !== 'nu_stiu');
    for (const id of sel8) { const o = c8?.optiuni?.find(x => x.id === id); if (o) t.push({ id: 'lans_' + id, titlu: o.eticheta, zile_inainte: 0, grup: 'Lansare' }); }
    for (const a of ((fd(8)['idei_lansare_alt'] as string[]) || [])) t.push({ id: 'lansalt_' + a, titlu: a, zile_inainte: 0, grup: 'Lansare' });
    const c5 = sursa(5)?.cfg.blocuri?.find(b => b.id === 'riscuri');
    for (const id of ((fd(5)['riscuri'] as string[]) || [])) {
      const o = c5?.optiuni?.find(x => x.id === id);
      if (o?.masura) t.push({ id: 'risc_' + id, titlu: `Pregătește măsura: ${o.masura}`, zile_inainte: 10, grup: 'Pregătire', ajutor: `Risc ales: ${o.eticheta}` });
    }
    // misiuni nefacute
    for (const s of surse) for (const b of s.cfg.blocuri || []) {
      if (b.tip !== 'misiune') continue;
      const v = (s.data?.formData || {})[b.id];
      const gata = b.input === 'bifa' ? !!v : v !== '' && v != null && Number(v) > 0;
      if (!gata) t.push({ id: 'mis_' + b.id, titlu: `${b.titlu}`, zile_inainte: 60, grup: 'Misiuni', ajutor: b.instructiune });
    }
    proprii.forEach((x, i) => t.push({ id: 'pr_' + i, titlu: x, zile_inainte: -1, grup: 'Pașii tăi' }));
    (t as Task[] & { obtinute?: number }).obtinute = obtinute;
    return t;
  }, [cfg, surse, proprii]); // eslint-disable-line react-hooks/exhaustive-deps
  const obtinute = (tasks as Task[] & { obtinute?: number }).obtinute || 0;

  const dataTask = (t: Task): Date | null => deschidere && t.zile_inainte >= 0 ? new Date(deschidere.getTime() - t.zile_inainte * 86400000) : null;
  const fmtData = (d: Date) => d.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  const intarziat = (t: Task) => { const d = dataTask(t); return !!d && d < azi && !bife[t.id] && t.grup !== 'Misiuni' && t.grup !== 'Lansare'; };
  const sortate = (g: string) => tasks.filter(t => t.grup === g).sort((a, b) => b.zile_inainte - a.zile_inainte);
  const total = tasks.length; const facute = tasks.filter(t => bife[t.id]).length;

  function text(t: Task) {
    const d = dataTask(t);
    return `${d ? fmtData(d) + ': ' : t.zile_inainte > 0 ? `cu ${t.zile_inainte} zile înainte de deschidere: ` : ''}${t.titlu}`;
  }
  function confirma() {
    const par = GRUPURI.map(g => ({ titlu: g, text: sortate(g).map(t => `${bife[t.id] ? '✓ ' : '• '}${text(t)}`).join('\n') })).filter(p => p.text);
    try { localStorage.setItem('plan_cap_10_text', par.map(p => `${p.titlu}\n${p.text}`).join('\n\n')); } catch { /* ignorat */ }
    onChangeChapterData({ formData, assembledData: par, isSaved: true });
  }

  const card: React.CSSProperties = { border: '1px solid #e5e7eb', borderRadius: 10, padding: 12, backgroundColor: '#fff' };
  return (
    <div style={{ display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'baseline' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600, margin: 0, color: isSaved ? ACCENT : '#111827' }}>10. {title} {isSaved && '✓'}</h2>
        <span style={{ fontSize: '0.8125rem', color: '#6b7280' }}>{facute}/{total} făcute{obtinute > 0 ? ` · ${obtinute} ${obtinute === 1 ? 'autorizație deja obținută' : 'autorizații deja obținute'}` : ''}</span>
      </div>
      <div style={{ height: 4, backgroundColor: '#e5e7eb', borderRadius: 2 }}>
        <div style={{ height: 4, width: `${total ? (facute / total) * 100 : 0}%`, backgroundColor: ACCENT, borderRadius: 2 }} />
      </div>
      <div style={{ fontSize: '0.8125rem', color: '#6b7280' }}>
        {deschidere ? <>Deschidere țintă: <strong>{fmtData(deschidere)}</strong> (din capitolul Autorizații). </> : <>Nu ai ales încă data deschiderii (capitolul Autorizații), așa că vezi doar „cu X zile înainte". </>}
        {cfg.nota}
      </div>
      {GRUPURI.map(g => {
        const lista = sortate(g);
        if (!lista.length) return null;
        return (
          <div key={g}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>{g}</div>
            <div style={{ display: 'grid', gap: 8 }}>
              {lista.map(t => {
                const d = dataTask(t); const intz = intarziat(t);
                return (
                  <label key={t.id} style={{ ...card, display: 'flex', gap: 10, alignItems: 'flex-start', cursor: 'pointer',
                    backgroundColor: bife[t.id] ? '#f0fdf4' : intz ? '#fffbeb' : '#fff', minHeight: 44 }}>
                    <input type="checkbox" checked={!!bife[t.id]} onChange={() => save({ bife: { ...bife, [t.id]: !bife[t.id] } }, false)}
                      style={{ width: 20, height: 20, marginTop: 2, accentColor: ACCENT, flexShrink: 0 }} />
                  <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: '0.9375rem', textDecoration: bife[t.id] ? 'line-through' : 'none' }}>{t.titlu}</span>
                      <span style={{ display: 'block', fontSize: '0.75rem', color: intz ? '#92400e' : '#6b7280', marginTop: 2 }}>
                        {d ? `până la ${fmtData(d)}` : t.zile_inainte > 0 ? `cu ${t.zile_inainte} zile înainte de deschidere` : ''}
                        {intz ? ' · ar fi trebuit început deja, începe acum sau mută data deschiderii' : ''}
                      </span>
                      {t.ajutor && <span style={{ display: 'block', fontSize: '0.75rem', color: '#9ca3af', marginTop: 2 }}>{t.ajutor}</span>}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        );
      })}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <input value={nou} onChange={e => setNou(e.target.value)} placeholder="➕ Adaugă un pas al tău" maxLength={120}
          onKeyDown={e => { if (e.key === 'Enter' && nou.trim()) { save({ proprii: [...proprii, nou.trim()] }); setNou(''); } }}
          style={{ flex: '1 1 220px', minHeight: 44, padding: '0 10px', border: '1px solid #e5e7eb', borderRadius: 8 }} />
        <button type="button" disabled={!nou.trim()} onClick={() => { save({ proprii: [...proprii, nou.trim()] }); setNou(''); }}
          style={{ minHeight: 44, padding: '0 14px', borderRadius: 8, border: 'none', backgroundColor: nou.trim() ? ACCENT : '#d1d5db', color: '#fff', cursor: nou.trim() ? 'pointer' : 'not-allowed' }}>Adaugă</button>
      </div>
      <div>
        <button type="button" onClick={confirma}
          style={{ minHeight: 44, padding: '0 20px', borderRadius: 10, border: 'none', fontWeight: 600, backgroundColor: ACCENT, color: '#fff', cursor: 'pointer' }}>
          {isSaved ? 'Actualizează planul' : 'Confirmă capitolul'}
        </button>
      </div>
    </div>
  );
}
