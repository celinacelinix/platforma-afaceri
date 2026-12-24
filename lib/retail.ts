// Retail fizic: magazin de proximitate, băcănie, pet shop, plafar, magazin de produse neperisabile.
// Se traduce în intrările motorului: bonuri pe zi × bon mediu, cost pe categorii (marjă), stocuri pe categorii (zile stoc, termen furnizori), pierderi.
// TOATE valorile implicite (marje, zile de stoc, pierderi, bon mediu, prețuri echipamente) sunt estimări orientative ale platformei, nu surse verificate.
import { cuInv, cuEchipa, varianteDin } from './continut';
import type { LinieInvestitie, PostPersonal } from './financiar';
import type { Nivel3 } from './modeleDomenii';

export type TipRetail = 'proximitate' | 'bacanie' | 'petshop' | 'plafar' | 'neperisabile';
export type CategorieRetail = {
  id: string; nume: string;
  pondere: number;      // % din vânzări
  marja: number;        // marjă brută, % din prețul de vânzare (fără TVA)
  zileStoc: number;     // câte zile de vânzări ții pe raft și în depozit
  pierderi: number;     // % din marfă pierdută (expirări, furturi, deteriorări)
  sku: number;          // câte produse diferite (coduri) ai în categorie
  tva21: boolean;       // cotă standard de TVA (altfel cotă redusă)
  cheie?: string;       // apare doar dacă răspunsul la întrebarea cu această cheie e „da”
};
export type Intrebare = { id: string; t: string; d: string };
export type ModelRetail = {
  tip: TipRetail;
  categorii: CategorieRetail[];
  raspunsuri: Record<string, boolean>;
  bonuriZi: number; bonMediu: number;
  pctVanzare: number;        // % din suprafață care e zonă de vânzare
  termenFurnizori: number;   // zile
  vitrineFrig: number;
  nivel: Nivel3; cladire: 'gol' | 'amenajat';
  misiuni: Record<string, boolean>;
};

const c = (id: string, nume: string, pondere: number, marja: number, zileStoc: number, pierderi: number, sku: number, tva21: boolean, cheie?: string): CategorieRetail =>
  ({ id, nume, pondere, marja, zileStoc, pierderi, sku, tva21, cheie });

