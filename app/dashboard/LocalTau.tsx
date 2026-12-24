/** @jsxImportSource @/lib/jsx */
'use client';

import { tx } from '@/lib/continut';
import React, { useMemo, useState } from 'react';
import { fmt } from './shared';
import { LocalCfg, Nivel, Stare, TipSpatiu, GRUPURI_GHID, ZONE_FLUX, MISIUNI_INVESTITIE, genereazaInvestitie, zoneImplicite, ROTATII_MAX } from '@/lib/ghidLocal';
import { listaVase, CONSUMABILE_PE_LOC, Capacitate } from './Capacitate';
import type { LinieInvestitie, PostPersonal, Program } from '@/lib/financiar';
import type { CheltuialaItem } from './shared';

const lei = (n: number) => `${fmt(Math.round(n))} lei`;
const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 16 };
const nota: React.CSSProperties = { fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 };
const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 10, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };
const lab: React.CSSProperties = { fontSize: '0.8125rem', color: '#374151', display: 'block', marginBottom: 4 };

function Pas({ n, t, d }: { n: number; t: string; d?: string }) {
  return (
    <>
      <h3 style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 4px', fontSize: '1.0625rem' }}>
        <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#0f766e', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem', flex: '0 0 28px' }}>{n}</span>{tx(t)}
      </h3>
      {d && <p style={{ ...nota, marginLeft: 38 }}>{tx(d)}</p>}
    </>
  );
}

