// Modele pentru Spălătorie auto și Construcții / renovări.
// Se traduc în intrările motorului: unități pe zi × preț mediu, cost pe unitate, cheltuieli, personal, investiție.
// TOATE valorile implicite sunt estimări orientative ale platformei, nu surse verificate.
import { cuInv, cuEchipa } from './continut';
import type { LinieInvestitie, PostPersonal } from './financiar';
import type { Nivel3, TipCladire } from './modeleDomenii';

type L = Omit<LinieInvestitie, 'valoare'>;
const fin = (lst: L[]) => lst.filter(l => (l.cant ?? 0) > 0 && (l.pu ?? 0) > 0).map(l => ({ ...l, valoare: Math.round((l.cant ?? 1) * (l.pu ?? 0)) })) as LinieInvestitie[];
const mk = (out: L[]) => (id: string, grup: string, nume: string, cant: number, pu: number, nota: string, unitate = 'buc') =>
  out.push({ id: 'g_' + id, grup, nume, cant: Math.round(cant * 10) / 10, pu: Math.round(pu), unitate, origine: 'estimat', nota });

// ---------------- SPĂLĂTORIE AUTO ----------------
export type TipSpalatorie = 'self' | 'personal' | 'mixt';
export type ServiciuSp = { id: string; nume: string; pret: number; durata: number; cost: number; pondere: number; tip: 'self' | 'personal' };
export type ModelSpalatorie = {
  tip: TipSpalatorie;
  boxeSelf: number; boxePersonal: number; aspiratoare: number;
  servicii: ServiciuSp[];
  ocupare: number;               // % din timpul boxelor ocupat
  reciclareApa: boolean; teren: 'propriu' | 'inchiriat'; cladire: TipCladire; nivel: Nivel3;
  misiuni: Record<string, boolean>;
};
export const SPALATORIE_IMPLICIT: ModelSpalatorie = {
  tip: 'mixt', boxeSelf: 4, boxePersonal: 2, aspiratoare: 2,
  servicii: [
    { id: 'ss', nume: 'Self-service (un ciclu de 10 minute)', pret: 15, durata: 10, cost: 3, pondere: 100, tip: 'self' },
    { id: 'ext', nume: 'Spălare exterior', pret: 40, durata: 20, cost: 6, pondere: 40, tip: 'personal' },
    { id: 'compl', nume: 'Spălare completă (exterior + interior)', pret: 80, durata: 45, cost: 10, pondere: 45, tip: 'personal' },
    { id: 'det', nume: 'Detailing / curățare tapițerie', pret: 350, durata: 180, cost: 40, pondere: 15, tip: 'personal' },
  ],  ocupare: 35, reciclareApa: true, teren: 'inchiriat', cladire: 'nou', nivel: 1, misiuni: {},
};

