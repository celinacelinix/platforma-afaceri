// Calcul propriu, lună cu lună pe 5 ani, pentru afaceri la care luna „tip” a motorului general nu ajunge:
//  - digital: clienți care se adună și pleacă în fiecare lună (abonamente) sau cumpără o singură dată;
//  - b2b: ore de specialist vândute, contracte lunare și proiecte, facturi încasate târziu;
//  - atelier: ore de utilaj și de om, rebuturi, avans, materiale plătite înainte de livrare.
// Prețurile sunt fără TVA. TOATE valorile implicite sunt estimări orientative ale platformei, nu surse verificate.
import { cuInv, cuEchipa, varianteDin } from './continut';
import type { LinieInvestitie, PostPersonal } from './financiar';
import type { LunaProiectie } from './decizie';

export type DomLunar = 'digital' | 'b2b' | 'atelier';
export type Scen = 'pesimist' | 'realist' | 'optimist';
export type CtxLunar = {
  personalLuna: number; chirieLuna: number; fixeLuna: number; pctVenit: number; investitie: number; capital: number;
  regim: 'micro' | 'profit'; cotaImpozit: number; platitorTva: boolean; cotaTva: number;
  zileLuna: number; lunaStart: number; oameni: number; // oamenii care lucrează direct pentru clienți / în producție
  scen?: Scen; factorV?: number; factorP?: number;
};
export const LUNI_AN = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const N = 60;

type Flux = { venit: number[]; incasat: number[]; direct: number[]; platit: number[]; volum: number[]; fixModel: number };
const zero = () => new Array(N).fill(0) as number[];
// pune o sumă la `zile` după luna t (împărțită între două luni dacă nu e un număr întreg de luni)
function cuIntarziere(a: number[], t: number, suma: number, zile: number) {
  const m = Math.max(0, zile) / 30, lo = Math.floor(m), fr = m - lo;
  if (t + lo < N) a[t + lo] += suma * (1 - fr);
  if (fr > 0 && t + lo + 1 < N) a[t + lo + 1] += suma * fr;
}

function rezultat(f: Flux, c: CtxLunar, tvaLaIncasare: boolean, anexa: string[][]) {
  const cota = c.platitorTva ? c.cotaTva / 100 : 0;
  const luni: LunaProiectie[] = [];
  const serieCash: { luna: number; cash: number; preDeschidere: boolean }[] = [];
  let cash = c.capital - c.investitie, tvaDePlata = 0, anP = 0, anV = 0, cum = 0;
  let min = cash, lunaMin = 0, lunaBe: number | null = null, lunaRec: number | null = null, deIncasat = 0, maxDeIncasat = 0, tvaAn2 = 0;
  for (let t = 0; t < N; t++) {
    const pct = f.venit[t] * c.pctVenit / 100;
    const alte = c.fixeLuna - c.chirieLuna + pct;
    const pb = f.venit[t] - f.direct[t] - c.personalLuna - c.chirieLuna - alte;
    anP += pb; anV += f.venit[t];
    let imp = 0;
    if (t % 12 === 11) { imp = c.regim === 'micro' ? anV * c.cotaImpozit / 100 : Math.max(0, anP) * c.cotaImpozit / 100; anP = 0; anV = 0; }
    cash += f.incasat[t] * (1 + cota) - f.platit[t] * (1 + cota) - c.personalLuna - c.fixeLuna - pct - imp - tvaDePlata;
    // TVA-ul lunii se plătește luna următoare; la „TVA la încasare” se socotește din banii intrați
    tvaDePlata = ((tvaLaIncasare ? f.incasat[t] : f.venit[t]) - f.platit[t]) * cota;
    if (t >= 12 && t < 24) tvaAn2 += (f.venit[t] - f.direct[t]) * cota;
    deIncasat += f.venit[t] - f.incasat[t]; maxDeIncasat = Math.max(maxDeIncasat, deIncasat);
    if (cash < min) { min = cash; lunaMin = t; }
    if (lunaBe === null && pb > 0) lunaBe = t;
    cum += pb - imp; if (lunaRec === null && c.investitie > 0 && cum >= c.investitie) lunaRec = t;
    luni.push({ idx: t + 1, eticheta: LUNI_AN[(c.lunaStart + t) % 12], venit: f.venit[t], marfa: f.direct[t], personal: c.personalLuna, chirie: c.chirieLuna, alte, profitBrut: pb, impozit: imp, profitNet: pb - imp });
    serieCash.push({ luna: t, cash, preDeschidere: false });
  }
  // cifrele „pe lună” din ecrane = media anului 2
  const med = (a: number[]) => a.slice(12, 24).reduce((x, y) => x + y, 0) / 12;
  const venit = med(f.venit), direct = med(f.direct), volum = med(f.volum);
  const pct = venit * c.pctVenit / 100;
  const op = venit - direct - c.personalLuna - c.fixeLuna - pct;
  const imp = c.regim === 'micro' ? venit * c.cotaImpozit / 100 : Math.max(0, op) * c.cotaImpozit / 100;
  const fixe = c.personalLuna + c.fixeLuna + f.fixModel;
  const contrib = op + fixe;
  const prag = contrib > 0 && volum > 0 ? fixe * volum / contrib : null;
  const z = Math.max(1, c.zileLuna);
  return {
    venitLunar: venit, venitBrut: venit * (1 + cota), consumLunar: direct, profitOperational: op, profitNet: op - imp,
    marjaNetaPct: venit > 0 ? (op - imp) / venit * 100 : 0, cheltuieliFixe: fixe, tvaPlataLunar: tvaAn2 / 12,
    serieCash, cashMinim: min, lunaCashMinim: lunaMin, lunaBreakeven: lunaBe, lunaRecuperare: lunaRec, investitieTotala: c.investitie,
    capitalBlocatStoc: 0, creditFurnizor: 0,
    // ecranele înmulțesc cu zilele lucrate pentru unitățile „pe lună”
    pragRupere: prag != null ? prag / z : null, clientiZiFinal: volum / z, marjaSigurantaPct: prag != null && volum > 0 ? (volum - prag) / volum * 100 : null,
    meniu: { pretMediu: volum > 0 ? venit / volum : 0, costMediu: volum > 0 ? direct / volum : 0, foodCostPct: venit > 0 ? direct / venit * 100 : 0 },
    luniProiectie: luni, pragLuna: prag, volumLuna: volum, deIncasat: med(f.venit.map((_, t) => f.venit.slice(0, t + 1).reduce((a, b) => a + b, 0) - f.incasat.slice(0, t + 1).reduce((a, b) => a + b, 0))), maxDeIncasat, anexa,
  };
}
export type RezLunar = ReturnType<typeof rezultat>;

