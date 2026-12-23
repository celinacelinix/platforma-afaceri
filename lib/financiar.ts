import cfgRestaurant from '@/configs/restaurant.financiar.json';

// Valori implicite pentru planul financiar, calculate din oras, zona, suprafata si concept.
// Toate valorile pot fi editate de utilizator in dashboard.

export type Origine = 'sursa' | 'estimat';

export type PostPersonal = {
  id: string; nume: string; nr: number; brut: number; origine: Origine; nota?: string;
};
export type LinieInvestitie = {
  id: string; nume: string; valoare: number; origine: Origine; nota?: string;
};
export type MeniuDefault = { id: number; nume: string; pret: number; cost: number; mix_pct: number };
export type CheltuialaDefault = {
  id: number; nume: string; categorie: string; valoare: number; tip: 'fix' | 'pct_venit';
};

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
  cheltuieli: CheltuialaDefault[];
  personal: PostPersonal[];
  investitie: LinieInvestitie[];
  rezervaRecomandata: number;
  curs: number;
};

export const SURSE_FINANCIAR = cfgRestaurant.surse;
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

function conceptKey(text: string): string {
  const t = norm(text);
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
  concept: string; localitate: string; tipZona: string; suprafata: number;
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

  const locuri = Math.max(10, Math.round((mp * g.pondere_sala_din_suprafata.valoare) / g.mp_per_loc.valoare));

  const chirieTbl = (cfgRestaurant.chirie_eur_per_mp as Record<string, Record<string, { valoare: number; sursa?: string }>>)[tier][zona];
  const chirieEurMp = chirieTbl.valoare;
  const chirieOrigine: Origine = chirieTbl.sursa ? 'sursa' : 'estimat';
  const chirieLunara = Math.round(mp * chirieEurMp * curs);

  const fTier = (cfgRestaurant.factor_clienti_tier as Record<string, number>)[tier] ?? 1;
  const fZona = (cfgRestaurant.factor_clienti_zona as Record<string, number>)[zona] ?? 1;
  const clientiZi = Math.max(5, Math.round(locuri * concept.rotatii_zi * fTier * fZona));

  const meniu: MeniuDefault[] = concept.meniu.map((m, i) => ({
    id: i + 1, nume: String(m[0]), pret: Number(m[1]), cost: Number(m[2]), mix_pct: Number(m[3]),
  }));

  const cheltuieli: CheltuialaDefault[] = [
    { id: 1, nume: 'Chirie', categorie: 'spatiu', valoare: chirieLunara, tip: 'fix' },
    { id: 2, nume: 'Utilități', categorie: 'spatiu', valoare: Math.round(mp * g.utilitati_lei_per_mp.valoare), tip: 'fix' },
    { id: 3, nume: 'Comision card', categorie: 'operational', valoare: g.comision_card_pct.valoare, tip: 'pct_venit' },
    { id: 4, nume: 'Contabilitate', categorie: 'financiar', valoare: g.contabilitate_lei.valoare, tip: 'fix' },
    { id: 5, nume: 'Marketing', categorie: 'marketing', valoare: g.marketing_lei.valoare, tip: 'fix' },
    { id: 6, nume: 'Asigurări, taxe locale, internet', categorie: 'operational', valoare: g.asigurari_taxe_lei.valoare, tip: 'fix' },
    { id: 7, nume: 'Consumabile, întreținere, reparații', categorie: 'operational', valoare: g.consumabile_intretinere_pct.valoare, tip: 'pct_venit' },
  ];

  const salMin = g.salariu_minim_brut.valoare;
  const fNet = g.factor_net_din_brut.valoare;
  type PostCfg = { id: string; nume: string; net_reper?: number; brut?: number | string; sursa?: string; estimat?: boolean; nota?: string; regula: Regula };
  const personal: PostPersonal[] = [];
  for (const p of cfgRestaurant.posturi as PostCfg[]) {
    const nr = numarPost(p.regula, locuri);
    if (nr <= 0) continue;
    let brut: number;
    if (p.net_reper != null) brut = p.net_reper / fNet;
    else if (p.brut === 'minim') brut = salMin;
    else brut = Number(p.brut);
    brut = Math.round(Math.max(brut, salMin) / 10) * 10;
    personal.push({
      id: p.id, nume: p.nume, nr, brut,
      origine: p.sursa ? 'sursa' : 'estimat',
      nota: p.net_reper != null ? `Reper net ${p.net_reper} lei, convertit în brut (estimat).` : p.nota,
    });
  }

  const inv = cfgRestaurant.investitie_eur;
  const s = locuri / inv.locuri_referinta;
  const investitie: LinieInvestitie[] = inv.linii.map(l => {
    const f = l.scala === 'locuri' ? s : 1;
    const mult = l.scala === 'locuri' ? concept.mult_investitie : 1;
    return {
      id: l.id, nume: l.nume,
      valoare: Math.round(l.valoare * f * mult * curs / 100) * 100,
      origine: 'sursa' as Origine,
      nota: `Exemplu din sursă: ${l.valoare} € la ${inv.locuri_referinta} locuri (interval ${l.min}–${l.max} €), scalat la ${locuri} locuri.`,
    };
  });
  investitie.push({
    id: 'depozit_chirie', nume: 'Depozit / garanție chirie',
    valoare: Math.round(chirieLunara * cfgRestaurant.depozit_chirie_luni.valoare / 100) * 100,
    origine: 'estimat',
    nota: `${cfgRestaurant.depozit_chirie_luni.valoare} chirii lunare (estimat; se recuperează la finalul contractului).`,
  });

  const rezervaRecomandata = Math.round(inv.rezerva_recomandata.valoare * s * curs / 100) * 100;

  return {
    tier, zona, conceptKey: ck, conceptLabel: concept.label, locuri,
    chirieEurMp, chirieOrigine, chirieLunara, clientiZi, meniu, cheltuieli,
    personal, investitie, rezervaRecomandata, curs,
  };
}

export function agregaPersonal(personal: PostPersonal[]): { angajati: number; salariuMediu: number } {
  const angajati = personal.reduce((s, p) => s + (Number(p.nr) || 0), 0);
  if (angajati <= 0) return { angajati: 0, salariuMediu: 0 };
  const total = personal.reduce((s, p) => s + (Number(p.nr) || 0) * (Number(p.brut) || 0), 0);
  return { angajati, salariuMediu: Math.round(total / angajati) };
}
