import { varianteDin } from './continut';
import cfgRestaurant from '@/configs/restaurant.financiar.json';
import cfgDet from '@/configs/restaurant.detaliat.json';
import { genereazaInvestitie, localImplicit, listaVase } from './ghidLocal';
import cfgMeniu from '@/configs/restaurant.meniu.json';

// Valori implicite pentru planul financiar, calculate din oras, zona, suprafata si concept.
// Toate valorile pot fi editate de utilizator in dashboard.

export type Origine = 'sursa' | 'estimat';

export type PostPersonal = {
  id: string; nume: string; nr: number; brut: number; origine: Origine; nota?: string;
  zona?: string; sursaId?: string;
};
export type Program = { zile: number; ore: number };
export const ZONE_PERSONAL = cfgDet.zone_personal as Record<string, string>;
export const ACOPERIRE_PROGRAM = cfgDet.acoperire_program;
export function zileLucrateLuna(p: Program) { return Math.round(p.zile * 4.345); }
export type LinieInvestitie = {
  id: string; nume: string; valoare: number; origine: Origine; nota?: string;
  grup?: string; cant?: number; pu?: number; unitate?: string; sursaId?: string;
  inlocuite?: LinieInvestitie[]; // rândurile estimate înlocuite de o ofertă reală
};
export type ProdusMeniu = { id: string; cat: string; nume: string; pret: number; cost: number };
export type MeniuDefault = { id: number; nume: string; pret: number; cost: number; mix_pct: number; compo?: string[] };
export const CATEGORII_MENIU = cfgMeniu.categorii as Record<string, string>;

// Pretul si costul unui cos = suma produselor din el (daca are compozitie)
export function recalculeazaCosuri<T extends { pret: number; cost: number; compo?: string[] }>(produse: ProdusMeniu[], cosuri: T[]): T[] {
  const m = new Map(produse.map(p => [p.id, p]));
  return cosuri.map(c => {
    if (!c.compo || c.compo.length === 0) return c;
    const ps = c.compo.map(i => m.get(i)).filter(Boolean) as ProdusMeniu[];
    if (ps.length === 0) return c;
    return { ...c, pret: Math.round(ps.reduce((a, p) => a + (Number(p.pret) || 0), 0) * 100) / 100, cost: Math.round(ps.reduce((a, p) => a + (Number(p.cost) || 0), 0) * 100) / 100 };
  });
}
export type CheltuialaDefault = {
  id: number; nume: string; categorie: string; valoare: number; tip: 'fix' | 'pct_venit';
  origine?: Origine; nota?: string; sursaId?: string;
};
export type GrupInvestitie = { id: string; nume: string; reperLei: [number, number] | null };

export type DateRestaurant = {
  tier: string;
  zona: string;
  conceptKey: string;
  conceptLabel: string;
  locuri: number;
  chirieEurMp: number;
  chirieOrigine: Origine;
  chirieLunara: number;
  clientiZi: number;
  meniu: MeniuDefault[];
  produse: ProdusMeniu[];
  cheltuieli: CheltuialaDefault[];
  personal: PostPersonal[];
  program: Program;
  investitie: LinieInvestitie[];
  grupuri: GrupInvestitie[];
  rezervaRecomandata: number;
  curs: number;
};

export const SURSE_FINANCIAR = cfgRestaurant.surse;
export const SURSE_DETALIAT = cfgDet.surse as Record<string, { titlu: string; url: string }>;
export function sursaPentru(id?: string): { titlu: string; url: string } | null {
  if (!id) return null;
  return SURSE_DETALIAT[id] ?? ((SURSE_FINANCIAR as Record<string, { titlu: string; url: string }>)[id] ?? null);
}
export const CURS_EUR_RON = cfgRestaurant.general.curs_eur_ron.valoare;
export const BENCHMARK = cfgRestaurant.general.benchmark;