// ======================= DIGITAL =======================
export type VarDigital = 'saas' | 'curs' | 'comunitate' | 'template';
export type PlanPret = { id: string; nume: string; pret: number; pondere: number };
export type ModelDigital = {
  varianta: VarDigital; oData: boolean;            // cumpără o singură dată (curs, șabloane) sau abonament
  planuri: PlanPret[];
  luniDezvoltare: number;
  vizitatori: number; crestere: number; plafonVizitatori: number; conversie: number;
  reclame: number; costClientReclame: number;
  churn: number;
  costClient: number; comisionPlati: number;
  clientiPeSuport: number; costSuport: number;
  oreDezvoltare: number; tarifDezvoltare: number;
  misiuni: Record<string, boolean>;
};
const D0 = { luniDezvoltare: 3, crestere: 5, comisionPlati: 4, costSuport: 5500, misiuni: {} };
export const VAR_DIGITAL: Record<VarDigital, { nume: string; d: string; model: ModelDigital }> = {
  saas: { nume: 'Aplicație / micro-SaaS', d: 'Abonament lunar pentru un program.', model: { ...D0, varianta: 'saas', oData: false, luniDezvoltare: 4, planuri: [{ id: 'a', nume: 'Plan de bază', pret: 49, pondere: 70 }, { id: 'b', nume: 'Plan Pro', pret: 129, pondere: 30 }], vizitatori: 1000, plafonVizitatori: 4000, conversie: 0.6, reclame: 2000, costClientReclame: 200, churn: 6, costClient: 6, clientiPeSuport: 500, oreDezvoltare: 400, tarifDezvoltare: 150 } },
  curs: { nume: 'Curs online', d: 'Se cumpără o singură dată.', model: { ...D0, varianta: 'curs', oData: true, planuri: [{ id: 'a', nume: 'Curs', pret: 350, pondere: 80 }, { id: 'b', nume: 'Curs + sesiuni live', pret: 900, pondere: 20 }], vizitatori: 1000, plafonVizitatori: 3000, conversie: 0.4, reclame: 2500, costClientReclame: 150, churn: 0, costClient: 5, clientiPeSuport: 300, oreDezvoltare: 80, tarifDezvoltare: 100 } },
  comunitate: { nume: 'Comunitate / newsletter plătit', d: 'Abonament lunar pentru conținut.', model: { ...D0, varianta: 'comunitate', oData: false, luniDezvoltare: 1, planuri: [{ id: 'a', nume: 'Membru', pret: 45, pondere: 85 }, { id: 'b', nume: 'Membru cu întâlniri live', pret: 120, pondere: 15 }], vizitatori: 1200, plafonVizitatori: 5000, conversie: 0.6, reclame: 500, costClientReclame: 80, churn: 8, costClient: 2, clientiPeSuport: 600, oreDezvoltare: 30, tarifDezvoltare: 100 } },
  template: { nume: 'Șabloane, plugin-uri, fișiere', d: 'Produse descărcate, cumpărate o dată.', model: { ...D0, varianta: 'template', oData: true, luniDezvoltare: 2, planuri: [{ id: 'a', nume: 'Șablon', pret: 60, pondere: 75 }, { id: 'b', nume: 'Pachet complet', pret: 190, pondere: 25 }], vizitatori: 1500, plafonVizitatori: 6000, conversie: 0.9, reclame: 0, costClientReclame: 50, churn: 0, costClient: 1, clientiPeSuport: 800, oreDezvoltare: 60, tarifDezvoltare: 100 } },
};
export const digitalNou = (v: VarDigital): ModelDigital => { const m = VAR_DIGITAL[v].model; return { ...m, planuri: m.planuri.map(p => ({ ...p })), misiuni: {} }; };
export const pretMediuDigital = (m: ModelDigital) => { const s = m.planuri.reduce((a, p) => a + p.pondere, 0) || 1; return m.planuri.reduce((a, p) => a + p.pret * p.pondere / s, 0); };

