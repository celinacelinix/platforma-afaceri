/** @jsxImportSource @/lib/jsx */
'use client';

import React from 'react';
import type { PostPersonal } from '@/lib/financiar';
import { ZONE_PERSONAL } from '@/lib/financiar';

export type InfoPlan = {
  firma: { denumire: string; forma: string; caen: string; sediu: string; asociati: string; capital: string; dataInfiintare: string };
  fondatori: string;
  misiune: string;
  obiective: string;
  piata: string;
  tendinte: string;
  instruire: string;
  swot: { s: string; w: string; o: string; t: string };
};

export const INFO_IMPLICIT: InfoPlan = {
  firma: { denumire: '', forma: 'SRL', caen: '5610 – Restaurante', sediu: '', asociati: '', capital: '', dataInfiintare: '' },
  fondatori: '', misiune: '', obiective: '', piata: '', tendinte: '', instruire: '',
  swot: { s: '', w: '', o: '', t: '' },
};

export function normalizeazaInfo(x?: Partial<InfoPlan> | null): InfoPlan {
  return {
    ...INFO_IMPLICIT, ...(x ?? {}),
    firma: { ...INFO_IMPLICIT.firma, ...(x?.firma ?? {}) },
    swot: { ...INFO_IMPLICIT.swot, ...(x?.swot ?? {}) },
  };
}

const card: React.CSSProperties = { background: '#fff', border: '1px solid #e5e7eb', borderRadius: 16, padding: 18, marginBottom: 18 };
const lab: React.CSSProperties = { fontSize: '0.8125rem', color: '#374151', display: 'block', marginBottom: 4, fontWeight: 500 };
const inp: React.CSSProperties = { width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: 10, fontSize: '1rem', boxSizing: 'border-box', fontFamily: 'inherit', background: '#fff' };
const help: React.CSSProperties = { fontSize: '0.75rem', color: '#6b7280', marginTop: 3, display: 'block' };

function Txt({ l, v, on, ph, h }: { l: string; v: string; on: (s: string) => void; ph?: string; h?: string }) {
  return <label style={{ display: 'block' }}><span style={lab}>{l}</span><input value={v} placeholder={ph} onChange={e => on(e.target.value)} style={inp} />{h && <span style={help}>{h}</span>}</label>;
}
function Arie({ l, v, on, ph, h, rows }: { l: string; v: string; on: (s: string) => void; ph?: string; h?: string; rows?: number }) {
  return <label style={{ display: 'block' }}><span style={lab}>{l}</span><textarea value={v} placeholder={ph} rows={rows ?? 3} onChange={e => on(e.target.value)} style={{ ...inp, resize: 'vertical', lineHeight: 1.5 }} />{h && <span style={help}>{h}</span>}</label>;
}
const Titlu = ({ t, d }: { t: string; d: string }) => (
  <>
    <h3 style={{ margin: '0 0 4px', fontSize: '1.0625rem' }}>{t}</h3>
    <p style={{ margin: '0 0 14px', fontSize: '0.8125rem', color: '#4b5563', lineHeight: 1.5 }}>{d}</p>
  </>
);

type P = { info: InfoPlan; setInfo: (i: InfoPlan) => void; rest?: boolean };

// Codul 5610 este doar pentru restaurant; la celelalte domenii câmpul pornește gol.
export const infoPentru = (i: InfoPlan, rest: boolean): InfoPlan =>
  !rest && i.firma.caen === INFO_IMPLICIT.firma.caen ? { ...i, firma: { ...i.firma, caen: '' } } : i;