export function norm(s: string) {
  return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

function tierPentru(localitate: string): string {
  const orase = cfgRestaurant.orase as Record<string, string>;
  const k = norm(localitate);
  for (const [nume, tier] of Object.entries(orase)) {
    if (norm(nume) === k) return tier;
  }
  return cfgRestaurant.tier_default;
}

type ConceptMeniu = { produse: ProdusMeniu[]; cosuri: { nume: string; compo: string[]; mix: number }[] };
export const CONCEPTE = cfgMeniu.concepte as unknown as Record<string, ConceptMeniu>;
const BAZA_CONCEPT: Record<string, string> = {};
export const NUME_CONCEPT: Record<string, string> = { bistro: 'Restaurant / bistro', fast_casual: 'Mâncare rapidă', food_truck: 'Food truck', cafenea: 'Cafenea', fine_dining: 'Restaurant elegant', pizzerie: 'Pizzerie', traditional: 'Restaurant tradițional', livrari: 'Doar livrări' };
// Meniuri modificate sau adăugate din panou; coșurile păstrează doar produsele care există
for (const { cheie, baza, v } of varianteDin('restaurant')) {
  const b = CONCEPTE[baza] ?? CONCEPTE.bistro; const m = { ...b, ...(v.model as Partial<ConceptMeniu> | undefined) };
  const ids = new Set(m.produse.map(p => p.id)); let cosuri = m.cosuri.map(c => ({ ...c, compo: c.compo.filter(x => ids.has(x)) })).filter(c => c.compo.length);
  if (!cosuri.length) cosuri = m.produse.map(p => ({ nume: p.nume, compo: [p.id], mix: Math.round(100 / m.produse.length) }));
  CONCEPTE[cheie] = { produse: m.produse, cosuri }; NUME_CONCEPT[cheie] = v.nume || NUME_CONCEPT[baza] || cheie; if (cheie !== baza) BAZA_CONCEPT[cheie] = baza;
}
export function conceptKey(text: string): string {
  if (BAZA_CONCEPT[text]) return BAZA_CONCEPT[text];
  const t = norm(text);
  if (t.includes('truck') || t.includes('rulota') || t.includes('mobil')) return 'food_truck';
  if (t.includes('fine')) return 'fine_dining';
  if (t.includes('fast') || t.includes('street')) return 'fast_casual';
  if (t.includes('cafenea') || t.includes('brunch') || t.includes('cafe')) return 'cafenea';
  if (t.includes('pizz') || t.includes('trattoria')) return 'pizzerie';
  if (t.includes('traditional') || t.includes('romanesc')) return 'traditional';
  if (t.includes('livr')) return 'livrari';
  return 'bistro';
}

function zonaNorm(z: string): 'centru' | 'rezidential' | 'periferie' {
  const t = norm(z);
  if (t.startsWith('rezid')) return 'rezidential';
  if (t.startsWith('perif') || t.startsWith('indus')) return 'periferie';
  return 'centru';
}

type Regula = { baza?: number; per_locuri?: number; min?: number; min_locuri?: number; min_locuri_pt_2?: number };

function numarPost(r: Regula, locuri: number): number {
  let n = 0;
  if (r.min_locuri != null && locuri < r.min_locuri) return 0;
  if (r.baza != null) n += r.baza;
  if (r.min_locuri_pt_2 != null && locuri >= r.min_locuri_pt_2) n += 1;
  if (r.per_locuri) n = Math.max(n, Math.ceil(locuri / r.per_locuri));
  if (r.min != null) n = Math.max(n, r.min);
  return n;
}

export function derivaRestaurant(input: {
  concept: string; localitate: string; tipZona: string; suprafata: number; program?: Program; locuri?: number;
}): DateRestaurant {
  const g = cfgRestaurant.general;
  const curs = g.curs_eur_ron.valoare;
  const tier = tierPentru(input.localitate);
  const zona = zonaNorm(input.tipZona);
  const ck = conceptKey(input.concept);
  const concept = (cfgRestaurant.concepte as Record<string, {
    label: string; rotatii_zi: number; mult_investitie: number; meniu: (string | number)[][];
  }>)[ck];
  const mp = Math.max(Number(input.suprafata) || 90, 15);

  type Profil = { program?: Program; locuri_fix?: number; clienti_zi_fix?: number; personal_exclus?: string[]; personal_regula?: Record<string, Regula>; personal_nume?: Record<string, string>; personal_extra?: unknown[]; investitie_exclus?: string[]; investitie_doar?: string[]; investitie_extra?: unknown[]; cheltuieli_exclus?: number[]; cheltuieli_extra?: unknown[]; chirie_fixa?: { nume: string; valoare: number; nota: string } };
  const profil: Profil = ((cfgDet.profiluri as unknown) as Record<string, Profil>)[ck] ?? {};
  const locuri = profil.locuri_fix != null ? profil.locuri_fix : input.locuri && input.locuri > 0 ? Math.round(input.locuri) : Math.max(10, Math.round((mp * g.pondere_sala_din_suprafata.valoare) / g.mp_per_loc.valoare));

  const chirieTbl = (cfgRestaurant.chirie_eur_per_mp as Record<string, Record<string, { valoare: number; sursa?: string }>>)[tier][zona];
  const chirieEurMp = chirieTbl.valoare;
  const chirieOrigine: Origine = chirieTbl.sursa ? 'sursa' : 'estimat';
  const chirieLunara = Math.round(mp * chirieEurMp * curs);

  const fTier = (cfgRestaurant.factor_clienti_tier as Record<string, number>)[tier] ?? 1;
  const fZona = (cfgRestaurant.factor_clienti_zona as Record<string, number>)[zona] ?? 1;
  const clientiZi = profil.clienti_zi_fix != null ? profil.clienti_zi_fix : Math.max(5, Math.round(locuri * concept.rotatii_zi * fTier * fZona));

  const mc = CONCEPTE[BAZA_CONCEPT[input.concept] ? input.concept : ck];
  const produse: ProdusMeniu[] = mc.produse.map(p => ({ ...p }));
  const meniu: MeniuDefault[] = recalculeazaCosuri(produse, mc.cosuri.map((c, i) => ({
    id: i + 1, nume: c.nume, pret: 0, cost: 0, mix_pct: c.mix, compo: c.compo,
  })));

  const ucmr = mp <= 50 ? 81 : mp <= 100 ? 109 : mp <= 200 ? 136 : mp <= 300 ? 184 : mp <= 400 ? 204 : 273;
  const ddd = ck === 'cafenea' ? 350 : mp <= 100 ? 500 : 800;
  type CheltCfg = { id: number; nume: string; categorie: string; calc: string; valoare?: number; pu?: number; origine: Origine; nota?: string; sursa?: string };
  const cheltBaza = [...(cfgDet.cheltuieli as CheltCfg[]).filter(c => !(profil.cheltuieli_exclus ?? []).includes(c.id)), ...((profil.cheltuieli_extra ?? []) as CheltCfg[])];
  const cheltuieli: CheltuialaDefault[] = cheltBaza.map(c => {
    let valoare = c.valoare ?? 0;
    let tip: 'fix' | 'pct_venit' = 'fix';
    if (c.calc === 'chirie') valoare = profil.chirie_fixa ? profil.chirie_fixa.valoare : chirieLunara;
    else if (c.calc === 'per_mp') valoare = Math.round(mp * (c.pu ?? 0));
    else if (c.calc === 'pct') tip = 'pct_venit';
    else if (c.calc === 'ucmr') valoare = ucmr;
    else if (c.calc === 'ddd') valoare = ddd;
    else if (c.calc === 'marketing') valoare = g.marketing_lei.valoare;
    const chirieProfil = c.calc === 'chirie' && profil.chirie_fixa;
    return { id: c.id, nume: chirieProfil ? profil.chirie_fixa!.nume : c.nume, categorie: c.categorie, valoare, tip, origine: chirieProfil ? 'estimat' as Origine : c.origine, nota: chirieProfil ? profil.chirie_fixa!.nota : c.nota, sursaId: c.sursa };
  });

  const salMin = g.salariu_minim_brut.valoare;
  const fNet = g.factor_net_din_brut.valoare;
  const program: Program = input.program
    ?? profil.program ?? (cfgDet.program_implicit as Record<string, Program>)[ck] ?? { zile: 7, ore: 12 };
  const factorProgram = (program.ore * program.zile) / ACOPERIRE_PROGRAM.ore_norma_saptamana * ACOPERIRE_PROGRAM.pondere_varf;
  type PostCfg = { id: string; zona: string; nume: string; net?: number; brut?: number | string; sursa?: string; origine: Origine; nota?: string; regula: Regula; program: boolean };
  const personal: PostPersonal[] = [];
  const postBaza = [...(cfgDet.personal as PostCfg[]).filter(p => !(profil.personal_exclus ?? []).includes(p.id)), ...((profil.personal_extra ?? []) as PostCfg[])];
  for (const p0 of postBaza) {
    const p: PostCfg = { ...p0, regula: profil.personal_regula?.[p0.id] ?? p0.regula, nume: profil.personal_nume?.[p0.id] ?? p0.nume };
    const simultan = numarPost(p.regula, locuri);
    if (simultan <= 0) continue;
    const nr = p.program ? Math.max(1, Math.round(simultan * factorProgram)) : simultan;
    let brut: number;
    if (p.net != null) brut = p.net / fNet;
    else if (p.brut === 'minim') brut = salMin;
    else brut = Number(p.brut);
    brut = Math.round(Math.max(brut, salMin) / 10) * 10;
    personal.push({
      id: p.id, nume: p.nume, nr, brut, origine: p.origine, zona: p.zona, sursaId: p.sursa,
      nota: p.net != null ? `${p.nota ?? ''} Net convertit în brut cu un factor aproximativ (${fNet}); de verificat cu un contabil.`.trim() : p.nota,
    });
  }

  const inv = cfgRestaurant.investitie_eur;
  const s = (locuri > 0 ? locuri : 20) / inv.locuri_referinta;
  type InvCfg = { id: string; grup: string; nume: string; cant: { fix?: number; x_mp?: number; x_locuri?: number; per_locuri?: number; min?: number }; unitate: string; pu: number; origine: Origine; nota?: string; sursa?: string };
  const grupCfg = cfgDet.grupuri_investitie as { id: string; nume: string; reper_eur: number[] | null; mult: boolean }[];
  const multGrup = new Map(grupCfg.map(x => [x.id, x.mult]));
  const invBaza = [
    ...(cfgDet.investitie as InvCfg[]).filter(l => (profil.investitie_doar ? profil.investitie_doar.includes(l.id) : !(profil.investitie_exclus ?? []).includes(l.id))),
    ...((profil.investitie_extra ?? []) as InvCfg[]),
  ];
  const investitie: LinieInvestitie[] = invBaza.map(l => {
    const c = l.cant;
    let cant = c.fix ?? 1;
    if (c.x_mp) cant = Math.max(1, Math.round(mp * c.x_mp));
    else if (c.x_locuri) cant = Math.max(1, Math.round(locuri * c.x_locuri));
    else if (c.per_locuri) cant = Math.max(c.min ?? 1, Math.ceil(locuri / c.per_locuri));
    const pu = Math.round(l.pu * (multGrup.get(l.grup) ? concept.mult_investitie : 1));
    return {
      id: l.id, nume: l.nume, grup: l.grup, cant, pu, unitate: l.unitate,
      valoare: cant * pu, origine: l.origine, nota: l.nota, sursaId: l.sursa,
    };
  });
  const grupuri: GrupInvestitie[] = grupCfg.map(x => ({
    id: x.id, nume: x.nume,
    reperLei: x.reper_eur ? [Math.round(x.reper_eur[0] * s * curs / 100) * 100, Math.round(x.reper_eur[1] * s * curs / 100) * 100] : null,
  }));
  // Lista detaliată pe lucrări concrete (ghidul „Localul tău” cu răspunsurile implicite), în loc de lei/mp.
  // Food truck-ul își păstrează lista proprie din profil.
  if (ck !== 'food_truck') {
    const meseImpl = Math.max(1, Math.round(locuri / 3));
    const gen = genereazaInvestitie(localImplicit(mp, input.concept), {
      locuriSala: locuri, mese: meseImpl, locuriTerasa: 0, clientiZi, marjaVase: 30, vase: listaVase(locuri, meseImpl, 30),
    });
    const sisteme = investitie.filter(l => l.grup === 'sisteme');
    investitie.splice(0, investitie.length, ...gen, ...sisteme);
  }
  investitie.push({ id: 'depozit_chirie', grup: 'sisteme', nume: 'Depozit / garanție chirie',
    valoare: Math.round(chirieLunara * cfgRestaurant.depozit_chirie_luni.valoare / 100) * 100,
    origine: 'estimat',
    nota: `${cfgRestaurant.depozit_chirie_luni.valoare} chirii lunare (estimat; se recuperează la finalul contractului).` });

  const rezervaRecomandata = Math.round(inv.rezerva_recomandata.valoare * s * curs / 100) * 100;

  return {
    tier, zona, conceptKey: ck, conceptLabel: concept.label, locuri,
    chirieEurMp, chirieOrigine, chirieLunara, clientiZi, meniu, produse, cheltuieli,
    personal, program, investitie, grupuri, rezervaRecomandata, curs,
  };
}

export function agregaPersonal(personal: PostPersonal[]): { angajati: number; salariuMediu: number } {
  const angajati = personal.reduce((s, p) => s + (Number(p.nr) || 0), 0);
  if (angajati <= 0) return { angajati: 0, salariuMediu: 0 };
  const total = personal.reduce((s, p) => s + (Number(p.nr) || 0) * (Number(p.brut) || 0), 0);
  return { angajati, salariuMediu: Math.round(total / angajati) };
}

// Numarul de locuri folosit si in interfata (0 = fara sala, ex. food truck)
export function locuriPentru(concept: string, suprafata: number): number {
  const g = cfgRestaurant.general;
  const profil = ((cfgDet.profiluri as unknown) as Record<string, { locuri_fix?: number }>)[conceptKey(concept)] ?? {};
  if (profil.locuri_fix != null) return profil.locuri_fix;
  const mp = Math.max(Number(suprafata) || 90, 15);
  return Math.max(10, Math.round((mp * g.pondere_sala_din_suprafata.valoare) / g.mp_per_loc.valoare));
}