export function digitalSerie(m: ModelDigital, c: Pick<CtxLunar, 'scen' | 'factorV' | 'factorP'>) {
  const fV = (c.factorV ?? 1) * (c.scen === 'pesimist' ? 0.7 : c.scen === 'optimist' ? 1.25 : 1);
  const churn = Math.min(100, m.churn * (c.scen === 'pesimist' ? 1.3 : c.scen === 'optimist' ? 0.8 : 1)) / 100;
  const out: { noi: number; pleaca: number; activi: number; vizitatori: number }[] = [];
  let activi = 0;
  for (let t = 0; t < N; t++) {
    const k = t - m.luniDezvoltare;
    if (k < 0) { out.push({ noi: 0, pleaca: 0, activi: 0, vizitatori: 0 }); continue; }
    const viz = Math.min(Math.max(m.plafonVizitatori, m.vizitatori), m.vizitatori * Math.pow(1 + m.crestere / 100, k));
    const noi = (viz * m.conversie / 100 + (m.costClientReclame > 0 ? m.reclame / m.costClientReclame : 0)) * fV;
    const pleaca = m.oData ? activi : activi * churn;
    activi = activi - pleaca + noi;
    out.push({ noi, pleaca, activi, vizitatori: viz });
  }
  return out;
}
export function digitalIndicatori(m: ModelDigital) {
  const arpu = pretMediuDigital(m);
  const peClient = arpu * (1 - m.comisionPlati / 100) - m.costClient;        // ce rămâne pe client, pe lună (sau pe cumpărare)
  const luniRamane = m.oData ? 1 : m.churn > 0 ? 100 / m.churn : 60;
  const ltv = peClient * luniRamane;
  const s = digitalSerie(m, {});
  const plafon = m.oData || m.churn <= 0 ? null : s[N - 1].noi / (m.churn / 100);
  return { arpu, peClient, luniRamane, ltv, cac: m.costClientReclame, raport: m.costClientReclame > 0 ? ltv / m.costClientReclame : null, luniRecuperareClient: peClient > 0 ? m.costClientReclame / peClient : null, plafon };
}
export function digitalRezultat(m: ModelDigital, c: CtxLunar) {
  const s = digitalSerie(m, c); const arpu = pretMediuDigital(m) * (c.factorP ?? 1);
  const venit = zero(), direct = zero(), volum = zero();
  s.forEach((x, t) => {
    venit[t] = x.activi * arpu; volum[t] = x.activi;
    const suport = m.clientiPeSuport > 0 ? Math.floor(x.activi / m.clientiPeSuport) * m.costSuport : 0;
    direct[t] = t >= m.luniDezvoltare ? x.activi * m.costClient + venit[t] * m.comisionPlati / 100 + m.reclame + suport : 0;
  });
  return rezultat({ venit, incasat: venit, direct, platit: direct, volum, fixModel: m.reclame }, c, false,
    [['Plan / produs', 'Preț fără TVA (lei)', 'Cum se plătește', 'Din clienți'], ...m.planuri.map(p => [p.nume, p.pret.toLocaleString('ro-RO'), m.oData ? 'o singură dată' : 'pe lună', `${p.pondere}%`])]);
}