// Categorii de pornire pe tip de magazin; cele cu „cheie” apar doar dacă răspunsul e „da”
export const CATEGORII_TIP: Record<TipRetail, CategorieRetail[]> = {
  proximitate: [
    c('lactate', 'Lactate, mezeluri, ouă', 20, 20, 4, 3, 300, false),
    c('baza', 'Produse de bază (ulei, făină, zahăr, paste)', 15, 15, 21, 0.5, 400, false),
    c('bauturi', 'Apă, sucuri, cafea', 15, 22, 14, 0.5, 300, true),
    c('dulciuri', 'Dulciuri și snacks', 12, 28, 30, 1, 450, false),
    c('igiena', 'Curățenie și igienă', 8, 28, 45, 0.5, 400, true),
    c('alcool', 'Bere, vin, alcool', 12, 22, 21, 0.5, 250, true, 'alcool'),
    c('tutun', 'Țigări', 10, 7, 7, 0, 80, true, 'tutun'),
    c('legume', 'Fructe și legume', 6, 30, 3, 10, 60, false, 'legume'),
    c('paine', 'Pâine și patiserie (coaptă pe loc)', 5, 35, 1, 6, 30, false, 'paine'),
  ],
  bacanie: [
    c('conserve', 'Conserve, paste, uleiuri, sosuri', 25, 30, 90, 0.5, 400, false),
    c('gourmet', 'Produse gourmet și de import', 20, 35, 60, 1, 350, false),
    c('dulciuri', 'Dulciuri artizanale', 10, 35, 30, 2, 150, false),
    c('tejghea', 'Mezeluri și brânzeturi la tejghea', 25, 30, 7, 5, 80, false, 'feliere'),
    c('vin', 'Vinuri și băuturi', 15, 30, 90, 0.5, 200, true, 'vin'),
    c('cafea', 'Cafea și ceai (măcinată pe loc)', 8, 40, 45, 1, 60, false, 'cafea'),
    c('cadou', 'Coșuri și pachete cadou', 7, 40, 30, 1, 30, false, 'cadou'),
  ],
  petshop: [
    c('hrana_uscata', 'Hrană uscată', 40, 25, 45, 0.5, 350, true),
    c('hrana_umeda', 'Hrană umedă și recompense', 20, 30, 60, 1, 400, true),
    c('accesorii', 'Accesorii (lese, jucării, culcușuri)', 15, 50, 120, 1, 600, true),
    c('igiena', 'Igienă și nisip', 10, 30, 45, 0.5, 150, true),
    c('acvaristica', 'Acvaristică (acvarii, filtre, hrană)', 8, 40, 90, 2, 300, true, 'acvaristica'),
    c('animale', 'Animale vii (pești, păsări, rozătoare)', 5, 50, 14, 8, 40, true, 'animale'),
    c('grooming', 'Toaletaj (serviciu)', 10, 80, 0, 0, 5, true, 'grooming'),
  ],
  plafar: [
    c('ceaiuri', 'Ceaiuri și plante', 25, 40, 120, 2, 300, false),
    c('apicole', 'Produse apicole', 15, 30, 90, 0.5, 80, false),
    c('uleiuri', 'Uleiuri esențiale și tincturi', 10, 45, 180, 0.5, 150, true),
    c('suplimente', 'Suplimente alimentare', 25, 30, 120, 1.5, 400, true, 'suplimente'),
    c('cosmetice', 'Cosmetice naturale', 15, 40, 150, 1, 250, true, 'cosmetice'),
    c('bio', 'Alimente bio', 15, 25, 45, 3, 300, false, 'bio'),
  ],
  neperisabile: [
    c('conserve', 'Conserve', 20, 20, 60, 0.5, 200, false),
    c('paste', 'Paste, orez, făină, mălai', 20, 15, 45, 1, 150, false),
    c('ulei', 'Ulei, zahăr, sare', 15, 12, 30, 0.3, 60, false),
    c('bauturi', 'Băuturi', 15, 18, 30, 0.5, 200, true),
    c('detergenti', 'Detergenți și curățenie', 15, 22, 60, 0.3, 250, true, 'detergenti'),
    c('cosmetice', 'Igienă personală', 10, 25, 90, 0.5, 250, true),
    c('engros', 'Vânzări către firme (cantități mari)', 20, 8, 30, 0.3, 0, false, 'engros'),
  ],
};

