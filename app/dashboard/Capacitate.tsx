'use client';

import React, { useState } from 'react';
import { fmt, CheltuialaItem } from './shared';
import type { LinieInvestitie, PostPersonal, Program } from '@/lib/financiar';

// Toate cantitatile si preturile de aici sunt estimari ale platformei (orientative).
export type Capacitate = { locuri: number | null; mese: number | null; marja: number };
export const CAPACITATE_IMPLICITA: Capacitate = { locuri: null, mese: null, marja: 30 };

type Art = { id: string; nume: string; per: 'loc' | 'masa' | 'locuri15' | 'locuri2'; x: number; pu: number; marja: boolean };
const VASE: Art[] = [
  { id: 'cap_farf_intinse', nume: 'Farfurii întinse', per: 'loc', x: 1, pu: 18, marja: true },
  { id: 'cap_farf_adanci', nume: 'Farfurii adânci / boluri supă', per: 'loc', x: 1, pu: 18, marja: true },
  { id: 'cap_farf_desert', nume: 'Farfurii desert', per: 'loc', x: 1, pu: 12, marja: true },
  { id: 'cap_tacamuri', nume: 'Tacâmuri (set: furculiță, cuțit, lingură, linguriță)', per: 'loc', x: 1, pu: 30, marja: true },
  { id: 'cap_pahare_apa', nume: 'Pahare apă / suc', per: 'loc', x: 1, pu: 10, marja: true },
  { id: 'cap_pahare_vin', nume: 'Pahare vin / bere', per: 'loc', x: 1, pu: 15, marja: true },
  { id: 'cap_cesti', nume: 'Cești cafea cu farfurioară', per: 'loc', x: 0.5, pu: 20, marja: true },
  { id: 'cap_masa_set', nume: 'Set pe masă (solniță, coș pâine, suport șervețele)', per: 'masa', x: 1, pu: 45, marja: false },
  { id: 'cap_textile', nume: 'Fețe de masă / naproane (2 pe masă)', per: 'masa', x: 2, pu: 40, marja: false },
  { id: 'cap_tavi', nume: 'Tăvi pentru ospătari', per: 'locuri15', x: 1, pu: 60, marja: false },
  { id: 'cap_meniuri', nume: 'Meniuri tipărite / suporturi', per: 'locuri2', x: 1, pu: 25, marja: false },
];
export function listaVase(total: number, meseTot: number, marja: number) {
  const fM = 1 + marja / 100;
  return VASE.map(a => {
    const baza = a.per === 'loc' ? total * a.x : a.per === 'masa' ? meseTot * a.x : a.per === 'locuri15' ? Math.ceil(total / 15) : Math.ceil(total / 2);
    return { id: a.id, nume: a.nume, n: Math.max(1, Math.ceil(baza * (a.marja ? fM : 1))), pu: a.pu };
  });
}
export const CONSUMABILE_PE_LOC = 25; // lei / loc / luna: servetele, detergenti, saci, ambalaje (estimare)
const MOBILIER_TERASA_PE_LOC = 200; // lei / loc: scaun + parte din masa de terasa (estimare)

const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 10, fontSize: '1rem', boxSizing: 'border-box', background: '#fff' };
const lab: React.CSSProperties = { fontSize: '0.8125rem', color: '#374151', display: 'block', marginBottom: 4 };
function Num({ l, v, on, sub }: { l: string; v: number; on: (n: number) => void; sub?: string }) {
  return (
    <label style={{ display: 'block' }}>
      <span style={lab}>{l}</span>
      <input type="number" min={0} inputMode="numeric" value={v} onChange={e => on(Math.max(0, Math.round(Number(e.target.value) || 0)))} style={inp} />
      {sub && <span style={{ fontSize: '0.6875rem', color: '#6b7280' }}>{sub}</span>}
    </label>
  );
}