// ======================= SERVICII B2B =======================
export type VarB2b = 'marketing' | 'design' | 'contabilitate' | 'automatizari' | 'it';
export type ContractLunar = { id: string; nume: string; pret: number; ore: number; start: number; noi: number };
export type ProiectB2b = { id: string; nume: string; pret: number; ore: number; peLuna: number };
export type ModelB2b = {
  varianta: VarB2b;
  contracte: ContractLunar[]; proiecte: ProiectB2b[];
  churn: number; oreOm: number; utilizare: number;
  freelanceri: boolean; tarifFreelancer: number;
  licenteOm: number; licenteClient: number;
  zileIncasare: number; avans: number; neplata: number; tvaLaIncasare: boolean;
  birou: boolean; misiuni: Record<string, boolean>;
};
const B0 = { churn: 4, oreOm: 160, utilizare: 70, freelanceri: true, zileIncasare: 45, avans: 30, neplata: 2, tvaLaIncasare: false, birou: false, misiuni: {} };
const k = (id: string, nume: string, pret: number, ore: number, start: number, noi: number): ContractLunar => ({ id, nume, pret, ore, start, noi });
const pj = (id: string, nume: string, pret: number, ore: number, peLuna: number): ProiectB2b => ({ id, nume, pret, ore, peLuna });
export const VAR_B2B: Record<VarB2b, { nume: string; d: string; post: string; brut: number; oameni: number; model: ModelB2b }> = {
  marketing: { nume: 'Marketing / SEO / reclame', d: 'Contracte lunare cu firme.', post: 'Specialist marketing', brut: 7500, oameni: 2, model: { ...B0, varianta: 'marketing', contracte: [k('a', 'Administrare reclame', 2500, 16, 2, 0.4), k('b', 'SEO și conținut', 3000, 24, 1, 0.3)], proiecte: [pj('p', 'Strategie și lansare', 6000, 45, 0.5)], tarifFreelancer: 90, licenteOm: 350, licenteClient: 80 } },
  design: { nume: 'Design / site-uri', d: 'Mai ales proiecte, puține contracte lunare.', post: 'Designer / dezvoltator', brut: 9000, oameni: 2, model: { ...B0, varianta: 'design', contracte: [k('a', 'Mentenanță site', 600, 4, 2, 0.6)], proiecte: [pj('p', 'Site de prezentare', 7500, 55, 1.6), pj('q', 'Magazin online', 18000, 130, 0.6), pj('r', 'Identitate vizuală', 5000, 35, 0.8)], tarifFreelancer: 100, licenteOm: 400, licenteClient: 20, avans: 40, zileIncasare: 30 } },
  contabilitate: { nume: 'Contabilitate / HR', d: 'Contracte lunare stabile, clienți care rămân mult.', post: 'Contabil', brut: 7000, oameni: 2, model: { ...B0, varianta: 'contabilitate', contracte: [k('a', 'Firmă mică', 600, 4, 8, 1.5), k('b', 'Firmă cu angajați și TVA', 1400, 9, 3, 0.7)], proiecte: [pj('p', 'Înființare firmă / consultanță', 700, 5, 2)], churn: 1.5, zileIncasare: 30, neplata: 3, tarifFreelancer: 80, licenteOm: 300, licenteClient: 15 } },
  automatizari: { nume: 'Automatizări / AI pentru firme', d: 'Proiect la început, apoi mentenanță lunară.', post: 'Specialist automatizări', brut: 10500, oameni: 2, model: { ...B0, varianta: 'automatizari', contracte: [k('a', 'Mentenanță și îmbunătățiri', 1800, 10, 1, 0.6)], proiecte: [pj('p', 'Automatizare pe un proces', 12000, 80, 1), pj('q', 'Integrare mai mare', 28000, 190, 0.35)], tarifFreelancer: 130, licenteOm: 500, licenteClient: 150, avans: 40 } },
  it: { nume: 'Mentenanță IT', d: 'Abonament lunar pe firmă, intervenții la nevoie.', post: 'Tehnician IT', brut: 7500, oameni: 2, model: { ...B0, varianta: 'it', contracte: [k('a', 'Abonament firmă mică', 900, 6, 5, 0.9), k('b', 'Abonament firmă medie', 2800, 18, 1, 0.3)], proiecte: [pj('p', 'Instalare rețea / migrare', 5000, 32, 0.8)], churn: 2, tarifFreelancer: 80, licenteOm: 250, licenteClient: 60 } },
};
export const b2bNou = (v: VarB2b): ModelB2b => { const m = VAR_B2B[v].model; return { ...m, contracte: m.contracte.map(x => ({ ...x })), proiecte: m.proiecte.map(x => ({ ...x })), misiuni: {} }; };

export function b2bSerie(m: ModelB2b, c: Pick<CtxLunar, 'scen' | 'factorV' | 'oameni'>) {
  const fV = (c.factorV ?? 1) * (c.scen === 'pesimist' ? 0.7 : c.scen === 'optimist' ? 1.25 : 1);
  const cap = c.oameni * m.oreOm * m.utilizare / 100;
  let cl = m.contracte.map(x => x.start * (c.factorV ?? 1));
  const out: { clienti: number[]; oreContracte: number; oreProiecte: number; oreFreelanceri: number; partProiecte: number; refuzat: boolean }[] = [];
  for (let t = 0; t < N; t++) {
    if (t > 0) cl = cl.map((x, i) => x * (1 - m.churn / 100) + m.contracte[i].noi * fV);
    let oreC = cl.reduce((a, x, i) => a + x * m.contracte[i].ore, 0);
    const ceruteP = m.proiecte.reduce((a, p) => a + p.peLuna * fV * p.ore, 0);
    let part = 1, refuzat = false;
    if (!m.freelanceri) {
      if (oreC > cap) { const f = oreC > 0 ? cap / oreC : 0; cl = cl.map(x => x * f); oreC = cap; refuzat = true; }
      part = ceruteP > 0 ? Math.min(1, (cap - oreC) / ceruteP) : 1; if (part < 1) refuzat = true;
    }
    const oreP = ceruteP * part;
    out.push({ clienti: [...cl], oreContracte: oreC, oreProiecte: oreP, oreFreelanceri: Math.max(0, oreC + oreP - cap), partProiecte: part, refuzat });
  }
  return { cap, luni: out, fV };
}
export function b2bRezultat(m: ModelB2b, c: CtxLunar) {
  const { luni, fV } = b2bSerie(m, c); const fP = c.factorP ?? 1;
  const zile = m.zileIncasare + (c.scen === 'pesimist' ? 30 : 0);
  const venit = zero(), incasat = zero(), direct = zero(), volum = zero();
  const plata = 1 - m.neplata / 100;
  luni.forEach((x, t) => {
    const vC = x.clienti.reduce((a, n, i) => a + n * m.contracte[i].pret, 0) * fP * plata;
    const vP = m.proiecte.reduce((a, p) => a + p.peLuna * fV * p.pret, 0) * x.partProiecte * fP * plata;
    venit[t] = vC + vP; volum[t] = x.oreContracte + x.oreProiecte;
    cuIntarziere(incasat, t, vC + vP * (1 - m.avans / 100), zile);
    incasat[t] += vP * m.avans / 100;
    direct[t] = x.oreFreelanceri * m.tarifFreelancer + x.clienti.reduce((a, b) => a + b, 0) * m.licenteClient + c.oameni * m.licenteOm;
  });
  return rezultat({ venit, incasat, direct, platit: direct, volum, fixModel: c.oameni * m.licenteOm }, c, m.tvaLaIncasare,
    [['Serviciu', 'Preț fără TVA (lei)', 'Ore', 'Fel'], ...m.contracte.map(x => [x.nume, x.pret.toLocaleString('ro-RO'), String(x.ore), 'contract lunar']), ...m.proiecte.map(x => [x.nume, x.pret.toLocaleString('ro-RO'), String(x.ore), 'proiect'])]);
}