export function FirmaCard({ info, setInfo, rest }: P) {
  const f = info.firma;
  const setF = (k: keyof InfoPlan['firma'], v: string) => setInfo({ ...info, firma: { ...f, [k]: v } });
  return (
    <div style={card}>
      <Titlu t="Firma și fondatorii" d="Băncile și programele de finanțare cer aceste date la începutul planului. Dacă firma nu e încă înființată, scrie ce plănuiești." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
        <Txt l="Denumirea firmei" v={f.denumire} on={v => setF('denumire', v)} ph={rest ? 'ex. Bistro Verde SRL' : 'ex. Exemplu Serv SRL'} h="Poate fi și cea pe care o vei rezerva." />
        <label style={{ display: 'block' }}><span style={lab}>Forma juridică</span>
          <select value={f.forma} onChange={e => setF('forma', e.target.value)} style={inp}>
            {['SRL', 'SRL-D / microîntreprindere', 'PFA', 'Întreprindere individuală', 'Încă nu știu'].map(x => <option key={x}>{x}</option>)}
          </select><span style={help}>De obicei SRL. Verifică cu un contabil.</span></label>
        <Txt l="Cod CAEN principal" v={f.caen} on={v => setF('caen', v)} ph={rest ? '5610 – Restaurante' : 'ex. codul de pe certificatul de înregistrare'} h="Verifică codul la ONRC sau cu un contabil." />
        <Txt l="Sediul (adresa)" v={f.sediu} on={v => setF('sediu', v)} ph="strada, număr, localitate" />
        <Txt l="Asociați (nume și procent)" v={f.asociati} on={v => setF('asociati', v)} ph="ex. Ana Pop 60%, Ion Pop 40%" />
        <Txt l="Capital social (lei)" v={f.capital} on={v => setF('capital', v)} ph="ex. 500" />
        <Txt l="Data înființării" v={f.dataInfiintare} on={v => setF('dataInfiintare', v)} ph="ex. martie 2027 sau „în curs”" />
      </div>
      <div style={{ display: 'grid', gap: 12, marginTop: 12 }}>
        <Arie l="Cine sunt fondatorii" v={info.fondatori} on={v => setInfo({ ...info, fondatori: v })} rows={4}
          ph={rest ? 'ex. Ana Pop, 34 de ani, 8 ani bucătar în restaurante din Cluj, curs de management HoReCa. Se ocupă de bucătărie și furnizori.' : 'ex. Ana Pop, 34 de ani, 8 ani de lucru în domeniu, curs de administrare a afacerii. Se ocupă de clienți și de furnizori.'}
          h="Pentru fiecare: pregătire, experiență, ce rol are în firmă. Scrie simplu, ca într-un CV scurt." />
        <Arie l="Misiunea (o frază)" v={info.misiune} on={v => setInfo({ ...info, misiune: v })} rows={2}
          ph={rest ? 'ex. Să oferim mâncare gătită zilnic, din ingrediente locale, la prețuri accesibile pentru cei care lucrează în zonă.' : 'ex. Să oferim clienților din zonă servicii bune, la timp și la prețuri clare.'} />
        <Arie l="Obiective măsurabile pentru primii 3 ani" v={info.obiective} on={v => setInfo({ ...info, obiective: v })} rows={3}
          ph={'ex. Anul 1: 80 de clienți pe zi după 6 luni.\nAnul 2: profit lunar de peste 10.000 lei.\nAnul 3: al doilea punct de vânzare.'}
          h="Cifre și termene clare. Le poți lua din Planul financiar." />
      </div>
    </div>
  );
}

export function PiataCard({ info, setInfo, rest = true }: P) {
  return (
    <div style={card}>
      <Titlu t="Piața, pe scurt" d="Câteva fraze despre piața în care intri. Ajută dacă pui o sursă (INS, presă, asociații HoReCa) și anul datelor." />
      <div style={{ display: 'grid', gap: 12 }}>
        <Arie l="Cât de mare e piața și cine sunt clienții în zonă" v={info.piata} on={v => setInfo({ ...info, piata: v })}
          ph="ex. În cartier locuiesc circa 20.000 de persoane și sunt 3 clădiri de birouri cu aproximativ 1.500 de angajați." />
        <Arie l="Tendințe care te ajută sau te încurcă" v={info.tendinte} on={v => setInfo({ ...info, tendinte: v })}
          ph={rest ? 'ex. Cresc comenzile prin aplicații de livrare; clienții caută meniuri zilnice la preț fix.' : 'ex. Clienții compară prețurile online înainte să cumpere; cresc costurile cu energia.'} />
      </div>
    </div>
  );
}

function sugestiiSwot(rez: Record<string, unknown>, pctPersonal: number, foodCost: number, rest: boolean) {
  const s: string[] = [], w: string[] = [], o: string[] = [], t: string[] = [];
  const prag = rez.pragRupere as number | null;
  const czf = Number(rez.clientiZiFinal) || 0;
  const marja = prag && czf ? ((czf - prag) / czf) * 100 : null;
  if (marja != null && marja > 20) s.push(`Marjă de siguranță bună: poți pierde ${Math.round(marja)}% din clienți până la prag.`);
  if (rest && foodCost > 0 && foodCost < 30) s.push(`Cost al mărfii sub 30% din preț (${Math.round(foodCost)}%).`);
  if (rest && pctPersonal > 35) w.push(`Personalul costă ${Math.round(pctPersonal)}% din venit, peste reperul general de 25–32%.`);
  if (marja != null && marja < 15) w.push('Puțini clienți peste pragul de rentabilitate: o lună slabă duce repede pe pierdere.');
  if (Number(rez.cashMinim) < 0) w.push('Bugetul propriu nu acoperă primele luni: e nevoie de finanțare suplimentară.');
  o.push(rest ? 'Livrări prin aplicații pentru clienți în plus.' : 'Vânzare sau programare online pentru clienți în plus.');
  o.push(rest ? 'Evenimente private și meniuri pentru firme din zonă.' : 'Colaborări cu firme și instituții din zonă.');
  t.push('Creșterea prețurilor la energie și materii prime.');
  t.push(rest ? 'Apariția unui concurent nou în apropiere.' : 'Apariția unui concurent nou.');
  t.push('Modificări ale taxelor (TVA, impozite) sau ale salariului minim.');
  return { s, w, o, t };
}

