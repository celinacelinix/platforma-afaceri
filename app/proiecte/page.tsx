'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase';
import { isAdmin } from '@/lib/isAdmin';
import { DOMENII, numeDomeniu, PRET_DOMENIU, PRET_PRIMUL } from '@/lib/domenii';
import { LOCURI_INCLUSE, PRET_LOC_EXTRA } from '@/lib/variante';
import { listaLocale } from '@/lib/proiecteLocale';

type VarRow = { id: string; proiect_id: string; titlu: string; creat_la: string; rezumat: { profit?: number; venit?: number; investitie?: number } | null };
type Proiect = {
  id: string; nume: string; domeniu: string | null; localitate: string | null; actualizat_la: string; platit: boolean;
  locuri_extra?: number | null; concept?: string | null; suprafata?: string | null; numeLocal?: string | null; local?: boolean;
};

const fmt = (n: number) => Math.round(n).toLocaleString('ro-RO');
const ACCENT = '#0f766e';

export default function ProiectePage() {
  const router = useRouter();
  const [proiecte, setProiecte] = useState<Proiect[]>([]);
  const [variante, setVariante] = useState<VarRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [admin, setAdmin] = useState(false);
  const [catalog, setCatalog] = useState(false);

  useEffect(() => { incarca(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function incarca() {
    let lista: Proiect[] = [];
    let vars: VarRow[] = [];
    const server = async () => {
      const a = await isAdmin();
      setAdmin(a);
      const supabase = createClient();
      const sel = 'id, nume, domeniu, localitate, actualizat_la, platit, concept:state->>concept, suprafata:state->>suprafata, numeLocal:state->>numeLocal';
      const cere = async (cols: string) => {
        let q = supabase.from('proiecte').select(cols).order('actualizat_la', { ascending: false });
        if (!a) q = q.eq('platit', true);
        const r = await q;
        return { data: r.data as unknown as Proiect[] | null, error: r.error };
      };
      let r = await cere(sel + ', locuri_extra');
      if (r.error) r = await cere(sel); // coloana locuri_extra poate lipsi până se rulează supabase/variante.sql
      if (!r.error && r.data) lista = r.data;
      if (lista.length) {
        const r = await supabase.from('variante').select('id, proiect_id, titlu, creat_la, rezumat').in('proiect_id', lista.map(p => p.id)).order('creat_la');
        if (!r.error && r.data) vars = r.data as VarRow[];
      }
    };
    try {
      // fără răspuns de la server în 6 secunde, arătăm ce e pe acest dispozitiv
      await Promise.race([server(), new Promise(res => setTimeout(res, 6000))]);
    } catch { /* fără Supabase: doar proiectul local */ }
    // Proiectele de pe acest dispozitiv (fără cont)
    try {
      for (const pl of listaLocale()) {
        const st = pl.state as Record<string, string | number | undefined>;
        lista.push({ id: pl.id, nume: 'Pe acest dispozitiv', domeniu: String(st.tipAfacere || 'restaurant'), localitate: (st.localitate as string) || null, actualizat_la: pl.actualizat, platit: false, concept: st.concept as string, suprafata: String(st.suprafata ?? ''), numeLocal: st.numeLocal as string, local: true });
        const vl = JSON.parse(localStorage.getItem('variante_' + pl.id) || '[]') as { id: string; titlu: string; creat_la: string; rezumat: VarRow['rezumat'] }[];
        vars.push(...vl.map(v => ({ ...v, proiect_id: pl.id })));
      }
    } catch { /* */ }
    setProiecte(lista);
    setVariante(vars);
    setLoading(false);
  }

  const deschide = (p: Proiect, varianta?: string) => {
    const q = new URLSearchParams();
    if (!p.local) q.set('proiect_id', p.id); else q.set('local', p.id);
    if (varianta) q.set('varianta', varianta);
    router.push(`/dashboard${q.toString() ? '?' + q.toString() : ''}`);
  };

  const domeniiCuProiecte = Array.from(new Set(proiecte.map(p => (p.domeniu || 'restaurant').toLowerCase())));
  const proiectNou = (dom: string) => router.push(`/?tip=${dom}#formular`); // plata nu e încă activă

  return (
    <main style={{ minHeight: '100vh', background: '#f8fafc', padding: '32px 16px 64px' }}>
      <div style={{ maxWidth: 880, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.75rem' }}>Proiectele mele</h1>
            <p style={{ margin: '4px 0 0', color: '#4b5563', fontSize: '0.9375rem' }}>Fiecare proiect are datele de bază fixe (oraș, tip, suprafață) și până la {LOCURI_INCLUSE} variante salvate.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setCatalog(!catalog)} style={btn(true)}>+ Adaugă un domeniu</button>
            <button type="button" onClick={async () => { try { await createClient().auth.signOut(); } catch { /* */ } router.push('/login'); }} style={btn(false)}>Ieși din cont</button>
          </div>
        </div>

        {catalog && (
          <section style={{ ...card, borderColor: '#99f6e4' }}>
            <h2 style={{ margin: '0 0 4px', fontSize: '1.125rem' }}>Alege un domeniu</h2>
            <p style={{ margin: '0 0 12px', color: '#4b5563', fontSize: '0.875rem' }}>Primul proiect: {PRET_PRIMUL} lei. Fiecare domeniu în plus: {PRET_DOMENIU} lei. Plata nu e încă activă.</p>
            {Array.from(new Set(DOMENII.map(d => d.grup))).map(g => (
              <div key={g} style={{ marginBottom: 12 }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6b7280', letterSpacing: '0.05em', margin: '0 0 6px' }}>{g.toUpperCase()}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 8 }}>
                  {DOMENII.filter(d => d.grup === g).map(d => (
                    <button key={d.id} type="button" disabled={d.stare !== 'activ'} onClick={() => proiectNou(d.id)}
                      style={{ textAlign: 'left', border: `1px solid ${d.stare === 'activ' ? ACCENT : '#e5e7eb'}`, background: d.stare === 'activ' ? '#f0fdfa' : '#fff', borderRadius: 12, padding: '10px 12px', cursor: d.stare === 'activ' ? 'pointer' : 'default', fontFamily: 'inherit', opacity: d.stare === 'curand' ? 0.6 : 1 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{d.nume}</div>
                      <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: 2 }}>{d.descriere}</div>
                      <div style={{ fontSize: '0.75rem', fontWeight: 600, marginTop: 6, color: d.stare === 'activ' ? ACCENT : '#9ca3af' }}>
                        {d.stare === 'activ' ? `Începe un proiect →` : d.stare === 'in_lucru' ? 'Urmează în curând' : 'Planificat'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {loading ? <p style={{ color: '#6b7280' }}>Se încarcă proiectele…</p> : proiecte.length === 0 ? (
          <section style={{ ...card, textAlign: 'center', padding: 32 }}>
            <div style={{ fontSize: '2rem' }}>📋</div>
            <p style={{ fontWeight: 600, margin: '8px 0 4px' }}>Niciun proiect încă</p>
            <p style={{ color: '#4b5563', margin: '0 0 12px' }}>Alege un domeniu ca să începi.</p>
            <button type="button" onClick={() => setCatalog(true)} style={btn(true)}>Alege un domeniu</button>
          </section>
        ) : domeniiCuProiecte.map(dom => (
          <section key={dom} style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, margin: '0 0 8px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.125rem' }}>{numeDomeniu(dom)}</h2>
              <button type="button" onClick={() => proiectNou(dom)} style={{ ...btn(false), padding: '6px 12px' }}>+ Proiect nou (alt oraș, altă suprafață)</button>
            </div>
            {proiecte.filter(p => (p.domeniu || 'restaurant').toLowerCase() === dom).map(p => {
              const vs = variante.filter(v => v.proiect_id === p.id);
              const locuri = LOCURI_INCLUSE + (Number(p.locuri_extra) || 0);
              return (
                <div key={p.id} style={card}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1.0625rem' }}>{p.numeLocal || p.nume}</div>
                      <div style={{ fontSize: '0.8125rem', color: '#4b5563', marginTop: 2 }}>
                        🔒 Date de bază: {[p.concept, p.localitate, p.suprafata ? `${p.suprafata} mp` : ''].filter(Boolean).join(' · ') || '–'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: 2 }}>Ultima modificare: {new Date(p.actualizat_la).toLocaleString('ro-RO', { dateStyle: 'medium', timeStyle: 'short' })}</div>
                    </div>
                    <button type="button" onClick={() => deschide(p)} style={btn(true)}>Continuă lucrul →</button>
                  </div>
                  <div style={{ marginTop: 12, fontSize: '0.8125rem', fontWeight: 600 }}>Variante salvate: {vs.length} din {locuri}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8, marginTop: 6 }}>
                    {Array.from({ length: locuri }, (_, i) => {
                      const v = vs[i];
                      return v ? (
                        <button key={v.id} type="button" onClick={() => deschide(p, v.id)}
                          style={{ textAlign: 'left', border: '1px solid #e5e7eb', background: '#f8fafc', borderRadius: 12, padding: '8px 10px', cursor: 'pointer', fontFamily: 'inherit' }}>
                          <div style={{ fontSize: '0.8125rem', fontWeight: 600 }}>🔒 {v.titlu}</div>
                          {v.rezumat?.profit != null && <div style={{ fontSize: '0.75rem', color: v.rezumat.profit >= 0 ? '#15803d' : '#b91c1c' }}>{v.rezumat.profit >= 0 ? 'profit' : 'pierdere'} {fmt(Math.abs(v.rezumat.profit))} lei/lună</div>}
                          <div style={{ fontSize: '0.6875rem', color: '#9ca3af' }}>{new Date(v.creat_la).toLocaleDateString('ro-RO')}</div>
                        </button>
                      ) : (
                        <div key={'gol' + i} style={{ border: '1px dashed #cbd5e1', borderRadius: 12, padding: '8px 10px', fontSize: '0.75rem', color: '#9ca3af', display: 'flex', alignItems: 'center' }}>
                          Loc liber {i + 1}
                        </div>
                      );
                    })}
                  </div>
                  {vs.length >= locuri && <div style={{ fontSize: '0.75rem', color: '#92400e', marginTop: 6 }}>Locuri pline. Un loc în plus: {String(PRET_LOC_EXTRA).replace('.', ',')} lei (plata nu e încă activă).</div>}
                  <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: 8 }}>Variantele se salvează din dashboard, cu butonul „💾 Salvează ca variantă”. Odată salvate, sunt blocate.</div>
                </div>
              );
            })}
          </section>
        ))}
      </div>
    </main>
  );
}

const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 16, marginBottom: 12 };
function btn(primar: boolean): React.CSSProperties {
  return { padding: '10px 16px', borderRadius: 10, border: primar ? 0 : '1px solid #d1d5db', background: primar ? ACCENT : '#fff', color: primar ? '#fff' : '#374151', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.875rem' };
}