// ======================= ATELIER =======================
export type VarAtelier = 'mobilier' | 'croitorie' | 'print' | 'metal' | 'artizanat';
export type ProdusAtelier = { id: string; nume: string; pret: number; materiale: number; oreUtilaj: number; oreOm: number; peLuna: number };
export type UtilajAtelier = { id: string; nume: string; pu: number; cant: number };
export type ModelAtelier = {
  varianta: VarAtelier; produse: ProdusAtelier[];
  utilaje: number; disponibilitate: number; oreZi: number; eficienta: number;
  rebut: number; costOraUtilaj: number;
  avans: number; zileExecutie: number; zilePlata: number; zileFurnizori: number;
  rampa: number; sezon: number[]; montaj: boolean; amenajare: boolean; tvaLaIncasare: boolean; misiuni: Record<string, boolean>;
};
const A0 = { disponibilitate: 80, oreZi: 8, eficienta: 80, tvaLaIncasare: false, zileFurnizori: 0, rampa: 6, sezon: Array(12).fill(1) as number[], montaj: false, amenajare: true, misiuni: {} };
const pa = (id: string, nume: string, pret: number, materiale: number, oreUtilaj: number, oreOm: number, peLuna: number): ProdusAtelier => ({ id, nume, pret, materiale, oreUtilaj, oreOm, peLuna });
const ut = (id: string, nume: string, pu: number, cant = 1): UtilajAtelier => ({ id, nume, pu, cant });
export const VAR_ATELIER: Record<VarAtelier, { nume: string; d: string; post: string; brut: number; oameni: number; echipamente: UtilajAtelier[]; model: ModelAtelier }> = {
  mobilier: { nume: 'Mobilier / tâmplărie', d: 'Bucătării, dulapuri, mese la comandă.', post: 'Tâmplar', brut: 6000, oameni: 2,
    echipamente: [ut('formatizat', 'Ferăstrău circular de formatizat', 28000), ut('cant', 'Mașină de aplicat cant', 35000), ut('gaurit', 'Mașină de găurit pentru balamale', 9000), ut('aspirare', 'Sistem de aspirare a prafului', 12000), ut('scule', 'Scule de mână, bancuri, prese', 15000), ut('duba', 'Dubă pentru livrări (second-hand)', 45000)],
    model: { ...A0, varianta: 'mobilier', produse: [pa('a', 'Bucătărie la comandă', 14000, 6200, 14, 60, 1.9), pa('b', 'Dulap / dressing', 6500, 2700, 7, 28, 2.8), pa('c', 'Masă din lemn masiv', 3200, 1100, 6, 18, 1.5)], utilaje: 2, rebut: 5, costOraUtilaj: 18, avans: 40, zileExecutie: 30, zilePlata: 0 } },
  croitorie: { nume: 'Croitorie / retușuri', d: 'Haine la comandă și retușuri rapide.', post: 'Croitoreasă', brut: 4800, oameni: 2,
    echipamente: [ut('cusut', 'Mașină de cusut industrială', 3500, 2), ut('surfilat', 'Mașină de surfilat (overlock)', 3500), ut('calcat', 'Masă de călcat cu generator de abur', 5000), ut('manechine', 'Masă de croit, manechine, oglinzi, cabină', 5000)],
    model: { ...A0, varianta: 'croitorie', produse: [pa('a', 'Retușuri', 60, 3, 0.4, 0.6, 180), pa('b', 'Rochie / costum la comandă', 1200, 260, 6, 16, 7), pa('c', 'Uniforme pentru firme (bucata)', 180, 65, 1, 1.5, 50)], utilaje: 2, rebut: 3, costOraUtilaj: 3, avans: 30, zileExecutie: 10, zilePlata: 0 } },
  print: { nume: 'Print / signalistică / personalizări', d: 'Bannere, autocolante, tricouri, firme luminoase.', post: 'Operator producție', brut: 5200, oameni: 2,
    echipamente: [ut('printer', 'Imprimantă de format mare', 55000), ut('cutter', 'Cutter-plotter', 12000), ut('laminator', 'Laminator', 9000), ut('presa', 'Presă termică / DTF pentru textile', 15000), ut('finisare', 'Masă de lucru, scule de finisare', 5000)],
    model: { ...A0, varianta: 'print', produse: [pa('a', 'Banner / autocolant (comandă)', 280, 80, 1, 1.2, 90), pa('b', 'Tricouri personalizate (set de 20)', 900, 380, 2, 4, 14), pa('c', 'Firmă luminoasă', 4500, 1900, 6, 22, 2.5)], utilaje: 2, rebut: 6, costOraUtilaj: 12, avans: 30, zileExecutie: 7, zilePlata: 15 } },
  metal: { nume: 'Confecții metalice', d: 'Garduri, porți, balustrade, structuri.', post: 'Lăcătuș-sudor', brut: 6500, oameni: 2,
    echipamente: [ut('sudura', 'Aparat de sudură MIG/MAG', 7000, 2), ut('debitat', 'Ferăstrău cu bandă pentru metal', 14000), ut('plasma', 'Debitare cu plasmă', 18000), ut('scule', 'Polizoare, menghine, mese de sudură', 12000), ut('exhaustare', 'Exhaustare fum de sudură', 8000), ut('duba', 'Dubă / remorcă pentru transport', 45000)],
    model: { ...A0, varianta: 'metal', produse: [pa('a', 'Poartă + gard (ansamblu)', 9500, 4000, 14, 45, 2.6), pa('b', 'Balustradă', 4200, 1600, 7, 22, 3), pa('c', 'Structură mică / copertină', 12000, 5500, 16, 50, 0.9)], utilaje: 2, rebut: 4, costOraUtilaj: 15, avans: 40, zileExecutie: 20, zilePlata: 7, sezon: [0.8, 0.8, 1, 1.15, 1.15, 1.15, 1.15, 1.15, 1, 1, 1, 0.8] } },
  artizanat: { nume: 'Ceramică / artizanat', d: 'Serii mici, decorațiuni, cadouri.', post: 'Artizan', brut: 4800, oameni: 1,
    echipamente: [ut('cuptor', 'Cuptor de ardere', 18000), ut('roata', 'Roată de olar', 6000), ut('uscare', 'Rafturi de uscare, forme, unelte', 4000)],
    model: { ...A0, varianta: 'artizanat', produse: [pa('a', 'Set de căni / boluri', 220, 35, 1, 1.6, 30), pa('b', 'Vază / decor', 160, 22, 0.8, 1.2, 25), pa('c', 'Atelier pentru participanți (persoană)', 180, 30, 0.6, 0.5, 40)], utilaje: 1, rebut: 12, costOraUtilaj: 10, avans: 20, zileExecutie: 14, zilePlata: 0, sezon: [0.8, 0.8, 1, 1, 1, 1, 1, 0.8, 1, 1.15, 1.15, 1.15] } },
};
export const atelierNou = (v: VarAtelier): ModelAtelier => { const m = VAR_ATELIER[v].model; return { ...m, produse: m.produse.map(x => ({ ...x })), sezon: [...m.sezon], misiuni: {} }; };