export const INTREBARI: Record<TipRetail, Intrebare[]> = {
  proximitate: [
    { id: 'alcool', t: 'Vinzi bere, vin, alcool?', d: 'Pentru alcool îți trebuie, de obicei, un acord sau o autorizație de la primărie.' },
    { id: 'tutun', t: 'Vinzi țigări?', d: 'Aduc clienți în fiecare zi, dar marja e foarte mică.' },
    { id: 'legume', t: 'Vinzi fructe și legume?', d: 'Marjă bună, dar pierderi mari: se strică repede.' },
    { id: 'paine', t: 'Coci pâine și patiserie pe loc?', d: 'Ai nevoie de un cuptor; miroase a proaspăt și aduce clienți dimineața.' },
    { id: 'nonstop', t: 'Ești deschis non-stop?', d: 'Mai multe vânzări noaptea, dar dublezi personalul.' },
  ],
  bacanie: [
    { id: 'feliere', t: 'Feliezi mezeluri și brânzeturi la tejghea?', d: 'Vitrină frigorifică, feliator, cântar; ai nevoie de un vânzător la tejghea.' },
    { id: 'vin', t: 'Vinzi vinuri?', d: 'Marjă bună, stoc care stă mult pe raft.' },
    { id: 'cafea', t: 'Macini cafea pe loc?', d: 'Râșniță profesională; clienții revin des.' },
    { id: 'cadou', t: 'Faci coșuri cadou?', d: 'Vând mult de sărbători și pentru firme.' },
  ],
  petshop: [
    { id: 'animale', t: 'Vinzi animale vii (pești, păsări, rozătoare)?', d: 'Cere înregistrare la direcția sanitar-veterinară și îngrijire zilnică; pierderile sunt mai mari.' },
    { id: 'acvaristica', t: 'Ai raion de acvaristică?', d: 'Acvarii de expunere, filtre, plante.' },
    { id: 'grooming', t: 'Oferi toaletaj (grooming)?', d: 'Un serviciu cu marjă mare; ai nevoie de cadă, masă, uscător și un groomer.' },
  ],
  plafar: [
    { id: 'suplimente', t: 'Vinzi suplimente alimentare?', d: 'Cerere mare; verifică dacă produsele sunt notificate legal.' },
    { id: 'cosmetice', t: 'Vinzi cosmetice naturale?', d: 'Marjă bună, stoc care stă mult.' },
    { id: 'bio', t: 'Vinzi alimente bio?', d: 'Se vând mai repede, dar au termen de valabilitate mai scurt.' },
    { id: 'consultant', t: 'Ai un consultant în magazin (de exemplu farmacist sau naturopat)?', d: 'Clienții au încredere și cumpără mai mult; salariu mai mare.' },
  ],
  neperisabile: [
    { id: 'detergenti', t: 'Vinzi detergenți și produse de curățenie?', d: 'Marjă mai bună decât la alimente, stoc care nu se strică.' },
    { id: 'engros', t: 'Vinzi și către firme, în cantități mari?', d: 'Volum mare, marjă mică; ai nevoie de transpalet și depozit.' },
  ],
};
export const NUME_TIP: Record<TipRetail, string> = { proximitate: 'Magazin de proximitate', bacanie: 'Băcănie', petshop: 'Pet shop', plafar: 'Plafar / produse naturiste', neperisabile: 'Magazin de produse neperisabile' };
export const PROGRAM_TIP: Record<TipRetail, { zile: number; ore: number }> = { proximitate: { zile: 7, ore: 15 }, bacanie: { zile: 6, ore: 11 }, petshop: { zile: 7, ore: 11 }, plafar: { zile: 6, ore: 10 }, neperisabile: { zile: 6, ore: 12 } };
const PORNIRE: Record<TipRetail, { bonuri: number; bon: number; termen: number; vitrine: number; mpAmenajare: number }> = {
  proximitate: { bonuri: 250, bon: 35, termen: 14, vitrine: 3, mpAmenajare: 400 },
  bacanie: { bonuri: 70, bon: 85, termen: 30, vitrine: 1, mpAmenajare: 700 },
  petshop: { bonuri: 50, bon: 120, termen: 30, vitrine: 0, mpAmenajare: 450 },
  plafar: { bonuri: 45, bon: 90, termen: 30, vitrine: 0, mpAmenajare: 600 },
  neperisabile: { bonuri: 120, bon: 60, termen: 30, vitrine: 0, mpAmenajare: 300 },
};

export function categoriiPentru(tip: TipRetail, r: Record<string, boolean>, existente?: CategorieRetail[]) {
  const baza = CATEGORII_TIP[tip].filter(x => !x.cheie || r[x.cheie]);
  if (!existente) return baza;
  // păstrează ce a modificat utilizatorul și rândurile adăugate de el
  const ids = new Set(baza.map(x => x.id));
  return [...baza.map(x => existente.find(e => e.id === x.id) ?? x), ...existente.filter(e => !ids.has(e.id) && e.id.startsWith('cat_'))];
}
const RASPUNSURI_TIP: Record<TipRetail, Record<string, boolean>> = { proximitate: { alcool: true, tutun: true, legume: true }, bacanie: { feliere: true, vin: true }, petshop: { acvaristica: true }, plafar: { suplimente: true, cosmetice: true }, neperisabile: { detergenti: true } };
// tipul din cod de la care pornește o variantă adăugată din panou (pentru regulile de echipament)
const BAZA_TIP: Record<string, TipRetail> = {};
export const bazaTip = (t: TipRetail): TipRetail => BAZA_TIP[t] ?? t;
export type VariantaRetail = { categorii: CategorieRetail[]; intrebari: Intrebare[]; raspunsuri: Record<string, boolean>; program: { zile: number; ore: number }; pornire: { bonuri: number; bon: number; termen: number; vitrine: number; mpAmenajare: number } };
export const variantaRetail = (t: TipRetail): VariantaRetail => ({ categorii: CATEGORII_TIP[t], intrebari: INTREBARI[t], raspunsuri: RASPUNSURI_TIP[t], program: PROGRAM_TIP[t], pornire: PORNIRE[t] });
for (const { cheie, baza, v } of varianteDin('retail')) {
  const k = cheie as TipRetail, b = (baza in CATEGORII_TIP ? baza : 'proximitate') as TipRetail;
  const m = { ...variantaRetail(b), ...(v.model as Partial<VariantaRetail> | undefined) };
  CATEGORII_TIP[k] = m.categorii; INTREBARI[k] = m.intrebari; RASPUNSURI_TIP[k] = m.raspunsuri; PROGRAM_TIP[k] = m.program; PORNIRE[k] = m.pornire;
  NUME_TIP[k] = v.nume || NUME_TIP[b]; if (k !== b) BAZA_TIP[k] = b;
}
export function retailNou(tip: TipRetail, mp?: number): ModelRetail {
  const raspunsuri: Record<string, boolean> = { ...RASPUNSURI_TIP[tip] };
  const p = PORNIRE[tip];
  let categorii = categoriiPentru(tip, raspunsuri);
  // dacă spațiul e mic, scădem numărul de produse diferite cât să încapă pe rafturi
  if (mp && mp > 0) {
    const cap = Math.floor(mp * 0.75 / MP_PE_ML) * SKU_PE_ML;
    const tot = categorii.reduce((a, x) => a + x.sku, 0);
    if (tot > cap) categorii = categorii.map(x => ({ ...x, sku: Math.max(x.sku > 0 ? 5 : 0, Math.round(x.sku * cap / tot / 5) * 5) }));
  }
  return { tip, raspunsuri, categorii, bonuriZi: p.bonuri, bonMediu: p.bon, pctVanzare: 75, termenFurnizori: p.termen, vitrineFrig: p.vitrine, nivel: 1, cladire: 'gol', misiuni: {} };
}
const SKU_PE_ML = 30;   // orientativ: ~30 de produse pe metru de raft (5 polițe)
const MP_PE_ML = 1;     // orientativ: gondolă pe două fețe + culoar ≈ 1 mp pentru fiecare metru de raft
export const RETAIL_IMPLICIT = retailNou('proximitate');

