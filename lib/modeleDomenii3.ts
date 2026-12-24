// Magazin online și Agenție de turism. Se traduc în intrările motorului (unități × preț, cost pe unitate, cheltuieli, personal, investiție).
// TOATE valorile implicite (prețuri, comisioane, rate de conversie, de retur) sunt estimări orientative ale platformei, nu surse verificate.
import { cuInv, cuEchipa } from './continut';
import type { LinieInvestitie, PostPersonal } from './financiar';
import type { Nivel3 } from './modeleDomenii';

type L = Omit<LinieInvestitie, 'valoare'>;
const fin = (lst: L[]) => lst.filter(l => (l.cant ?? 0) > 0 && (l.pu ?? 0) > 0).map(l => ({ ...l, valoare: Math.round((l.cant ?? 1) * (l.pu ?? 0)) })) as LinieInvestitie[];
const mk = (out: L[]) => (id: string, grup: string, nume: string, cant: number, pu: number, nota: string, unitate = 'buc') =>
  out.push({ id: 'g_' + id, grup, nume, cant: Math.round(cant * 10) / 10, pu: Math.round(pu), unitate, origine: 'estimat', nota });

// ======================= MAGAZIN ONLINE =======================
export type TipMagazin = 'stoc' | 'dropshipping' | 'brand';
export type ProdusOnline = { id: string; nume: string; pret: number; cost: number; pondere: number };
export type ModelMagazin = {
  tip: TipMagazin;
  produse: ProdusOnline[];
  articoleComanda: number;      // câte bucăți are o comandă, în medie
  vizitatoriLuna: number;
  conversiePct: number;         // din 100 de vizitatori, câți cumpără
  platitPct: number;            // ce parte din vizitatori vin din reclame plătite
  cpc: number;                  // cost pe click, lei
  returPct: number;             // % din comenzi returnate
  pierdereReturPct: number;     // % din produsele returnate care nu se mai pot vinde
  curier: number;               // lei pe colet, dus
  curierPlatitClient: boolean;
  curierRetur: number;          // lei pe colet returnat
  ambalare: number;             // lei pe comandă
  comisionPlataPct: number;     // procesator plăți / ramburs
  marketplacePct: number;       // comision dacă vinzi și pe un marketplace (0 dacă nu)
  nivel: Nivel3;                // site: simplu / mediu / avansat
  depozit: boolean;
  misiuni: Record<string, boolean>;
};
export const MAGAZIN_IMPLICIT: ModelMagazin = {
  tip: 'stoc',
  produse: [
    { id: 'p1', nume: 'Produs principal', pret: 100, cost: 60, pondere: 60 },
    { id: 'p2', nume: 'Produs secundar', pret: 150, cost: 80, pondere: 30 },
    { id: 'p3', nume: 'Accesoriu', pret: 40, cost: 18, pondere: 10 },
  ],
  articoleComanda: 1.3, vizitatoriLuna: 15000, conversiePct: 1.5, platitPct: 70, cpc: 0.8,
  returPct: 8, pierdereReturPct: 20, curier: 18, curierPlatitClient: false, curierRetur: 18, ambalare: 4,
  comisionPlataPct: 2, marketplacePct: 0, nivel: 1, depozit: false, misiuni: {},
};

export function magazinCos(m: ModelMagazin) {
  const s = m.produse.filter(p => p.pondere > 0);
  const sp = s.reduce((a, p) => a + p.pondere, 0) || 1;
  const pret = s.reduce((a, p) => a + p.pret * (p.pondere / sp), 0) * m.articoleComanda;
  const cost = s.reduce((a, p) => a + p.cost * (p.pondere / sp), 0) * m.articoleComanda;
  return { pret, cost };
}
export const magazinComenziLuna = (m: ModelMagazin) => m.vizitatoriLuna * m.conversiePct / 100;
export const magazinReclameLuna = (m: ModelMagazin) => m.vizitatoriLuna * (m.platitPct / 100) * m.cpc;
// CAC: cât te costă, din reclame, să aduci o comandă (pe traficul plătit)
export const magazinCAC = (m: ModelMagazin) => m.conversiePct > 0 ? m.cpc / (m.conversiePct / 100) : 0;