export function atelierCapacitate(m: ModelAtelier, oameni: number, zileLuna: number) {
  const r = 1 + m.rebut / 100;
  const capU = m.utilaje * m.oreZi * zileLuna * m.disponibilitate / 100;
  const capO = oameni * m.oreZi * zileLuna * m.eficienta / 100;
  const oreU = m.produse.reduce((a, p) => a + p.peLuna * p.oreUtilaj, 0) * r;
  const oreO = m.produse.reduce((a, p) => a + p.peLuna * p.oreOm, 0) * r;
  const incU = capU > 0 ? oreU / capU : oreU > 0 ? 99 : 0, incO = capO > 0 ? oreO / capO : oreO > 0 ? 99 : 0;
  const blocaj: 'utilaje' | 'oameni' = incU > incO ? 'utilaje' : 'oameni';
  const pe = m.produse.map(p => {
    const direct = p.materiale * r + p.oreUtilaj * r * m.costOraUtilaj;
    const oreB = (blocaj === 'utilaje' ? p.oreUtilaj : p.oreOm) * r;
    return { p, direct, ramane: p.pret - direct, peOra: oreB > 0 ? (p.pret - direct) / oreB : null };
  });
  return { capU, capO, oreU, oreO, incU, incO, blocaj, pe, livrat: Math.min(1, 1 / Math.max(incU, incO, 0.0001)) };
}
export function atelierRezultat(m: ModelAtelier, c: CtxLunar) {
  const fV = (c.factorV ?? 1) * (c.scen === 'pesimist' ? 0.75 : c.scen === 'optimist' ? 1.2 : 1), fP = c.factorP ?? 1, fM = c.scen === 'pesimist' ? 1.1 : 1;
  const r = 1 + m.rebut / 100;
  const { capU, capO, oreU, oreO } = atelierCapacitate(m, c.oameni, c.zileLuna);
  const venit = zero(), incasat = zero(), direct = zero(), platit = zero(), volum = zero();
  const vF = m.produse.reduce((a, p) => a + p.peLuna * p.pret, 0) * fP, mat = m.produse.reduce((a, p) => a + p.peLuna * p.materiale, 0) * r * fM, en = oreU * m.costOraUtilaj, buc = m.produse.reduce((a, p) => a + p.peLuna, 0);
  for (let t = 0; t < N; t++) {
    const cerere = Math.min(1, (t + 1) / Math.max(1, m.rampa)) * (m.sezon[(c.lunaStart + t) % 12] ?? 1) * fV;
    const inc = Math.max(capU > 0 ? oreU * cerere / capU : 99, capO > 0 ? oreO * cerere / capO : 99);
    const f = inc > 1 ? cerere / inc : cerere; // peste capacitate, comenzile în plus se pierd
    cuIntarziere(venit, t, vF * f, m.zileExecutie); cuIntarziere(volum, t, buc * f, m.zileExecutie); cuIntarziere(direct, t, (mat + en) * f, m.zileExecutie);
    incasat[t] += vF * f * m.avans / 100; cuIntarziere(incasat, t, vF * f * (1 - m.avans / 100), m.zileExecutie + m.zilePlata);
    cuIntarziere(platit, t, mat * f, m.zileFurnizori); platit[t] += en * f;
  }
  return rezultat({ venit, incasat, direct, platit, volum, fixModel: 0 }, c, m.tvaLaIncasare,
    [['Produs', 'Preț fără TVA (lei)', 'Materiale (lei)', 'Ore om / utilaj'], ...m.produse.map(p => [p.nume, p.pret.toLocaleString('ro-RO'), p.materiale.toLocaleString('ro-RO'), `${p.oreOm} / ${p.oreUtilaj}`.replace(/\./g, ',')])]);
}