function Alege<T extends string | number>({ val, on, opt }: { val: T; on: (v: T) => void; opt: { v: T; t: string; d?: string }[] }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fit, minmax(${opt.some(o => o.d) ? 180 : 110}px, 1fr))`, gap: 8 }}>
      {opt.map(o => {
        const a = o.v === val;
        return (
          <button key={String(o.v)} type="button" onClick={() => on(o.v)} aria-pressed={a}
            style={{ textAlign: 'left', padding: '10px 12px', borderRadius: 12, border: `1.5px solid ${a ? '#0f766e' : '#e5e7eb'}`, background: a ? '#f0fdfa' : '#fff', cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>
            <div style={{ fontWeight: 600, fontSize: '0.9375rem', color: a ? '#0f766e' : '#111827' }}>{o.t}</div>
            {o.d && <div style={{ fontSize: '0.75rem', color: '#4b5563', marginTop: 2, lineHeight: 1.4 }}>{o.d}</div>}
          </button>
        );
      })}
    </div>
  );
}

function DaNu({ l, val, on, d }: { l: string; val: boolean; on: (v: boolean) => void; d?: string }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' }}>
      <div style={{ flex: '1 1 200px' }}><div style={{ fontSize: '0.9375rem' }}>{l}</div>{d && <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>{d}</div>}</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {[true, false].map(v => (
          <button key={String(v)} type="button" onClick={() => on(v)} aria-pressed={val === v}
            style={{ padding: '8px 16px', borderRadius: 10, border: `1px solid ${val === v ? '#0f766e' : '#d1d5db'}`, background: val === v ? '#0f766e' : '#fff', color: val === v ? '#fff' : '#374151', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>
            {v ? 'Da' : 'Nu'}
          </button>
        ))}
      </div>
    </div>
  );
}

function Num({ l, v, on, unit }: { l: string; v: number; on: (n: number) => void; unit?: string }) {
  return (
    <label style={{ display: 'block' }}>
      <span style={lab}>{l}{unit ? ` (${unit})` : ''}</span>
      <input type="number" min={0} inputMode="numeric" value={v} onChange={e => on(Math.max(0, Math.round(Number(e.target.value) || 0)))} style={inp} />
    </label>
  );
}

export function LocalTau(p: {
  cfg: LocalCfg; setCfg: (c: LocalCfg) => void; suprafata: number; conceptKey: string; concept: string;
  cap: Capacitate; setCap: (c: Capacitate) => void; locuriImplicit: number;
  terasaActiva: boolean; locuriTerasa: number; setTerasa: (activ: boolean, locuri: number) => void;
  clientiZi: number; program: Program;
  investitie: LinieInvestitie[]; setInvestitie: (i: LinieInvestitie[]) => void;
  cheltuieli: CheltuialaItem[]; setCheltuieli: (c: CheltuialaItem[]) => void;
  echipaPentru: (l: number) => PostPersonal[]; setPersonal: (x: PostPersonal[]) => void;
  mergiLa: (capitol: number, tab?: string) => void;
}) {
  const { cfg: c, setCfg } = p;
  const [aplicat, setAplicat] = useState(false);
  const set = (x: Partial<LocalCfg>) => { setAplicat(false); setCfg({ ...c, ...x }); };
  const z = c.zone;
  const mpZone = z.sala + z.bucatarie + z.depozit + z.bar + z.toalete + z.personal;
  const sala = p.cap.locuri ?? p.locuriImplicit;
  const mese = p.cap.mese ?? Math.max(1, Math.round(sala / 3));
  const terasa = p.terasaActiva ? p.locuriTerasa : 0;
  const total = sala + terasa;
  const rot = ROTATII_MAX[p.conceptKey] ?? 3;
  const maxClienti = Math.round(sala * rot + terasa * rot * 0.8);
  const mpPeLoc = sala > 0 ? z.sala / sala : 0;

  const vase = listaVase(total, mese + Math.ceil(terasa / 4), p.cap.marja);
  const linii = useMemo(() => genereazaInvestitie(c, { locuriSala: sala, mese, locuriTerasa: terasa, clientiZi: p.clientiZi, marjaVase: p.cap.marja, vase }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(c), sala, mese, terasa, p.clientiZi, p.cap.marja]);
  const pePe = GRUPURI_GHID.map(g => ({ g, t: linii.filter(l => l.grup === g.id).reduce((a, l) => a + l.valoare, 0), n: linii.filter(l => l.grup === g.id).length })).filter(x => x.n > 0);
  const totalGen = linii.reduce((a, l) => a + l.valoare, 0);
  const pastrate = p.investitie.filter(l => l.grup === 'sisteme' || String(l.id).startsWith('nou_') || l.id === 'depozit_chirie');
  const totalPastrate = pastrate.reduce((a, l) => a + l.valoare, 0);

  // verificari de flux (reguli orientative)
  const avert: string[] = [];
  if (z.bucatarie < z.sala * 0.3) avert.push(`Bucătăria (${z.bucatarie} mp) pare mică față de sală (${z.sala} mp). Un reper des folosit e cel puțin 30–40% din sală.`);
  if (z.depozit < z.bucatarie * 0.25) avert.push('Depozitul pare mic: marfa pe rafturi, frigiderele și congelatoarele cer loc.');
  if (mpPeLoc > 0 && mpPeLoc < 1.2) avert.push(`Ai ${mpPeLoc.toFixed(1).replace('.', ',')} mp de sală pe loc; sub 1,2 mp e de obicei înghesuit.`);
  if (mpZone > p.suprafata * 1.05) avert.push(`Zonele însumează ${mpZone} mp, mai mult decât suprafața totală de ${Math.round(p.suprafata)} mp.`);
  const fluxBifat = ZONE_FLUX.filter(f => c.flux[f.id]).length;

  const aplica = () => {
    const oferte = p.investitie.filter(l => String(l.id).startsWith('oferta_') && l.grup !== 'sisteme');
    const grupeCuOferta = new Set(oferte.map(l => l.grup));
    const restul = p.investitie.filter(l => l.grup === 'sisteme' || String(l.id).startsWith('nou_') || l.id === 'depozit_chirie');
    p.setInvestitie([...linii.filter(l => !grupeCuOferta.has(l.grup)), ...oferte, ...restul]);
    const idC = 9001;
    const linieC: CheltuialaItem = { id: idC, nume: 'Consumabile sală (șervețele, detergenți, saci, ambalaje)', categorie: 'operational', valoare: total * CONSUMABILE_PE_LOC, tip: 'fix', origine: 'estimat', nota: `Estimare: ${CONSUMABILE_PE_LOC} lei pe loc pe lună, pentru ${total} locuri.` };
    p.setCheltuieli(p.cheltuieli.some(x => x.id === idC) ? p.cheltuieli.map(x => x.id === idC ? linieC : x) : [...p.cheltuieli, linieC]);
    p.setPersonal(p.echipaPentru(sala));
    setCfg({ ...c, completat: true });
    setAplicat(true);
  };

  return (
    <div>
      <div style={{ ...card, background: '#f0fdfa', borderColor: '#99f6e4' }}>
        <h2 style={{ margin: '0 0 6px', fontSize: '1.375rem' }}>Localul tău</h2>
        <p style={{ ...nota, margin: 0 }}>{tx("Răspunzi la câteva întrebări despre spațiu, iar platforma îți face lista de investiție (cu materiale și manoperă separat), echipa recomandată și consumabilele. Durează cam 5 minute. După aceea poți modifica orice rând în Planul financiar.")}</p>
      </div>

      <div style={card}>
        <Pas n={1} t="Ce fel de spațiu ai?" />
        <Alege<TipSpatiu> val={c.spatiu} on={v => set({ spatiu: v })} opt={[
          { v: 'nou', t: 'Construiesc o clădire nouă', d: 'Pornesc de la teren sau de la o clădire la roșu.' },
          { v: 'renovare_alt', t: 'Renovez un spațiu care a fost altceva', d: 'Fost magazin, birou sau apartament: trebuie împărțit pe zone.' },
          { v: 'renovare_restaurant', t: 'Renovez un fost restaurant', d: 'Instalațiile și zonele există, trebuie doar adaptate.' },
          { v: 'amenajat', t: 'Preiau un local gata amenajat', d: 'Cumpăr doar ce lipsește.' },
        ]} />
      </div>

      <div style={card}>
        <Pas n={2} t="Suprafața pe zone și capacitatea" d={`Suprafața totală: ${Math.round(p.suprafata)} mp. Am propus o împărțire obișnuită; schimbă după planul tău.`} />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
          <Num l="Sală" unit="mp" v={z.sala} on={v => set({ zone: { ...z, sala: v } })} />
          <Num l="Bucătărie" unit="mp" v={z.bucatarie} on={v => set({ zone: { ...z, bucatarie: v } })} />
          <Num l="Depozit" unit="mp" v={z.depozit} on={v => set({ zone: { ...z, depozit: v } })} />
          <Num l="Bar" unit="mp" v={z.bar} on={v => set({ zone: { ...z, bar: v } })} />
          <Num l="Toalete clienți" unit="mp" v={z.toalete} on={v => set({ zone: { ...z, toalete: v } })} />
          <Num l="Vestiar personal" unit="mp" v={z.personal} on={v => set({ zone: { ...z, personal: v } })} />
        </div>
        <button type="button" onClick={() => set({ zone: zoneImplicite(p.suprafata) })} style={{ marginTop: 8, border: 0, background: 'none', color: '#0f766e', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8125rem', padding: 0, minHeight: 0 }}>Refă împărțirea propusă</button>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginTop: 14 }}>
          <Num l="Locuri în sală" v={sala} on={v => { setAplicat(false); p.setCap({ ...p.cap, locuri: v }); }} />
          <Num l="Mese în sală" v={mese} on={v => { setAplicat(false); p.setCap({ ...p.cap, mese: v }); }} />
          <Num l="Rezervă vase" unit="%" v={p.cap.marja} on={v => { setAplicat(false); p.setCap({ ...p.cap, marja: Math.min(100, v) }); }} />
        </div>
        <DaNu l="Ai terasă?" val={p.terasaActiva} on={v => { setAplicat(false); p.setTerasa(v, v ? (p.locuriTerasa || 20) : p.locuriTerasa); }} />
        {p.terasaActiva && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10, marginBottom: 6 }}>
            <Num l="Locuri pe terasă" v={p.locuriTerasa} on={v => { setAplicat(false); p.setTerasa(true, v); }} />
          </div>
        )}
        {p.terasaActiva && <>
          <DaNu l="Vrei pergolă sau copertină?" val={c.terasa.pergola} on={v => set({ terasa: { ...c.terasa, pergola: v } })} />
          <DaNu l="Trebuie făcută pardoseala terasei?" val={c.terasa.pardoseala} on={v => set({ terasa: { ...c.terasa, pardoseala: v } })} />
        </>}
        <div style={{ marginTop: 10, background: '#f8fafc', borderRadius: 12, padding: '10px 12px', fontSize: '0.875rem', lineHeight: 1.6 }}>
          <strong>{total} locuri</strong> ({sala} în sală{terasa ? ` + ${terasa} pe terasă` : ''}), {mpPeLoc ? `${mpPeLoc.toFixed(1).replace('.', ',')} mp de sală pe loc` : ''}.
          Încap fizic cam <strong>{maxClienti} clienți pe zi</strong> (dacă fiecare loc se ocupă de circa {String(rot).replace('.', ',')} ori). Tu ai estimat {Math.round(p.clientiZi)}.
          {p.clientiZi > maxClienti && <span style={{ color: '#b91c1c' }}> Estimarea ta e peste ce încape localul.</span>}
        </div>
      </div>

      <div style={card}>
        <Pas n={3} t="Starea spațiului" d="Ce trebuie refăcut? Dacă nu știi, lasă „de refăcut”: e varianta prudentă." />
        {c.spatiu === 'nou' ? <p style={nota}>{tx("La o construcție nouă, toate instalațiile se fac de la zero.")}</p> : (
          ([['electrica', 'Instalația electrică'], ['apa', 'Apă și canalizare'], ['ventilatie', 'Ventilația bucătăriei'], ['clima', 'Aer condiționat în sală']] as [keyof LocalCfg['stare'], string][]).map(([k, t]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.9375rem' }}>{t}</span>
              <div style={{ display: 'flex', gap: 6 }}>
                {(['ok', 'refac'] as Stare[]).map(v => <button key={v} type="button" onClick={() => set({ stare: { ...c.stare, [k]: v } })} style={{ padding: '8px 12px', borderRadius: 10, border: `1px solid ${c.stare[k] === v ? '#0f766e' : '#d1d5db'}`, background: c.stare[k] === v ? '#0f766e' : '#fff', color: c.stare[k] === v ? '#fff' : '#374151', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>{v === 'ok' ? 'Există, e bună' : 'De refăcut'}</button>)}
              </div>
            </div>
          ))
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid #f1f5f9', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.9375rem' }}>Gaz</span>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {([['nu', 'Gătesc pe curent'], ['ok', 'Există'], ['refac', 'De făcut']] as [Stare | 'nu', string][]).map(([v, t]) => <button key={v} type="button" onClick={() => set({ stare: { ...c.stare, gaz: v } })} style={{ padding: '8px 12px', borderRadius: 10, border: `1px solid ${c.stare.gaz === v ? '#0f766e' : '#d1d5db'}`, background: c.stare.gaz === v ? '#0f766e' : '#fff', color: c.stare.gaz === v ? '#fff' : '#374151', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', minHeight: 0 }}>{t}</button>)}
          </div>
        </div>
        <DaNu l="Refaci fațada?" val={c.fatada} on={v => set({ fatada: v })} d="Tencuială, vopsea, vitrină" />
        <DaNu l="Pui firmă luminoasă?" val={c.firma} on={v => set({ firma: v })} />
      </div>

      <div style={card}>
        <Pas n={4} t="Proiectare și finisaje" />
        <DaNu l="Lucrezi cu un proiectant pentru fluxul bucătăriei?" val={c.proiectant} on={v => set({ proiectant: v })} d="De obicei e nevoie de el pentru avizele sanitare." />
        <DaNu l="Lucrezi cu un designer de interior?" val={c.designer} on={v => set({ designer: v })} />
        <div style={{ marginTop: 10 }}>
          <span style={lab}>Nivelul finisajelor</span>
          <Alege<Nivel> val={c.finisaje} on={v => set({ finisaje: v })} opt={[
            { v: 'economic', t: 'Economic', d: 'Materiale simple, curate' },
            { v: 'mediu', t: 'Mediu', d: 'Raport bun preț / aspect' },
            { v: 'premium', t: 'Premium', d: 'Materiale scumpe, design' },
          ]} />
        </div>
      </div>

      <div style={card}>
        <Pas n={5} t="Ce gătești" d="Echipamentele de bază (aragaz, cuptor, hotă, chiuvete, mașina de vase, frigidere) intră mereu. Bifează ce mai ai în meniu." />
        <DaNu l="Grătar / plită" val={c.meniu.gratar} on={v => set({ meniu: { ...c.meniu, gratar: v } })} />
        <DaNu l="Pizza" val={c.meniu.pizza} on={v => set({ meniu: { ...c.meniu, pizza: v } })} />
        <DaNu l="Prăjeli (cartofi, șnițele)" val={c.meniu.prajeli} on={v => set({ meniu: { ...c.meniu, prajeli: v } })} />
        <DaNu l="Deserturi și patiserie făcute pe loc" val={c.meniu.patiserie} on={v => set({ meniu: { ...c.meniu, patiserie: v } })} />
      </div>

      <div style={card}>
        <Pas n={6} t="Barul" />
        <span style={lab}>Cafea</span>
        <Alege<0 | 1 | 2> val={c.bar.cafea} on={v => set({ bar: { ...c.bar, cafea: v } })} opt={[
          { v: 0, t: 'Fără espressor' }, { v: 1, t: 'Espressor cu 1 grup', d: 'Puține cafele pe zi' }, { v: 2, t: 'Espressor cu 2 grupuri', d: 'Peste circa 100 de cafele pe zi' },
        ]} />
        <DaNu l="Cocktailuri" val={c.bar.cocktail} on={v => set({ bar: { ...c.bar, cocktail: v } })} />
        <DaNu l="Bere la draft" val={c.bar.draft} on={v => set({ bar: { ...c.bar, draft: v } })} />
      </div>

      <div style={card}>
        <Pas n={7} t="Fluxul tehnologic" d="Într-o bucătărie, marfa merge într-un singur sens: de la recepție la farfurie, iar ce e murdar nu se întâlnește cu ce e curat. Bifează zonele pe care le-ai prevăzut în plan." />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 8 }}>
          {ZONE_FLUX.map((f, i) => (
            <label key={f.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px', background: c.flux[f.id] ? '#f0fdf4' : '#fff', cursor: 'pointer' }}>
              <input type="checkbox" checked={!!c.flux[f.id]} onChange={e => set({ flux: { ...c.flux, [f.id]: e.target.checked } })} style={{ width: 20, height: 20, marginTop: 2, accentColor: '#0f766e' }} />
              <span><strong style={{ fontSize: '0.875rem' }}>{i + 1}. {f.t}</strong><br /><span style={{ fontSize: '0.75rem', color: '#4b5563' }}>{f.d}</span></span>
            </label>
          ))}
        </div>
        <p style={{ ...nota, margin: '10px 0 0' }}>Prevăzute: <strong>{fluxBifat} din {ZONE_FLUX.length}</strong>. Lista e orientativă; cerințele exacte le stabilesc proiectantul și instituțiile sanitare (DSP, DSVSA).</p>
        {avert.length > 0 && <div style={{ marginTop: 10, background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 12, padding: '10px 12px', fontSize: '0.8125rem', lineHeight: 1.5 }}>
          {avert.map(a => <div key={a}>• {a}</div>)}
        </div>}
      </div>

      <div style={{ ...card, borderColor: '#0f766e' }}>
        <Pas n={8} t="Investiția estimată" d="Așa arată lista generată din răspunsurile tale. Toate prețurile sunt estimări; cere oferte." />
        {pePe.map(({ g, t, n }) => (
          <details key={g.id} style={{ borderTop: '1px solid #f1f5f9', padding: '8px 0' }}>
            <summary style={{ cursor: 'pointer', display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: '0.9375rem' }}>
              <span>{g.nume} <span style={{ color: '#9ca3af', fontSize: '0.75rem' }}>({n})</span></span><strong style={{ whiteSpace: 'nowrap' }}>{lei(t)}</strong>
            </summary>
            <div style={{ marginTop: 6, fontSize: '0.8125rem' }}>
              {linii.filter(l => l.grup === g.id).map(l => (
                <div key={l.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '3px 0 3px 12px', color: '#374151' }}>
                  <span>{l.nume}</span><span style={{ whiteSpace: 'nowrap' }}>{l.cant} × {fmt(l.pu ?? 0)} = <strong>{fmt(l.valoare)}</strong></span>
                </div>
              ))}
            </div>
          </details>
        ))}
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #e5e7eb', padding: '8px 0', fontSize: '0.9375rem' }}>
          <span>Acte, sisteme, garanție chirie și ce ai adăugat tu (rămân neschimbate)</span><strong>{lei(totalPastrate)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '2px solid #0f766e', padding: '10px 0', fontWeight: 700, fontSize: '1.0625rem' }}>
          <span>Total investiție</span><span>{lei(totalGen + totalPastrate)}</span>
        </div>
        <div style={{ fontSize: '0.8125rem', color: '#374151', lineHeight: 1.6, marginBottom: 10 }}>
          Se mai aplică: consumabile de <strong>{lei(total * CONSUMABILE_PE_LOC)}</strong> pe lună la Cheltuieli și echipa recomandată la Personal ({p.echipaPentru(sala).reduce((a, x) => a + x.nr, 0)} persoane pentru {p.program.zile} zile × {p.program.ore} ore).
        </div>
        <button type="button" onClick={aplica} style={{ width: '100%', padding: '14px 16px', border: 0, borderRadius: 12, background: '#0f766e', color: '#fff', fontWeight: 700, fontSize: '1rem', cursor: 'pointer', fontFamily: 'inherit' }}>
          {aplicat ? '✓ Am pus totul în Planul financiar' : 'Pune totul în Planul financiar'}
        </button>
        {aplicat && <button type="button" onClick={() => p.mergiLa(7, 'investitie')} style={{ marginTop: 8, width: '100%', padding: '12px 16px', border: '1px solid #0f766e', borderRadius: 12, background: '#fff', color: '#0f766e', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Vezi lista în Investiție →</button>}
        <p style={{ ...nota, margin: '8px 0 0' }}>{tx("Butonul înlocuiește în Investiție rândurile pentru amenajare, echipamente, mobilier și veselă, plus lista de personal. Rândurile adăugate de tine, actele și sistemele rămân.")}</p>
      </div>

      <div style={card}>
        <Pas n={9} t="Misiuni: verifică pe teren" />
        <div style={{ display: 'grid', gap: 8 }}>
          {MISIUNI_INVESTITIE.map(m => (
            <label key={m.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px', background: c.misiuni[m.id] ? '#f0fdf4' : '#fff', cursor: 'pointer' }}>
              <input type="checkbox" checked={!!c.misiuni[m.id]} onChange={e => set({ misiuni: { ...c.misiuni, [m.id]: e.target.checked } })} style={{ width: 20, height: 20, marginTop: 2, accentColor: '#0f766e' }} />
              <span><strong style={{ fontSize: '0.9375rem' }}>{m.t}</strong><br /><span style={{ fontSize: '0.8125rem', color: '#4b5563' }}>{m.d}</span></span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