// Economia unei comenzi: aici se vede capcana (marketing + retururi + curier)
export function economieComanda(m: ModelMagazin) {
  const { pret, cost } = magazinCos(m);
  const r = m.returPct / 100;
  const incasat = pret * (1 - r);
  const costProdus = cost * (1 - r) + cost * r * (m.pierdereReturPct / 100);
  const livrare = (m.curierPlatitClient ? 0 : m.curier) + m.ambalare + r * m.curierRetur;
  const reclama = magazinCAC(m) * (m.platitPct / 100); // traficul organic nu costă reclamă
  const comisioane = pret * (m.comisionPlataPct + m.marketplacePct) / 100;
  const ramane = incasat - costProdus - livrare - reclama - comisioane;
  return { pret, cost, incasat, costProdus, livrare, reclama, comisioane, ramane, marjaPct: pret > 0 ? (1 - cost / pret) * 100 : 0, cacMaxim: Math.max(0, (incasat - costProdus - livrare - comisioane) / Math.max(0.01, m.platitPct / 100)) };
}
// Pentru motor: o „unitate” = o comandă; prețul e ce rămâne încasat după retururi.
// Costul include produsul, livrarea și reclama pe comandă: reclama crește odată cu comenzile, deci nu e cost fix.
export function magazinMeniu(m: ModelMagazin) {
  const e = economieComanda(m);
  return [{ id: 950, nume: 'Comandă medie (după retururi)', pret: Math.round(e.incasat * 100) / 100, cost: Math.round((e.costProdus + e.livrare + e.reclama) * 100) / 100, mix_pct: 100 }];
}
export function magazinPersonal(m: ModelMagazin): PostPersonal[] {
  const cz = magazinComenziLuna(m) / 30;
  const p: PostPersonal[] = [{ id: 'm_admin', nume: 'Administrator magazin (produse, reclame)', nr: 1, brut: 5000, origine: 'estimat', zona: 'conducere', nota: 'De obicei proprietarul, la început.' }];
  if (cz > 15) p.push({ id: 'm_suport', nume: 'Relații cu clienții (telefon, mesaje, retururi)', nr: cz > 60 ? 2 : 1, brut: 4325, origine: 'estimat', zona: 'altele' });
  if (m.tip !== 'dropshipping' && cz > 10) p.push({ id: 'm_depozit', nume: 'Lucrător depozit (ambalare, expediere)', nr: Math.max(1, Math.ceil(cz / 50)), brut: 4325, origine: 'estimat', zona: 'ajutor', nota: 'Orientativ, unul la circa 50 de comenzi pe zi.' });
  return cuEchipa(p);
}
export const GRUPURI_MAGAZIN = [
  { id: 'site', nume: 'Site, plăți și integrări', reperLei: null },
  { id: 'continut', nume: 'Brand, poze și conținut', reperLei: null },
  { id: 'stoc', nume: 'Stoc inițial de marfă', reperLei: null },
  { id: 'logistica', nume: 'Depozit și ambalare', reperLei: null },
  { id: 'lansare', nume: 'Lansare și reclame de test', reperLei: null },
  { id: 'sisteme', nume: 'Acte și consultanță', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

export function devizMagazin(m: ModelMagazin): LinieInvestitie[] {
  const out: L[] = []; const add = mk(out);
  const pick = (a: [number, number, number]) => a[m.nivel];
  const { cost } = magazinCos(m);
  const comenzi = magazinComenziLuna(m);
  add('site', 'site', 'Site de magazin (temă, configurare, pagini legale)', 1, pick([3000, 9000, 25000]), 'Simplu: platformă cu abonament și temă gata făcută. Avansat: site făcut la comandă.');
  add('integrari', 'site', 'Integrări: plăți cu cardul, curier, facturare', 1, pick([500, 2000, 5000]), 'Unele integrări au și abonament lunar.');
  add('gdpr', 'site', 'Termeni, politică de confidențialitate, retur (redactare juridică)', 1, 1500, 'Obligatorii pentru un magazin online; poți porni de la modele, dar verifică-le cu un jurist.');
  add('foto', 'continut', 'Fotografii de produs', m.produse.length, pick([150, 400, 900]), 'Pe produs; dropshipping-ul folosește adesea pozele furnizorului.', 'produs');
  if (m.tip === 'brand') add('brand', 'continut', 'Logo, identitate vizuală, etichete', 1, pick([2000, 5000, 12000]), 'Pentru brand propriu.');
  if (m.tip !== 'dropshipping') add('stoc', 'stoc', 'Stoc inițial (cam 2 luni de vânzări)', Math.round(comenzi * 2), cost, 'Cost de achiziție pe comandă medie; la dropshipping nu ai stoc.', 'comenzi');
  if (m.tip === 'brand') add('ambalaj_brand', 'stoc', 'Ambalaje personalizate (prima comandă minimă)', 1, 3000, 'Furnizorii cer de obicei o cantitate minimă.');
  if (m.tip !== 'dropshipping') {
    add('rafturi', 'logistica', 'Rafturi, masă de ambalare, cântar, imprimantă etichete', 1, m.depozit ? 6000 : 2500, 'Estimare.');
    add('ambalaje', 'logistica', 'Stoc de cutii, folie, bandă', 1, Math.round(Math.max(500, comenzi * 2 * m.ambalare)), 'Pentru circa 2 luni.');
  }
  add('reclame_test', 'lansare', 'Bugetul primei luni de reclame (teste)', 1, Math.round(Math.max(2000, magazinReclameLuna(m))), 'În prima lună reclamele merg de obicei mai prost: e perioada de învățare.');
  add('srl', 'sisteme', 'Înființare firmă, acte și consultanță', 1, 1500, 'Estimare.');
  return cuInv(fin(out));
}

// ======================= AGENȚIE DE TURISM =======================
export type ActivitateAgentie = 'intermediara' | 'organizatoare';
export type PunctAgentie = 'stradal' | 'birou';
export type ProdusRevanzare = { id: string; nume: string; valoare: number; comisionPct: number; luna: number };
export type Excursie = {
  id: string; nume: string; nopti: number; participanti: number; pePan: number; // câte plecări pe an
  transportPers: number; autocarTotal: number; cazareNoapte: number; masaZi: number; ghidTotal: number;
  intrariPers: number; asigurarePers: number; alteTotal: number; adaosPct: number;
};
export type ModelAgentie = {
  activitate: ActivitateAgentie; punct: PunctAgentie;
  revanzare: ProdusRevanzare[];
  excursii: Excursie[];
  agenti: number;
  insolventaPct: number;        // primă de asigurare pentru insolvență, % din pachetele proprii vândute (estimare)
  misiuni: Record<string, boolean>;
};
export const EXCURSIE_NOUA = (): Excursie => ({ id: 'ex' + Date.now(), nume: 'Excursie nouă', nopti: 3, participanti: 30, pePan: 4, transportPers: 0, autocarTotal: 9000, cazareNoapte: 220, masaZi: 90, ghidTotal: 2500, intrariPers: 120, asigurarePers: 25, alteTotal: 500, adaosPct: 18 });
export const AGENTIE_IMPLICIT: ModelAgentie = {
  activitate: 'intermediara', punct: 'birou',
  revanzare: [
    { id: 'pachete', nume: 'Pachete de vacanță de la touroperatori', valoare: 5500, comisionPct: 8, luna: 30 },
    { id: 'avion', nume: 'Bilete de avion (taxă de serviciu)', valoare: 900, comisionPct: 5, luna: 20 },
    { id: 'cazare', nume: 'Cazări individuale', valoare: 1800, comisionPct: 10, luna: 10 },
    { id: 'asigurari', nume: 'Asigurări de călătorie', valoare: 150, comisionPct: 20, luna: 15 },
    { id: 'croaziere', nume: 'Croaziere', valoare: 9000, comisionPct: 10, luna: 1 },
  ],
  excursii: [],
  agenti: 1, insolventaPct: 0.3, misiuni: {},
};

export function calcExcursie(e: Excursie) {
  const p = Math.max(1, e.participanti);
  const variabilPers = e.transportPers + e.cazareNoapte * e.nopti + e.masaZi * (e.nopti + 1) + e.intrariPers + e.asigurarePers;
  const fixTotal = e.autocarTotal + e.ghidTotal + e.alteTotal;
  const costPers = variabilPers + fixTotal / p;
  const pretPers = Math.ceil(costPers * (1 + e.adaosPct / 100) / 10) * 10;
  const castigPers = pretPers - costPers;
  const castigExcursie = castigPers * p;
  const minParticipanti = pretPers > variabilPers ? Math.ceil(fixTotal / (pretPers - variabilPers)) : null;
  return { costPers, pretPers, castigPers, castigExcursie, minParticipanti, variabilPers, fixTotal, incasari: pretPers * p };
}
// Pe motor: o „unitate” = o rezervare (pachet revândut sau un participant la o excursie proprie); prețul = ce câștigă agenția
export function agentieMeniu(m: ModelAgentie) {
  const linii = m.revanzare.filter(r => r.luna > 0).map(r => ({ nume: r.nume, castig: r.valoare * r.comisionPct / 100, nr: r.luna }));
  if (m.activitate === 'organizatoare') for (const e of m.excursii) { const c = calcExcursie(e); linii.push({ nume: `Excursie: ${e.nume} (pe participant)`, castig: c.castigPers, nr: e.participanti * e.pePan / 12 }); }
  const tot = linii.reduce((a, l) => a + l.nr, 0) || 1;
  return linii.map((l, i) => ({ id: 960 + i, nume: l.nume, pret: Math.round(l.castig * 100) / 100, cost: 0, mix_pct: Math.round((l.nr / tot) * 1000) / 10 }));
}
export const agentieRezervariLuna = (m: ModelAgentie) =>
  m.revanzare.reduce((a, r) => a + r.luna, 0) + (m.activitate === 'organizatoare' ? m.excursii.reduce((a, e) => a + e.participanti * e.pePan / 12, 0) : 0);
// Bani care trec prin agenție (vânzări brute), lunar — doar informativ, nu e venitul agenției
export const agentieVolumLuna = (m: ModelAgentie) =>
  m.revanzare.reduce((a, r) => a + r.valoare * r.luna, 0) + (m.activitate === 'organizatoare' ? m.excursii.reduce((a, e) => a + calcExcursie(e).incasari * e.pePan / 12, 0) : 0);
export const agentieVolumPropriuLuna = (m: ModelAgentie) => m.activitate === 'organizatoare' ? m.excursii.reduce((a, e) => a + calcExcursie(e).incasari * e.pePan / 12, 0) : 0;

export function agentiePersonal(m: ModelAgentie): PostPersonal[] {
  const p: PostPersonal[] = [{ id: 'a_director', nume: 'Director de agenție (cu brevet de turism)', nr: 1, brut: 6000, origine: 'estimat', zona: 'conducere', nota: 'Agenția trebuie condusă de o persoană cu brevet; poate fi proprietarul.' }];
  if (m.agenti > 0) p.push({ id: 'a_agent', nume: 'Agent de turism', nr: m.agenti, brut: 4800, origine: 'estimat', zona: 'altele', nota: 'Mulți agenți primesc și bonus din vânzări; trece-l la Cheltuieli dacă îl ai.' });
  if (m.activitate === 'organizatoare') p.push({ id: 'a_ghid', nume: 'Organizator excursii / ghid', nr: 1, brut: 5000, origine: 'estimat', zona: 'altele', nota: 'Sau colaboratori plătiți pe excursie (deja în costul excursiei).' });
  return cuEchipa(p);
}
export const GRUPURI_AGENTIE = [
  { id: 'acte', nume: 'Licență, brevet și garanții', reperLei: null },
  { id: 'spatiu', nume: 'Spațiu și amenajare', reperLei: null },
  { id: 'tehnic', nume: 'Calculatoare, site și sisteme de rezervare', reperLei: null },
  { id: 'lansare', nume: 'Lansare și promovare', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

export function devizAgentie(m: ModelAgentie): LinieInvestitie[] {
  const out: L[] = []; const add = mk(out);
  const oameni = 1 + m.agenti;
  add('licenta', 'acte', 'Licență de turism (dosar, acte, taxe)', 1, 800, 'Se cere la ministerul de resort (MEDAT); verifică taxele actuale.');
  add('brevet', 'acte', 'Curs și brevet pentru directorul de agenție', 1, 2000, 'Dacă nu ai deja brevet; din iulie 2026 condițiile s-au flexibilizat. Verifică.');
  add('srl', 'acte', 'Înființare firmă, acte și consultanță', 1, 1500, 'Estimare.');
  if (m.activitate === 'organizatoare') add('garantie', 'acte', 'Prima pe primul an la asigurarea / garanția de insolvență', 1, Math.round(Math.max(3000, agentieVolumPropriuLuna(m) * 12 * m.insolventaPct / 100)), 'Obligatorie pentru agențiile organizatoare; prețul depinde de volum și de asigurător. Cere oferte.');
  if (m.punct === 'stradal') {
    add('amenajare', 'spatiu', 'Amenajare spațiu cu vitrină (finisaje, iluminat)', 1, 15000, 'Estimare.');
    add('mobilier', 'spatiu', 'Mobilier pentru clienți și birouri', oameni, 3500, 'Pe post.', 'post');
    add('firma', 'spatiu', 'Firmă luminoasă și colantare vitrină', 1, 4000, 'Poate cere aviz de la primărie.');
  } else add('mobilier', 'spatiu', 'Mobilier birou', oameni, 2000, 'Pe post.', 'post');
  add('pc', 'tehnic', 'Laptopuri, imprimantă, telefoane', oameni, 4000, 'Pe om.', 'om');
  add('site', 'tehnic', 'Site cu oferte și formular de rezervare', 1, m.punct === 'birou' ? 12000 : 6000, 'La agenția fără vitrină, site-ul e vitrina; merită mai mult.');
  add('lansare', 'lansare', 'Marketing de lansare (reclame, pliante, târg local)', 1, 5000, 'Estimare.');
  return cuInv(fin(out));
}