// Variante modificate sau adăugate din panou
const BAZA_LUNAR: Record<string, string> = {};
export const bazaLunar = (v: string) => BAZA_LUNAR[v] ?? v;
for (const [core, tab] of [['digital', VAR_DIGITAL], ['b2b', VAR_B2B], ['atelier', VAR_ATELIER]] as [string, Record<string, { nume: string; d: string; model: { varianta: string } }>][]) {
  for (const { cheie, baza, v } of varianteDin(core)) {
    const b = tab[baza] ?? Object.values(tab)[0]; const x = { ...b, ...(v.model as object | undefined) } as typeof b;
    tab[cheie] = { ...x, nume: v.nume || b.nume, d: v.d ?? b.d, model: { ...x.model, varianta: cheie } };
    if (cheie !== baza) BAZA_LUNAR[cheie] = baza;
  }
}

// ======================= ECHIPĂ, INVESTIȚIE, CHELTUIELI =======================
export const ID_PROD: Record<'b2b' | 'atelier', string> = { b2b: 'b_specialist', atelier: 't_mester' };
const post = (id: string, nume: string, nr: number, brut: number, zona: string, nota?: string): PostPersonal => ({ id, nume, nr, brut, origine: 'estimat', zona, nota });
export const digitalPersonal = (): PostPersonal[] => cuEchipa([post('d_fondator', 'Fondator', 1, 0, 'conducere', 'Nu ți-am pus salariu: profitul e și plata ta. Pune o sumă dacă vrei să te plătești. Omul de suport e socotit separat, din numărul de clienți.')]);
export const b2bPersonal = (m: ModelB2b, oameni: number): PostPersonal[] => cuEchipa([
  post('b_admin', 'Fondator (vânzări, relația cu clienții)', 1, 5000, 'conducere', 'Pune 0 dacă nu te plătești la început.'),
  post(ID_PROD.b2b, VAR_B2B[m.varianta].post, oameni, VAR_B2B[m.varianta].brut, 'altele', 'Numărul lor dă orele pe care le poți vinde.')]);
export const atelierPersonal = (m: ModelAtelier, oameni: number): PostPersonal[] => cuEchipa([
  post('t_admin', 'Proprietar (oferte, măsurători, aprovizionare)', 1, 4500, 'conducere', 'Pune 0 dacă nu te plătești la început.'),
  post(ID_PROD.atelier, VAR_ATELIER[m.varianta].post, oameni, VAR_ATELIER[m.varianta].brut, 'altele', 'Numărul lor dă orele de lucru disponibile.')]);