// ------- calcule -------
const norm = (m: ModelRetail) => { const s = m.categorii.filter(x => x.pondere > 0); const sp = s.reduce((a, x) => a + x.pondere, 0) || 1; return s.map(x => ({ ...x, w: x.pondere / sp })); };
export function retailCalc(m: ModelRetail, zileLuna: number, mp: number) {
  const cs = norm(m);
  const marja = cs.reduce((a, x) => a + x.marja * x.w, 0);
  const vanzariLuna = m.bonuriZi * m.bonMediu * zileLuna;
  const costLuna = cs.reduce((a, x) => a + vanzariLuna * x.w * (1 - x.marja / 100), 0);
  const costZi = costLuna / 30;
  const zileStoc = costLuna > 0 ? cs.reduce((a, x) => a + x.zileStoc * vanzariLuna * x.w * (1 - x.marja / 100), 0) / costLuna : 0;
  const pierderi = costLuna > 0 ? cs.reduce((a, x) => a + x.pierderi * vanzariLuna * x.w * (1 - x.marja / 100), 0) / costLuna : 0;
  const stoc = costZi * zileStoc;
  const creditFurnizori = costZi * m.termenFurnizori;
  const sku = m.categorii.reduce((a, x) => a + x.sku, 0);
  const mlRaft = Math.ceil(sku / SKU_PE_ML);
  const mpVanzare = mp * m.pctVanzare / 100;
  const mpNecesar = Math.round(mlRaft * MP_PE_ML);
  const pondere21 = Math.round(cs.reduce((a, x) => a + (x.tva21 ? x.w * 100 : 0), 0));
  return { marja, vanzariLuna, costLuna, zileStoc, pierderi, stoc, creditFurnizori, banStoc: Math.max(0, stoc - creditFurnizori), rotatie: zileStoc > 0 ? 365 / zileStoc : 0, sku, mlRaft, mpVanzare, mpNecesar, pondere21, vanzariMp: mpVanzare > 0 ? vanzariLuna / mpVanzare : 0, profitBrutLuna: vanzariLuna - costLuna };
}
// Pe motor: fiecare categorie e un „produs” cu prețul bonului mediu și costul după marja categoriei
export function retailMeniu(m: ModelRetail) {
  return norm(m).map((x, i) => ({ id: 930 + i, nume: x.nume, pret: m.bonMediu, cost: Math.round(m.bonMediu * (1 - x.marja / 100) * 100) / 100, mix_pct: Math.round(x.w * 1000) / 10 }));
}
// Stocurile pe categorii (pentru capitalul blocat și creditul furnizorilor din cash-flow)
export function retailStocuri(m: ModelRetail) {
  const cs = norm(m); const tot = cs.reduce((a, x) => a + x.w * (1 - x.marja / 100), 0) || 1;
  return cs.filter(x => x.zileStoc > 0).map((x, i) => ({ id: i + 1, categorie: x.nume, pct_din_marfa: Math.round(x.w * (1 - x.marja / 100) / tot * 1000) / 10, zile_stoc: x.zileStoc, pierderi_pct: x.pierderi, termen_plata_zile: m.termenFurnizori }));
}