export function spalatorieCalc(m: ModelSpalatorie, oreZi: number) {
  const pe: { s: ServiciuSp; nr: number }[] = [];
  let total = 0, max = 0;
  for (const [tip, boxe] of [['self', m.tip === 'personal' ? 0 : m.boxeSelf], ['personal', m.tip === 'self' ? 0 : m.boxePersonal]] as const) {
    if (boxe <= 0) continue;
    const s = m.servicii.filter(x => x.tip === tip && x.pondere > 0);
    const sp = s.reduce((a, x) => a + x.pondere, 0) || 1;
    const dur = s.reduce((a, x) => a + x.durata * (x.pondere / sp), 0) || 20;
    const maxT = (boxe * oreZi * 60) / dur;
    const nrT = maxT * (m.ocupare / 100);
    max += maxT; total += nrT;
    for (const x of s) pe.push({ s: x, nr: nrT * (x.pondere / sp) });
  }
  return { spalari: Math.round(total * 10) / 10, max: Math.round(max), pe };
}
export function spalatorieMeniu(m: ModelSpalatorie, oreZi: number) {
  const { pe, spalari } = spalatorieCalc(m, oreZi);
  const t = spalari || 1;
  return pe.map((x, i) => ({ id: 970 + i, nume: x.s.nume, pret: x.s.pret, cost: x.s.cost, mix_pct: Math.round((x.nr / t) * 1000) / 10 }));
}
export function spalatoriePersonal(m: ModelSpalatorie, program: { zile: number; ore: number }): PostPersonal[] {
  const schimburi = program.ore > 10 ? 2 : 1;
  const p: PostPersonal[] = [{ id: 'sp_admin', nume: 'Administrator / casier', nr: schimburi, brut: 4500, origine: 'estimat', zona: 'conducere', nota: 'Unul pe tură; poate fi proprietarul.' }];
  if (m.tip !== 'self') p.push({ id: 'sp_spalator', nume: 'Spălător auto', nr: Math.max(1, m.boxePersonal * schimburi), brut: 4325, origine: 'estimat', zona: 'ajutor', nota: 'Câte unul pe boxă cu personal, pe fiecare tură.' });
  if (m.servicii.some(s => s.id === 'det' && s.pondere > 0) && m.tip !== 'self') p.push({ id: 'sp_detailer', nume: 'Detailer', nr: 1, brut: 5500, origine: 'estimat', zona: 'ajutor' });
  if (m.tip !== 'personal') p.push({ id: 'sp_tehnic', nume: 'Întreținere echipamente (part-time)', nr: 1, brut: 4325, origine: 'estimat', zona: 'ajutor', nota: 'Pompele și dozatoarele cer verificare zilnică.' });
  return cuEchipa(p);
}
export const GRUPURI_SPALATORIE = [
  { id: 'proiectare', nume: 'Proiectare, avize și autorizații de mediu', reperLei: null },
  { id: 'constructie', nume: 'Teren, platformă și construcții', reperLei: null },
  { id: 'apa', nume: 'Apă, canalizare, separare și reciclare', reperLei: null },
  { id: 'echipamente', nume: 'Echipamente de spălare', reperLei: null },
  { id: 'exterior', nume: 'Firmă, iluminat, pază', reperLei: null },
  { id: 'consumabile', nume: 'Chimicale și consumabile inițiale', reperLei: null },
  { id: 'sisteme', nume: 'Sisteme, acte și lansare', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

export function devizSpalatorie(m: ModelSpalatorie): LinieInvestitie[] {
  const out: L[] = []; const add = mk(out);
  const pick = (a: [number, number, number]) => a[m.nivel];
  const boxe = (m.tip === 'personal' ? 0 : m.boxeSelf) + (m.tip === 'self' ? 0 : m.boxePersonal);
  add('proiect', 'proiectare', 'Proiect (arhitectură, instalații, rețea de apă)', 1, 15000 + boxe * 2000, 'Estimare; cere oferte.');
  add('mediu', 'proiectare', 'Avize și autorizație de mediu, gospodărirea apelor', 1, 8000, 'Spălătoriile au de obicei nevoie de aviz de mediu și de gospodărire a apelor; verifică la agenția de mediu.');
  add('ac', 'proiectare', 'Certificat de urbanism, autorizație de construire, taxe', 1, 6000, 'Depind de valoarea lucrărilor și de primărie.');
  if (m.cladire !== 'amenajat') {
    add('platforma', 'constructie', 'Platformă betonată cu pantă și rigole', boxe * 35 + 150, 250, 'Pe mp; include zona de așteptare și aspiratoare.', 'mp');
    add('structura', 'constructie', 'Structură boxe (stâlpi, acoperiș, pereți despărțitori)', boxe, pick([18000, 26000, 40000]), 'Pe boxă.', 'boxă');
    add('birou', 'constructie', 'Container sau clădire mică pentru birou și tehnică', 1, pick([25000, 40000, 70000]), 'Aici stau pompele, boilerul și casa.');
    add('racorduri', 'constructie', 'Racorduri la apă, canal și curent', 1, 30000, 'Puterea electrică și debitul de apă contează mult; cere avizele furnizorilor.');
  }
  add('separator', 'apa', 'Separator de hidrocarburi și decantor de nămol', 1, 25000, 'Apa cu ulei și noroi nu se varsă direct la canal.');
  if (m.reciclareApa) add('reciclare', 'apa', 'Stație de reciclare a apei', 1, 60000, 'Scade consumul de apă; unele autorizații o cer.');
  add('osmoza', 'apa', 'Dedurizare și osmoză (clătire fără pete)', 1, 18000, 'Estimare.');
  add('boiler', 'apa', 'Apă caldă (centrală sau pompă de căldură)', 1, 15000, 'Iarna, fără apă caldă nu se poate spăla.');
  if (m.tip !== 'personal') {
    add('statie_self', 'echipamente', 'Echipament self-service pe boxă (pompă înaltă presiune, dozare, lance, perie)', m.boxeSelf, 45000, 'Cel mai mare cost; cere oferte de la 2 producători.', 'boxă');
    add('plata', 'echipamente', 'Terminal de plată pe boxă (card, monede, aplicație)', m.boxeSelf, 7000, 'Estimare.', 'boxă');
    add('schimb', 'echipamente', 'Automat de schimb monede / jetoane', 1, 12000, 'Dacă accepți monede.');
  }
  if (m.tip !== 'self') {
    add('presiune', 'echipamente', 'Aparate de spălat cu presiune profesionale', m.boxePersonal, 9000, 'Pe boxă cu personal.', 'boxă');
    add('spuma', 'echipamente', 'Generator de spumă activă', m.boxePersonal, 3500, 'Estimare.', 'boxă');
    add('aspirator_prof', 'echipamente', 'Aspirator profesional umed-uscat și injecție-extracție', m.boxePersonal, 3500, 'Pentru interior.', 'boxă');
    add('compresor', 'echipamente', 'Compresor de aer', 1, 4500, 'Estimare.');
  }
  add('aspiratoare', 'echipamente', 'Aspiratoare cu plată pentru clienți', m.aspiratoare, 14000, 'Estimare.');
  add('firma', 'exterior', 'Totem / firmă luminoasă și semnalizare de acces', 1, pick([8000, 15000, 30000]), 'Poate cere aviz de la primărie.');
  add('iluminat', 'exterior', 'Iluminat exterior și camere video', 1, pick([7000, 12000, 20000]), 'Spălătoriile non-stop au nevoie de lumină și supraveghere.');
  add('chimicale', 'consumabile', 'Stoc inițial de șampoane, ceară, spumă, soluții', 1, 6000 + boxe * 800, 'Estimare.');
  add('microfibre', 'consumabile', 'Lavete, microfibre, perii, găleți', 1, 2500, 'Estimare.');
  add('casa', 'sisteme', 'Casă de marcat și program de gestiune', 1, 3000, 'Estimare.');
  add('srl', 'sisteme', 'Înființare firmă, acte și consultanță', 1, 1500, 'Estimare.');
  add('lansare', 'sisteme', 'Marketing de lansare (inclusiv hărți online, reduceri la deschidere)', 1, 5000, 'Estimare.');
  return cuInv(fin(out));
}

// ---------------- CONSTRUCȚII / RENOVĂRI ----------------
export type Lucrare = { id: string; nume: string; valoare: number; zile: number; materialePct: number; pondere: number };
export type ModelConstructii = {
  echipe: number; oameniEchipa: number;
  lucrari: Lucrare[];
  ocupare: number;                 // % din zilele echipelor ocupate cu lucrări vândute
  materialeIncluse: boolean;       // cumperi tu materialele și le refacturezi
  subcontractPct: number;          // % din încasări dat subcontractorilor
  salariuMuncitor: number;
  autoutilitare: number; depozit: boolean; birou: boolean;
  misiuni: Record<string, boolean>;
};
export const CONSTRUCTII_IMPLICIT: ModelConstructii = {
  echipe: 2, oameniEchipa: 2,
  lucrari: [
    { id: 'baie', nume: 'Renovare baie', valoare: 22000, zile: 8, materialePct: 40, pondere: 35 },
    { id: 'apartament', nume: 'Renovare apartament 2 camere', valoare: 75000, zile: 25, materialePct: 40, pondere: 25 },
    { id: 'finisaje', nume: 'Finisaje (glet, vopsea, parchet)', valoare: 12000, zile: 5, materialePct: 30, pondere: 30 },
    { id: 'acoperis', nume: 'Reparații acoperiș / fațadă', valoare: 45000, zile: 12, materialePct: 45, pondere: 10 },
  ],
  ocupare: 80, materialeIncluse: true, subcontractPct: 5, salariuMuncitor: 5500,
  autoutilitare: 2, depozit: true, birou: false, misiuni: {},
};

export function constructiiCalc(m: ModelConstructii, zileLuna: number) {
  const s = m.lucrari.filter(x => x.pondere > 0);
  const sp = s.reduce((a, x) => a + x.pondere, 0) || 1;
  const zileMedii = s.reduce((a, x) => a + x.zile * (x.pondere / sp), 0) || 10;
  const maxLuna = (m.echipe * zileLuna) / zileMedii;
  const lunar = maxLuna * (m.ocupare / 100);
  return { lucrariLuna: Math.round(lunar * 10) / 10, maxLuna: Math.round(maxLuna * 10) / 10, zileMedii, pe: s.map(x => ({ l: x, nr: lunar * (x.pondere / sp) })) };
}
// „Pe zi” pentru motor = lucrări pe lună / zile lucrate
export const constructiiClienti = (m: ModelConstructii, zileLuna: number) => Math.round((constructiiCalc(m, zileLuna).lucrariLuna / Math.max(1, zileLuna)) * 1000) / 1000;
export function constructiiMeniu(m: ModelConstructii, zileLuna: number) {
  const { pe, lucrariLuna } = constructiiCalc(m, zileLuna);
  const t = lucrariLuna || 1;
  return pe.map((x, i) => ({
    id: 990 + i, nume: x.l.nume, pret: x.l.valoare,
    cost: m.materialeIncluse ? Math.round(x.l.valoare * x.l.materialePct / 100) : Math.round(x.l.valoare * 0.05), // fără materiale: doar consumabile
    mix_pct: Math.round((x.nr / t) * 1000) / 10,
  }));
}
export function constructiiPersonal(m: ModelConstructii): PostPersonal[] {
  const p: PostPersonal[] = [
    { id: 'c_admin', nume: 'Administrator / ofertare și relația cu clienții', nr: 1, brut: 4500, origine: 'estimat', zona: 'conducere', nota: 'Poate fi proprietarul.' },
    { id: 'c_sef', nume: 'Șef de echipă', nr: m.echipe, brut: 7000, origine: 'estimat', zona: 'altele', nota: 'Unul pe echipă.' },
    { id: 'c_muncitor', nume: 'Muncitor calificat / necalificat', nr: Math.max(0, m.echipe * (m.oameniEchipa - 1)), brut: m.salariuMuncitor, origine: 'estimat', zona: 'altele' },
  ];
  if (m.echipe >= 3) p.push({ id: 'c_achizitii', nume: 'Achiziții și logistică materiale', nr: 1, brut: 5500, origine: 'estimat', zona: 'conducere' });
  return cuEchipa(p);
}
export const GRUPURI_CONSTRUCTII = [
  { id: 'utilaje', nume: 'Scule și utilaje', reperLei: null },
  { id: 'auto', nume: 'Autoutilitare', reperLei: null },
  { id: 'siguranta', nume: 'Echipament de protecție și siguranță', reperLei: null },
  { id: 'spatiu', nume: 'Depozit și birou', reperLei: null },
  { id: 'sisteme', nume: 'Sisteme, acte, certificări și lansare', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

export function devizConstructii(m: ModelConstructii): LinieInvestitie[] {
  const out: L[] = []; const add = mk(out);
  const oameni = m.echipe * m.oameniEchipa;
  add('electrice', 'utilaje', 'Scule electrice pe echipă (rotopercutor, flex, autofiletantă, fierăstrău, aspirator)', m.echipe, 9000, 'Set de bază profesional.', 'echipă');
  add('masurare', 'utilaje', 'Nivelă laser, telemetru, aparatură de măsură', m.echipe, 2500, 'Estimare.', 'echipă');
  add('schela', 'utilaje', 'Schelă și scări', m.echipe, 6000, 'Pentru lucrări la înălțime.', 'echipă');
  add('mixer', 'utilaje', 'Malaxor, betonieră, mașină de tencuit / gletuit', 1, m.echipe > 2 ? 14000 : 8000, 'Estimare.');
  add('scule_mana', 'utilaje', 'Scule de mână și consumabile de pornire', oameni, 700, 'Pe om.', 'om');
  add('auto', 'auto', 'Autoutilitară (avans sau achiziție second-hand)', m.autoutilitare, 45000, 'O variantă e leasingul: atunci aici pui doar avansul, iar rata intră la cheltuieli lunare.', 'vehicul');
  add('auto_dotare', 'auto', 'Rafturi, cutii și dotare autoutilitară', m.autoutilitare, 2500, 'Estimare.', 'vehicul');
  add('ppe', 'siguranta', 'Echipament de protecție (căști, ham, încălțăminte, mănuși, ochelari)', oameni, 900, 'Pe om; obligatoriu pe șantier.', 'om');
  add('ssm', 'siguranta', 'Instruire SSM, PSI și medicina muncii', 1, 1500 + oameni * 150, 'Cerute pentru angajați; de obicei prin firmă specializată.');
  if (m.depozit) add('depozit', 'spatiu', 'Amenajare depozit (rafturi, încuietori, alarmă)', 1, 8000, 'Estimare.');
  if (m.birou) add('birou', 'spatiu', 'Mobilier birou și calculator', 1, 7000, 'Estimare.');
  add('software', 'sisteme', 'Program de devize și facturare', 1, 2500, 'Unele programe se plătesc lunar.');
  add('srl', 'sisteme', 'Înființare firmă, acte și consultanță', 1, 1500, 'Estimare.');
  add('certificari', 'sisteme', 'Certificări și autorizări (de exemplu electrician autorizat, dacă faci instalații)', 1, 3000, 'Verifică ce autorizări cer lucrările pe care le oferi.');
  add('lansare', 'sisteme', 'Marketing de lansare (site, poze cu lucrări, anunțuri)', 1, 4000, 'Estimare.');
  return cuInv(fin(out));
}