export const GRUPURI_LUNAR = [
  { id: 'produs', nume: 'Realizarea produsului', reperLei: null }, { id: 'utilaje', nume: 'Utilaje și scule', reperLei: null },
  { id: 'spatiu', nume: 'Spațiu și mobilier', reperLei: null }, { id: 'tehnic', nume: 'Calculatoare și programe', reperLei: null },
  { id: 'stoc', nume: 'Stoc inițial de materiale', reperLei: null }, { id: 'acte', nume: 'Acte și contracte', reperLei: null },
  { id: 'lansare', nume: 'Lansare și promovare', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];
function lista() {
  const out: LinieInvestitie[] = [];
  const add = (id: string, grup: string, nume: string, cant: number, pu: number, nota: string, unitate = 'buc') => { if (cant > 0 && pu > 0) out.push({ id: 'g_' + id, grup, nume, cant, pu: Math.round(pu), unitate, valoare: Math.round(cant * pu), origine: 'estimat', nota } as LinieInvestitie); };
  return { out, add };
}
export function devizDigital(m: ModelDigital) {
  const { out, add } = lista();
  add('dezvoltare', 'produs', bazaLunar(m.varianta) === 'saas' ? 'Programare (freelancer sau firmă)' : 'Crearea produsului (conținut, editare, design)', m.oreDezvoltare, m.tarifDezvoltare, 'Pune 0 ore dacă îl faci singur; timpul tău tot costă, dar nu iese din buzunar.', 'ore');
  add('site', 'produs', 'Site de prezentare și pagina de plată', 1, bazaLunar(m.varianta) === 'saas' ? 5000 : 3000, 'Estimare.');
  if (bazaLunar(m.varianta) === 'curs') add('video', 'produs', 'Cameră, microfon, lumini', 1, 4000, 'Estimare.');
  add('laptop', 'tehnic', 'Laptop', 1, 5000, 'Șterge dacă ai deja.');
  add('juridic', 'acte', 'Termeni și condiții, confidențialitate (GDPR)', 1, 2500, 'Estimare; obligatorii când strângi date și vinzi online.');
  add('srl', 'acte', 'Înființare firmă', 1, 1500, 'Estimare.');
  add('lansare', 'lansare', 'Promovare la lansare', 1, 3000, 'Estimare; reclamele lunare sunt separat, în Venituri.');
  return cuInv(out);
}
export function devizB2b(m: ModelB2b, oameni: number) {
  const { out, add } = lista();
  add('laptop', 'tehnic', 'Laptop și monitor', oameni + 1, 6000, 'Pe om.', 'om');
  add('programe', 'tehnic', 'Programe: facturare, ofertare, evidența orelor', 1, 1500, 'Configurare; abonamentele sunt la costuri lunare.');
  if (m.birou) add('birou', 'spatiu', 'Mobilier de birou', oameni + 1, 2000, 'Pe post.', 'post');
  add('contracte', 'acte', 'Modele de contract, GDPR (avocat)', 1, 2500, 'Un contract bun fixează termenul de plată și penalitățile.');
  if (bazaLunar(m.varianta) === 'contabilitate') add('ceccar', 'acte', 'Autorizare profesională și asigurare de răspundere', 1, 2500, 'Contabilitatea pentru terți cere autorizare; verifică la CECCAR.');
  add('srl', 'acte', 'Înființare firmă', 1, 1500, 'Estimare.');
  add('site', 'lansare', 'Site, portofoliu, identitate', 1, 6000, 'Estimare.');
  return cuInv(out);
}
export function devizAtelier(m: ModelAtelier, mp: number) {
  const { out, add } = lista(); const v = VAR_ATELIER[m.varianta];
  v.echipamente.forEach(e => add('ut_' + e.id, 'utilaje', e.nume, e.cant, e.pu, 'Estimare; caută și second-hand.'));
  if (m.montaj) add('montaj', 'utilaje', 'Scule pentru montaj la client', 1, 6000, 'Estimare.');
  if (m.amenajare) { add('instalatie', 'spatiu', 'Instalație electrică (trifazic), iluminat', 1, 8000 + m.utilaje * 1500, 'Verifică puterea disponibilă înainte să închiriezi.'); add('spatiu', 'spatiu', 'Amenajare simplă (pardoseală, zugrăvit, rafturi)', mp, 120, 'Pe mp.', 'mp'); }
  add('stoc', 'stoc', 'Materiale de început (cam 2 săptămâni)', 1, m.produse.reduce((a, p) => a + p.peLuna * p.materiale, 0) / 2, 'Restul materialelor se cumpără la fiecare comandă.');
  add('ssm', 'acte', 'SSM, PSI, evaluare de risc', 1, 2000, 'Estimare; obligatorii când ai angajați la utilaje.');
  add('srl', 'acte', 'Înființare firmă', 1, 1500, 'Estimare.');
  add('poze', 'lansare', 'Site, fotografii cu lucrări, firmă la poartă', 1, 5000, 'Estimare.');
  return cuInv(out);
}
export type CheltLunara = { id: number; nume: string; categorie: string; valoare: number; tip: 'fix' | 'pct_venit'; origine: 'estimat'; nota: string };
export function cheltuieliLunar(d: DomLunar, opt: { chirie: number; mp: number }): CheltLunara[] {
  const c = (id: number, nume: string, categorie: string, valoare: number, nota = 'Estimare.', tip: 'fix' | 'pct_venit' = 'fix'): CheltLunara => ({ id, nume, categorie, valoare: Math.round(valoare * 10) / 10, tip, origine: 'estimat', nota });
  const comune = [c(11, 'Contabilitate', 'financiar', d === 'digital' ? 400 : 700), c(12, 'Comisioane bancare', 'financiar', 50), c(6, 'Internet și telefon', 'operational', 150)];
  if (d === 'digital') return [...comune, c(9801, 'Programe și servere (parte fixă)', 'operational', 300, 'Domeniu, găzduire, e-mail, analiză. Costul pe client e în Venituri.'), c(17, 'Conținut și promovare fără reclame', 'marketing', 300, 'Reclamele plătite sunt în Venituri.')];
  if (d === 'b2b') return [c(1, 'Chirie birou', 'spatiu', opt.chirie, 'Pune 0 dacă lucrați de acasă.'), ...comune, c(13, 'Asigurare de răspundere profesională', 'operational', 150), c(17, 'Marketing propriu și deplasări la clienți', 'marketing', 1000)];
  return [c(1, 'Chirie atelier', 'spatiu', opt.chirie, 'Estimare pentru zonă industrială; pune chiria reală.'), c(2, 'Electricitate și încălzire (parte fixă)', 'spatiu', opt.mp * 6, 'Estimare: 6 lei pe mp. Curentul utilajelor e în costul pe oră.'), c(5, 'Salubritate și deșeuri', 'spatiu', 250), ...comune, c(13, 'Asigurări', 'operational', 200), c(17, 'Marketing', 'marketing', 800), c(9802, 'Transport și livrări', 'operational', 3, 'Procent din încasări.', 'pct_venit')];
}