export function retailPersonal(m: ModelRetail, program: { zile: number; ore: number }): PostPersonal[] {
  const ore = m.raspunsuri.nonstop ? 24 : program.ore;
  const schimburi = ore > 16 ? 3 : ore > 9 ? 2 : 1;
  const bonOra = m.bonuriZi / Math.max(1, ore);
  const peSchimb = Math.max(1, Math.ceil(bonOra / 25));
  const acoperire = program.zile > 5 ? 1.3 : 1;     // zilele libere ale angajaților
  const p: PostPersonal[] = [
    { id: 'r_sef', nume: 'Șef de magazin / gestionar', nr: 1, brut: 5500, origine: 'estimat', zona: 'conducere', nota: 'Poate fi proprietarul; ține recepția mărfii și inventarul.' },
    { id: 'r_casier', nume: 'Vânzător-casier', nr: Math.max(1, Math.round(peSchimb * schimburi * acoperire)), brut: 4325, origine: 'estimat', zona: 'altele', nota: `Orientativ, un casier la ~25 de bonuri pe oră, ${schimburi} ture.` },
  ];
  if (m.raspunsuri.feliere) p.push({ id: 'r_tejghea', nume: 'Vânzător la tejghea', nr: Math.round(schimburi * acoperire), brut: 4500, origine: 'estimat', zona: 'altele' });
  if (m.raspunsuri.grooming) p.push({ id: 'r_groomer', nume: 'Groomer', nr: 1, brut: 5000, origine: 'estimat', zona: 'altele' });
  if (m.raspunsuri.consultant) p.push({ id: 'r_consultant', nume: 'Consultant (farmacist / naturopat)', nr: 1, brut: 6500, origine: 'estimat', zona: 'altele' });
  if (m.raspunsuri.engros) p.push({ id: 'r_depozit', nume: 'Lucrător depozit / livrări', nr: 1, brut: 4500, origine: 'estimat', zona: 'ajutor' });
  return cuEchipa(p);
}