export function SwotCard({ info, setInfo, rez, pctPersonal, foodCost, rest = true }: P & { rez: Record<string, unknown>; pctPersonal: number; foodCost: number }) {
  const sug = sugestiiSwot(rez, pctPersonal, foodCost, rest);
  const cel: [keyof InfoPlan['swot'], string, string, string][] = [
    ['s', 'Puncte tari', 'Ce faci mai bine decât alții (din interiorul afacerii)', '#f0fdf4'],
    ['w', 'Puncte slabe', 'Unde ești vulnerabil (din interior)', '#fef2f2'],
    ['o', 'Oportunități', 'Ce te poate ajuta din exterior', '#eff6ff'],
    ['t', 'Amenințări', 'Ce te poate încurca din exterior', '#fffbeb'],
  ];
  const adauga = (k: keyof InfoPlan['swot'], x: string) => {
    const v = info.swot[k];
    if (v.includes(x)) return;
    setInfo({ ...info, swot: { ...info.swot, [k]: (v ? v.trimEnd() + '\n' : '') + x } });
  };
  return (
    <div style={card}>
      <Titlu t="Analiza SWOT" d="Un tabel cerut aproape în orice plan de afaceri. Scrie câte un punct pe rând. Unele sugestii vin din cifrele tale; apasă pe ele ca să le adaugi." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
        {cel.map(([k, t, d, bg]) => (
          <div key={k} style={{ background: bg, borderRadius: 12, padding: 12 }}>
            <div style={{ fontWeight: 700 }}>{t}</div>
            <div style={{ fontSize: '0.75rem', color: '#4b5563', marginBottom: 6 }}>{d}</div>
            <textarea rows={4} value={info.swot[k]} onChange={e => setInfo({ ...info, swot: { ...info.swot, [k]: e.target.value } })}
              style={{ ...inp, resize: 'vertical', fontSize: '0.9375rem', lineHeight: 1.5 }} aria-label={t} />
            {sug[k].filter(x => !info.swot[k].includes(x)).map(x => (
              <button key={x} type="button" onClick={() => adauga(k, x)}
                style={{ display: 'block', textAlign: 'left', width: '100%', marginTop: 6, border: '1px dashed #94a3b8', background: 'rgba(255,255,255,.7)', borderRadius: 8, padding: '6px 8px', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit', color: '#334155' }}>
                + {x}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function OrganigramaCard({ info, setInfo, rest = true, personal }: P & { personal: PostPersonal[] }) {
  const zone = Object.entries(ZONE_PERSONAL);
  const pe = (z: string) => personal.filter(p => p.zona === z && p.nr > 0);
  const alte = personal.filter(p => (!p.zona || !ZONE_PERSONAL[p.zona]) && p.nr > 0);
  return (
    <div style={card}>
      <Titlu t="Organigrama și instruirea echipei" d="Organigrama se face singură din lista de personal din Planul financiar (pasul 2). Aici scrii cum îi pregătești pe angajați." />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 12 }}>
        {[...zone.map(([z, n]) => [n, pe(z)] as const), ['Alte posturi', alte] as const].filter(([, l]) => l.length > 0).map(([n, l]) => (
          <div key={n} style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: '10px 12px' }}>
            <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#0f766e', marginBottom: 4 }}>{n}</div>
            {l.map(p => <div key={p.id} style={{ fontSize: '0.8125rem' }}>{p.nr} × {p.nume}</div>)}
          </div>
        ))}
      </div>
      <Arie l="Planul de instruire" v={info.instruire} on={v => setInfo({ ...info, instruire: v })} rows={3}
        ph={rest ? 'ex. O săptămână de instruire înainte de deschidere: rețete și porții, igienă (HACCP), servire și casa de marcat. Lunar, o ședință de 2 ore cu toată echipa.' : 'ex. O săptămână de instruire înainte de pornire: pașii de lucru, protecția muncii și discuția cu clienții. Lunar, o ședință de 2 ore cu toată echipa.'} />
    </div>
  );
}