export function CapacitateCard(p: {
  suprafata: number; locuriImplicit: number; cap: Capacitate; setCap: (c: Capacitate) => void;
  locuriTerasa: number; setLocuriTerasa: (n: number) => void; program: Program;
  investitie: LinieInvestitie[]; setInvestitie: (i: LinieInvestitie[]) => void;
  cheltuieli: CheltuialaItem[]; setCheltuieli: (c: CheltuialaItem[]) => void;
  echipaPentru: (locuri: number) => PostPersonal[]; setPersonal: (p: PostPersonal[]) => void;
}) {
  const [aplicat, setAplicat] = useState(false);
  const sala = p.cap.locuri ?? p.locuriImplicit;
  const mese = p.cap.mese ?? Math.max(1, Math.round(sala / 3));
  const terasa = Math.max(0, p.locuriTerasa);
  const meseTerasa = Math.ceil(terasa / 4);
  const total = sala + terasa;
  const fM = 1 + p.cap.marja / 100;
  const cant = (a: Art) => {
    const baza = a.per === 'loc' ? total * a.x : a.per === 'masa' ? (mese + meseTerasa) * a.x : a.per === 'locuri15' ? Math.ceil(total / 15) : Math.ceil(total / 2);
    return Math.max(1, Math.ceil(baza * (a.marja ? fM : 1)));
  };
  const linii = VASE.map(a => ({ a, n: cant(a), tot: cant(a) * a.pu }));
  const totVase = linii.reduce((s, x) => s + x.tot, 0);
  const consumabile = total * CONSUMABILE_PE_LOC;
  const echipa = p.echipaPentru(sala).filter(x => x.nr > 0);
  const nrEchipa = echipa.reduce((s, x) => s + x.nr, 0);
  const ospTerasa = terasa > 0 ? Math.ceil(terasa / 20) : 0;
  const set = (c: Partial<Capacitate>) => { setAplicat(false); p.setCap({ ...p.cap, ...c }); };

  const aplica = () => {
    // Vase: inlocuiesc linia generala si liniile generate anterior
    const inv = p.investitie.filter(l => l.id !== 'i_vesela' && !String(l.id).startsWith('cap_'))
      .map(l => l.id === 'i_scaune' ? { ...l, cant: sala, valoare: Math.round(sala * (l.pu ?? 0)) }
        : l.id === 'i_mese' ? { ...l, cant: mese, valoare: Math.round(mese * (l.pu ?? 0)) } : l);
    const noi: LinieInvestitie[] = linii.map(({ a, n }) => ({
      id: a.id, grup: 'vesela', nume: a.nume, cant: n, pu: a.pu, unitate: 'buc', valoare: n * a.pu, origine: 'estimat',
      nota: a.marja ? `Pentru ${total} locuri, plus ${p.cap.marja}% rezervă (spargeri, rotație la spălat). Preț estimat.` : 'Calculat după numărul de mese și locuri. Preț estimat.',
    }));
    if (terasa > 0) noi.push({ id: 'cap_mob_terasa', grup: 'mobilier', nume: 'Mobilier terasă (scaune și mese)', cant: terasa, pu: MOBILIER_TERASA_PE_LOC, unitate: 'loc', valoare: terasa * MOBILIER_TERASA_PE_LOC, origine: 'estimat', nota: 'Estimare pe loc de terasă; umbrelele și pergola nu sunt incluse.' });
    p.setInvestitie([...inv, ...noi]);
    // Consumabile de sala
    const idC = 9001;
    const linieC: CheltuialaItem = { id: idC, nume: 'Consumabile sală (șervețele, detergenți, saci, ambalaje)', categorie: 'operational', valoare: consumabile, tip: 'fix', origine: 'estimat', nota: `Estimare: ${CONSUMABILE_PE_LOC} lei pe loc pe lună, pentru ${total} locuri.` };
    p.setCheltuieli(p.cheltuieli.some(c => c.id === idC) ? p.cheltuieli.map(c => c.id === idC ? linieC : c) : [...p.cheltuieli, linieC]);
    p.setPersonal(p.echipaPentru(sala));
    setAplicat(true);
  };

  const box: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12, padding: '12px 14px' };

  return (
    <div style={{ border: '1px solid #99f6e4', background: '#f0fdfa', borderRadius: 16, padding: 16, marginBottom: 20 }}>
      <h3 style={{ margin: '0 0 4px', fontSize: '1.0625rem' }}>Capacitatea localului</h3>
      <p style={{ fontSize: '0.8125rem', color: '#4b5563', margin: '0 0 12px', lineHeight: 1.5 }}>
        Din câte locuri și mese ai, calculăm vasele și tacâmurile de cumpărat, consumabilele lunare și echipa recomandată pentru programul tău. Verifică cifrele, apoi apasă „Aplică”.
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
        <div><span style={lab}>Suprafață</span><div style={{ ...inp, background: '#f8fafc', color: '#374151' }}>{Math.round(p.suprafata)} mp</div><span style={{ fontSize: '0.6875rem', color: '#6b7280' }}>din datele de început</span></div>
        <Num l="Locuri în sală" v={sala} on={n => set({ locuri: n })} sub={p.cap.locuri == null ? 'estimat din suprafață' : `≈ ${(p.suprafata / Math.max(1, sala)).toFixed(1).replace('.', ',')} mp pe loc`} />
        <Num l="Mese în sală" v={mese} on={n => set({ mese: n })} sub={`≈ ${(sala / Math.max(1, mese)).toFixed(1).replace('.', ',')} locuri la masă`} />
        <Num l="Locuri pe terasă" v={terasa} on={n => { setAplicat(false); p.setLocuriTerasa(n); }} sub={terasa > 0 ? `≈ ${meseTerasa} mese` : '0 = fără terasă'} />
        <Num l="Rezervă vase (%)" v={p.cap.marja} on={n => set({ marja: Math.min(100, n) })} sub="pentru spargeri și spălat" />
      </div>

      <div style={{ ...box, marginTop: 12, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, fontSize: '0.9375rem' }}>
        <span>Total locuri: <strong>{total}</strong> <span style={{ color: '#6b7280' }}>({sala} în sală{terasa > 0 ? ` + ${terasa} pe terasă` : ''})</span></span>
        <span>Mese: <strong>{mese + meseTerasa}</strong></span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 10, marginTop: 10 }}>
        <details style={box}>
          <summary style={{ cursor: 'pointer', fontWeight: 600 }}>Vase, tacâmuri și diverse: <span style={{ color: '#0f766e' }}>{fmt(totVase)} lei</span></summary>
          <div style={{ marginTop: 8, fontSize: '0.8125rem' }}>
            {linii.map(({ a, n, tot }) => (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '4px 0', borderTop: '1px solid #f1f5f9' }}>
                <span>{a.nume}</span><span style={{ whiteSpace: 'nowrap', color: '#374151' }}>{n} × {a.pu} = <strong>{fmt(tot)}</strong></span>
              </div>
            ))}
            {terasa > 0 && <div style={{ padding: '4px 0', borderTop: '1px solid #f1f5f9' }}>+ Mobilier terasă: <strong>{fmt(terasa * MOBILIER_TERASA_PE_LOC)} lei</strong></div>}
          </div>
        </details>
        <div style={box}>
          <div style={{ fontWeight: 600 }}>Consumabile pe lună: <span style={{ color: '#0f766e' }}>{fmt(consumabile)} lei</span></div>
          <div style={{ fontSize: '0.8125rem', color: '#4b5563', marginTop: 4 }}>Șervețele, detergenți, saci, ambalaje: aproximativ {CONSUMABILE_PE_LOC} lei pe loc pe lună.</div>
        </div>
        <div style={box}>
          <div style={{ fontWeight: 600 }}>Echipa recomandată: <span style={{ color: '#0f766e' }}>{nrEchipa} persoane</span></div>
          <div style={{ fontSize: '0.8125rem', color: '#4b5563', marginTop: 4, lineHeight: 1.5 }}>
            Pentru {p.program.zile} zile × {p.program.ore} ore: {echipa.map(x => `${x.nr} ${x.nume.toLowerCase()}`).join(', ')}.
            {ospTerasa > 0 && <> În lunile cu terasă mai ai nevoie de circa <strong>{ospTerasa} ospătar{ospTerasa > 1 ? 'i' : ''} sezonier{ospTerasa > 1 ? 'i' : ''}</strong>.</>}
          </div>
        </div>
      </div>

      <button type="button" onClick={aplica}
        style={{ marginTop: 14, width: '100%', padding: '12px 16px', border: 0, borderRadius: 12, background: '#0f766e', color: '#fff', fontWeight: 600, fontSize: '0.9375rem', cursor: 'pointer', fontFamily: 'inherit' }}>
        {aplicat ? '✓ Aplicat: vasele sunt în Investiție, consumabilele în Cheltuieli, echipa mai jos' : 'Aplică: pune vasele în Investiție, consumabilele în Cheltuieli și echipa recomandată'}
      </button>
      <p style={{ fontSize: '0.75rem', color: '#6b7280', margin: '8px 0 0', lineHeight: 1.5 }}>
        Cantitățile și prețurile sunt estimări orientative ale platformei, nu oferte. Butonul înlocuiește lista de vase și lista de personal de mai jos; poți modifica apoi orice rând.
      </p>
    </div>
  );
}