export const GRUPURI_RETAIL = [
  { id: 'amenajare', nume: 'Amenajare spațiu', reperLei: null },
  { id: 'mobilier', nume: 'Rafturi și mobilier comercial', reperLei: null },
  { id: 'frig', nume: 'Frig și echipamente', reperLei: null },
  { id: 'casa', nume: 'Case de marcat, gestiune, siguranță', reperLei: null },
  { id: 'stoc', nume: 'Stoc inițial de marfă', reperLei: null },
  { id: 'acte', nume: 'Acte, autorizații și lansare', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

type L = Omit<LinieInvestitie, 'valoare'>;
export function devizRetail(m: ModelRetail, mp: number, zileLuna: number, program: { zile: number; ore: number }): LinieInvestitie[] {
  const out: L[] = [];
  const add = (id: string, grup: string, nume: string, cant: number, pu: number, nota: string, unitate = 'buc') => { if (cant > 0 && pu > 0) out.push({ id: 'g_' + id, grup, nume, cant: Math.round(cant * 10) / 10, pu: Math.round(pu), unitate, origine: 'estimat', nota }); };
  const pick = (a: [number, number, number]) => a[m.nivel];
  const k = retailCalc(m, zileLuna, mp);
  const r = m.raspunsuri;
  const nrCase = Math.max(1, Math.ceil((m.bonuriZi / Math.max(1, r.nonstop ? 24 : program.ore)) / 25));
  if (m.cladire === 'gol') {
    add('amenajare', 'amenajare', 'Amenajare (pardoseală, pereți, tavan, iluminat)', mp, PORNIRE[m.tip].mpAmenajare * [0.75, 1, 1.5][m.nivel], 'Pe mp; estimare cu materiale și manoperă.', 'mp');
    add('instalatii', 'amenajare', 'Instalații electrice pentru frig și case', 1, 6000 + m.vitrineFrig * 1500, 'Frigiderele cer circuite separate.');
  }
  add('rafturi', 'mobilier', 'Rafturi tip gondolă și de perete', k.mlRaft, pick([450, 650, 1000]), `Pe metru de raft, pentru ${k.sku} de produse (circa 30 pe metru).`, 'ml');
  add('tejghea_casa', 'mobilier', 'Tejghea de casă', nrCase, pick([2500, 4000, 7000]), 'Una pe casă.');
  add('cosuri', 'mobilier', 'Coșuri și cărucioare', 1, bazaTip(m.tip) === 'proximitate' || bazaTip(m.tip) === 'neperisabile' ? 2500 : 1000, 'Estimare.');
  add('vitrine', 'frig', 'Vitrine și frigidere comerciale', m.vitrineFrig, 9000, 'Estimare pe bucată; verifică și consumul de curent.');
  if (bazaTip(m.tip) === 'proximitate') add('lada', 'frig', 'Ladă congelare', 1, 4500, 'Pentru înghețată și congelate.');
  if (r.feliere) { add('vitrina_tejghea', 'frig', 'Vitrină frigorifică de tejghea', 1, 18000, 'Estimare.'); add('feliator', 'frig', 'Feliator profesional și cântar cu etichete', 1, 9000, 'Estimare.'); }
  if (r.cafea) add('rasnita', 'frig', 'Râșniță profesională de cafea', 1, 7000, 'Estimare.');
  if (r.paine) add('cuptor', 'frig', 'Cuptor pentru coacere pe loc (bake-off)', 1, 25000, 'Estimare; poate cere aviz sanitar separat.');
  if (r.acvaristica) add('acvarii', 'frig', 'Acvarii de expunere cu filtrare', 1, 15000, 'Estimare.');
  if (r.animale) add('custi', 'frig', 'Cuști și terarii pentru animale', 1, 6000, 'Estimare.');
  if (r.grooming) add('grooming', 'frig', 'Cadă, masă de toaletaj, uscător profesional', 1, 15000, 'Estimare.');
  if (r.engros) add('transpalet', 'frig', 'Transpalet și rafturi de depozit', 1, 9000, 'Estimare.');
  if (bazaTip(m.tip) === 'plafar' || bazaTip(m.tip) === 'neperisabile' || bazaTip(m.tip) === 'petshop') add('cantar', 'frig', 'Cântar comercial', 1, 1500, 'Pentru vrac.');
  add('case', 'casa', 'Casă de marcat cu scanner și cititor de card', nrCase, 3500, 'Pe casă.');
  add('gestiune', 'casa', 'Program de gestiune a stocurilor (instalare și preluare produse)', 1, 2000 + k.sku * 1, 'Introducerea codurilor durează; unele programe se plătesc lunar.');
  add('camere', 'casa', 'Camere video și sistem antifurt la ușă', 1, pick([4000, 7000, 12000]), 'Ajută la scăderea furturilor.');
  add('firma', 'casa', 'Firmă luminoasă și colantare', 1, pick([3000, 6000, 12000]), 'Poate cere aviz de la primărie.');
  add('stoc', 'stoc', 'Stoc inițial de marfă', 1, Math.round(k.stoc), `Circa ${Math.round(k.zileStoc)} zile de vânzări la preț de achiziție. Furnizorii îți dau termen de plată de ${m.termenFurnizori} zile, deci o parte o plătești după deschidere.`);
  add('acte', 'acte', 'Acte, avize (sanitar, sanitar-veterinar, primărie)', 1, (r.alcool ? 2500 : 0) + (r.animale ? 1500 : 0) + 1500, 'Depind de ce vinzi; întreabă la primărie, DSP și DSVSA.');
  add('srl', 'acte', 'Înființare firmă, acte și consultanță', 1, 1500, 'Estimare.');
  add('lansare', 'acte', 'Lansare (pliante, oferte de deschidere)', 1, 3000, 'Estimare.');
  return cuInv(out.map(l => ({ ...l, valoare: Math.round((l.cant ?? 1) * (l.pu ?? 0)) })) as LinieInvestitie[]);
}
