// Modele de calcul pentru Pensiune și Salon. Se traduc în aceleași intrări ale motorului
// (clienți pe zi, „meniu” cu preț și cost, cheltuieli, personal, investiție), deci motorul nu se schimbă.
// TOATE valorile implicite sunt estimări orientative ale platformei, nu surse verificate.
import { cuInv, cuEchipa } from './continut';
import type { LinieInvestitie, PostPersonal } from './financiar';

export type Nivel3 = 0 | 1 | 2; // economic / mediu / premium (sau 2–3–4 stele)
export type TipCladire = 'nou' | 'renovare' | 'amenajat';

// ---------------- PENSIUNE ----------------
export type TipCamera = { id: string; nume: string; nr: number; tarif: number; persoane: number };
export type ModelPensiune = {
  camere: TipCamera[];
  ocupare: number;           // % mediu pe an
  sejur: number;             // nopți pe rezervare
  micDejun: { activ: boolean; inclus: boolean; pret: number; cost: number };
  costNoapte: { curatenie: number; consumabile: number; utilitati: number };
  platforme: { pondere: number; comision: number }; // % din rezervări prin platforme, comision %
  cladire: TipCladire; proprie: boolean; nivel: Nivel3;
  locuriMicDejun: number; parcare: number; curte: boolean;
  misiuni: Record<string, boolean>;
};

export const PENSIUNE_IMPLICIT: ModelPensiune = {
  camere: [
    { id: 'dubla', nume: 'Cameră dublă', nr: 6, tarif: 280, persoane: 2 },
    { id: 'familie', nume: 'Cameră de familie / apartament', nr: 2, tarif: 420, persoane: 4 },
  ],
  ocupare: 50, sejur: 2,
  micDejun: { activ: true, inclus: true, pret: 40, cost: 18 },
  costNoapte: { curatenie: 35, consumabile: 10, utilitati: 20 },
  platforme: { pondere: 60, comision: 15 },
  cladire: 'renovare', proprie: true, nivel: 1,
  locuriMicDejun: 16, parcare: 8, curte: true, misiuni: {},
};

export const totalCamere = (m: ModelPensiune) => m.camere.reduce((a, c) => a + (Number(c.nr) || 0), 0);

// Nopți ocupate pe zi = „clienți pe zi” pentru motor; o „comandă” = o noapte de cameră
export function pensiuneMeniu(m: ModelPensiune) {
  const tot = totalCamere(m) || 1;
  const cost = m.costNoapte.curatenie + m.costNoapte.consumabile + m.costNoapte.utilitati;
  return m.camere.filter(c => c.nr > 0).map((c, i) => {
    const md = m.micDejun.activ ? c.persoane * (m.micDejun.inclus ? 0 : m.micDejun.pret) : 0;
    const mdCost = m.micDejun.activ ? c.persoane * m.micDejun.cost : 0;
    return { id: 900 + i, nume: `Noapte: ${c.nume}`, pret: (Number(c.tarif) || 0) + md, cost: cost + mdCost, mix_pct: Math.round(((c.nr || 0) / tot) * 1000) / 10 };
  });
}
export const pensiuneClienti = (m: ModelPensiune) => Math.round(totalCamere(m) * (m.ocupare / 100) * 10) / 10;
export const comisionPlatformePct = (m: ModelPensiune) => Math.round((m.platforme.pondere / 100) * m.platforme.comision * 10) / 10;

export function pensiunePersonal(m: ModelPensiune): PostPersonal[] {
  const cam = totalCamere(m);
  const p: PostPersonal[] = [
    { id: 'p_admin', nume: 'Administrator / recepție', nr: cam > 12 ? 2 : 1, brut: 5200, origine: 'estimat', zona: 'conducere', nota: 'Poate fi proprietarul; recepția se acoperă prin rotație.' },
    { id: 'p_camerista', nume: 'Cameristă', nr: Math.max(1, Math.ceil(cam / 8)), brut: 4325, origine: 'estimat', zona: 'ajutor', nota: 'Orientativ, o cameristă la circa 8 camere.' },
  ];
  if (m.micDejun.activ && cam > 10) p.push({ id: 'p_bucatar', nume: 'Bucătar (mic dejun)', nr: 1, brut: 5600, origine: 'estimat', zona: 'bucatarie', nota: 'La pensiunile mici, micul dejun îl face de obicei proprietarul sau cameristă.' });
  if (cam > 12 || m.curte) p.push({ id: 'p_intretinere', nume: 'Întreținere și grădină', nr: 1, brut: 4325, origine: 'estimat', zona: 'ajutor' });
  return cuEchipa(p);
}

// ---------------- SALON ----------------
export type TipPost = 'coafura' | 'barber' | 'manichiura' | 'cosmetica' | 'masaj';
export const NUME_POST: Record<TipPost, string> = { coafura: 'Coafură', barber: 'Frizerie / barber', manichiura: 'Manichiură / pedichiură', cosmetica: 'Cosmetică', masaj: 'Masaj' };
export type Serviciu = { id: string; post: TipPost; nume: string; pret: number; durata: number; cost: number; pondere: number };
export type ModelSalon = {
  posturi: Record<TipPost, number>;
  servicii: Serviciu[];
  ocupare: number;            // % din timpul posturilor ocupat cu programări
  plata: 'comision' | 'salariu'; comision: number; salariuStilist: number;
  produse: { vanzariLuna: number; adaos: number };
  cladire: TipCladire; nivel: Nivel3; receptie: boolean;
  misiuni: Record<string, boolean>;
};
export const SALON_IMPLICIT: ModelSalon = {
  posturi: { coafura: 3, barber: 0, manichiura: 2, cosmetica: 1, masaj: 0 },
  servicii: [
    { id: 's1', post: 'coafura', nume: 'Tuns damă', pret: 120, durata: 45, cost: 6, pondere: 35 },
    { id: 's2', post: 'coafura', nume: 'Vopsit + coafat', pret: 280, durata: 120, cost: 55, pondere: 25 },
    { id: 's3', post: 'coafura', nume: 'Coafat / brushing', pret: 90, durata: 40, cost: 5, pondere: 40 },
    { id: 's4', post: 'manichiura', nume: 'Manichiură semipermanentă', pret: 130, durata: 75, cost: 15, pondere: 60 },
    { id: 's5', post: 'manichiura', nume: 'Pedichiură', pret: 150, durata: 60, cost: 15, pondere: 40 },
    { id: 's6', post: 'cosmetica', nume: 'Tratament facial', pret: 220, durata: 60, cost: 35, pondere: 70 },
    { id: 's7', post: 'cosmetica', nume: 'Epilare', pret: 90, durata: 30, cost: 10, pondere: 30 },
    { id: 's8', post: 'barber', nume: 'Tuns bărbați', pret: 70, durata: 30, cost: 3, pondere: 70 },
    { id: 's9', post: 'barber', nume: 'Barbă', pret: 50, durata: 20, cost: 3, pondere: 30 },
    { id: 's10', post: 'masaj', nume: 'Masaj de relaxare', pret: 180, durata: 60, cost: 10, pondere: 100 },
  ],
  ocupare: 60, plata: 'comision', comision: 40, salariuStilist: 5500,
  produse: { vanzariLuna: 2000, adaos: 60 },
  cladire: 'renovare', nivel: 1, receptie: true, misiuni: {},
};

export const totalPosturi = (m: ModelSalon) => (Object.values(m.posturi) as number[]).reduce((a, x) => a + (Number(x) || 0), 0);

// Programări posibile pe zi pe tip de post și ponderea fiecărui serviciu
export function salonCalc(m: ModelSalon, oreZi: number) {
  const tipuri = (Object.keys(m.posturi) as TipPost[]).filter(t => m.posturi[t] > 0);
  let total = 0, max = 0;
  const pe: { serv: Serviciu; nr: number }[] = [];
  for (const t of tipuri) {
    const s = m.servicii.filter(x => x.post === t && x.pondere > 0);
    const sp = s.reduce((a, x) => a + x.pondere, 0) || 1;
    const durMedie = s.reduce((a, x) => a + x.durata * (x.pondere / sp), 0) || 60;
    const maxT = (m.posturi[t] * oreZi * 60) / durMedie;
    const nrT = maxT * (m.ocupare / 100);
    max += maxT; total += nrT;
    for (const x of s) pe.push({ serv: x, nr: nrT * (x.pondere / sp) });
  }
  return { programari: Math.round(total * 10) / 10, maxProgramari: Math.round(max), pe };
}
export function salonMeniu(m: ModelSalon, oreZi: number) {
  const { pe, programari } = salonCalc(m, oreZi);
  const t = programari || 1;
  return pe.map((x, i) => ({ id: 950 + i, nume: x.serv.nume, pret: x.serv.pret, cost: x.serv.cost, mix_pct: Math.round((x.nr / t) * 1000) / 10 }));
}
export function salonPersonal(m: ModelSalon): PostPersonal[] {
  const p: PostPersonal[] = [{ id: 'sl_manager', nume: 'Proprietar / manager', nr: 1, brut: 4325, origine: 'estimat', zona: 'conducere', nota: 'Te plătești și pe tine, cel puțin la salariul minim.' }];
  if (m.receptie || totalPosturi(m) >= 5) p.push({ id: 'sl_receptie', nume: 'Recepție / programări', nr: 1, brut: 4500, origine: 'estimat', zona: 'sala' });
  if (m.plata === 'salariu') {
    for (const t of Object.keys(m.posturi) as TipPost[]) if (m.posturi[t] > 0)
      p.push({ id: 'sl_' + t, nume: `Specialist ${NUME_POST[t].toLowerCase()}`, nr: m.posturi[t], brut: m.salariuStilist, origine: 'estimat', zona: 'altele' });
  } else {
    for (const t of Object.keys(m.posturi) as TipPost[]) if (m.posturi[t] > 0)
      p.push({ id: 'sl_' + t, nume: `Specialist ${NUME_POST[t].toLowerCase()} (contract minim; restul prin comision)`, nr: m.posturi[t], brut: 4325, origine: 'estimat', zona: 'altele', nota: 'Pe lângă salariul minim, primește comisionul din servicii (vezi Cheltuieli).' });
  }
  return cuEchipa(p);
}

// ---------------- DEVIZE ----------------
type L = Omit<LinieInvestitie, 'valoare'>;
const fin = (lst: L[]) => lst.filter(l => (l.cant ?? 0) > 0 && (l.pu ?? 0) > 0).map(l => ({ ...l, valoare: Math.round((l.cant ?? 1) * (l.pu ?? 0)) })) as LinieInvestitie[];
const mk = (out: L[]) => (id: string, grup: string, nume: string, cant: number, pu: number, nota: string, unitate = 'buc') =>
  out.push({ id: 'g_' + id, grup, nume, cant: Math.round(cant * 10) / 10, pu: Math.round(pu), unitate, origine: 'estimat', nota });

export const GRUPURI_PENSIUNE = [
  { id: 'proiectare', nume: 'Proiectare, avize și clasificare', reperLei: null },
  { id: 'constructie', nume: 'Construcție și lucrări de bază', reperLei: null },
  { id: 'instalatii', nume: 'Instalații', reperLei: null },
  { id: 'camere', nume: 'Camere (mobilier, băi, lenjerii)', reperLei: null },
  { id: 'comune', nume: 'Recepție, spații comune și mic dejun', reperLei: null },
  { id: 'exterior', nume: 'Exterior: curte, parcare, firmă', reperLei: null },
  { id: 'siguranta', nume: 'Siguranță la incendiu și consumabile inițiale', reperLei: null },
  { id: 'sisteme', nume: 'Sisteme, acte și lansare', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

export function devizPensiune(m: ModelPensiune, mp: number): LinieInvestitie[] {
  const out: L[] = []; const add = mk(out);
  const n = m.nivel; const pick = (a: [number, number, number]) => a[n];
  const cam = totalCamere(m);
  const paturi = m.camere.reduce((a, c) => a + c.nr * Math.ceil(c.persoane / 2), 0);
  const persoane = m.camere.reduce((a, c) => a + c.nr * c.persoane, 0);
  const nou = m.cladire === 'nou', amenajat = m.cladire === 'amenajat';
  if (nou) {
    add('proiect', 'proiectare', 'Proiect complet clădire (arhitectură, structură, instalații)', 1, 30000 + mp * 60, 'Estimare largă; cere oferte de la birouri de proiectare.');
    add('topo', 'proiectare', 'Studiu topografic și geotehnic', 1, 6000, 'Cerute de obicei pentru autorizația de construire.');
    add('ac', 'proiectare', 'Certificat de urbanism, autorizație de construire, taxe', 1, 10000, 'Depind de valoarea lucrărilor și de primărie.');
    add('fundatie', 'constructie', 'Fundație și structură de rezistență', mp, pick([1500, 1900, 2400]), 'Estimare pe mp construit; depinde mult de teren.', 'mp');
    add('acoperis', 'constructie', 'Acoperiș și izolație', Math.round(mp / 2), pick([550, 750, 1000]), 'Pe mp de acoperiș (clădire cu etaj, orientativ).', 'mp');
    add('inchideri', 'constructie', 'Pereți exteriori, termoizolație și tâmplărie', 1, mp * pick([900, 1200, 1700]), 'Ferestre și uși incluse.');
    add('racorduri', 'constructie', 'Racorduri la utilități (apă, canal, curent, gaz)', 1, 30000, 'Variază mult după distanța până la rețele.');
  } else if (!amenajat) {
    add('proiect', 'proiectare', 'Proiect de amenajare și documentație pentru avize', 1, 8000 + cam * 400, 'Depinde de ce avize cere primăria.');
    add('reparatii', 'constructie', 'Reparații, recompartimentări și uși', cam, pick([4000, 6000, 9000]), 'Pe cameră, materiale și manoperă.', 'cameră');
  }
  add('clasificare', 'proiectare', 'Certificat de clasificare turistică și avize (ISU, DSP)', 1, 3000, 'Clasificarea în stele sau flori se cere la autoritatea de turism; verifică cerințele pentru categoria dorită.');
  if (!amenajat) {
    add('electric', 'instalatii', 'Instalație electrică (pe cameră și spații comune)', cam + 3, nou ? 4500 : 3200, 'Materiale și manoperă.', 'zonă');
    add('sanitar', 'instalatii', 'Apă, canalizare și apă caldă (centrală sau boiler mare)', 1, 15000 + cam * 1500, 'Fiecare cameră cu baie proprie.');
    add('incalzire', 'instalatii', 'Încălzire (calorifere sau pardoseală)', cam + 3, pick([2500, 3500, 5000]), 'Pe cameră și spațiu comun.', 'zonă');
  }
  add('ac_camere', 'instalatii', 'Aer condiționat în camere', cam, 3500, 'Cu montaj.', 'cameră');
  if (!amenajat) add('baie', 'camere', 'Baie în cameră (obiecte sanitare, duș, faianță, montaj)', cam, pick([7000, 10000, 16000]), 'Materiale și manoperă pe baie.', 'baie');
  add('pat', 'camere', 'Paturi cu saltea', paturi, pick([2200, 3500, 6000]), 'Pat dublu sau două single.', 'pat');
  add('mobilier_cam', 'camere', 'Mobilier cameră (dulap, noptiere, birou, scaun, oglindă)', cam, pick([3000, 5000, 9000]), 'Pe cameră.', 'cameră');
  add('tv', 'camere', 'Televizor și minifrigider', cam, pick([1500, 2200, 3500]), 'Pe cameră.', 'cameră');
  add('lenjerii', 'camere', 'Lenjerii (3 seturi pe pat), pături, perne', paturi * 3, pick([250, 380, 600]), 'Un set pe pat, unul la spălat, unul de rezervă.', 'set');
  add('prosoape', 'camere', 'Prosoape (4 pe persoană)', persoane * 4, pick([45, 70, 120]), 'Estimare.', 'buc');
  add('decor_cam', 'camere', 'Perdele, iluminat și decor cameră', cam, pick([1200, 2000, 4000]), 'Pe cameră.', 'cameră');
  add('receptie', 'comune', 'Mobilier recepție și living', 1, pick([5000, 9000, 18000]), 'Estimare.');
  if (m.micDejun.activ) {
    add('bucatarie', 'comune', 'Bucătărie pentru mic dejun (aragaz, cuptor, frigidere, chiuvete, hotă, mașină de vase)', 1, pick([25000, 38000, 55000]), 'Bucătăria are nevoie de aviz sanitar, chiar și doar pentru mic dejun.');
    add('sala_md', 'comune', 'Mobilier sală mic dejun', m.locuriMicDejun, pick([300, 500, 900]), 'Pe loc.', 'loc');
    add('vesela_md', 'comune', 'Veselă, tacâmuri, pahare (cu rezervă)', Math.ceil(m.locuriMicDejun * 1.5), 90, 'Seturi pe loc.', 'set');
  }
  add('spalatorie', 'comune', 'Mașină de spălat și uscător profesional pentru lenjerii', cam > 10 ? 2 : 1, 9000, 'Alternativ, spălătorie externă (cost lunar).');
  if (m.curte) add('curte', 'exterior', 'Amenajare curte (mobilier exterior, iluminat, plante)', 1, pick([8000, 15000, 30000]), 'Estimare.');
  if (m.parcare > 0) add('parcare', 'exterior', 'Parcare (pietriș sau pavaj, marcaje)', m.parcare, pick([1500, 2500, 4000]), 'Pe loc de parcare.', 'loc');
  add('firma', 'exterior', 'Firmă și semnalistică', 1, pick([2500, 5000, 10000]), 'Poate cere aviz de la primărie.');
  add('detectie', 'siguranta', 'Detectoare de fum și semnalizare de evacuare', cam + 3, 450, 'Cerințele exacte le stabilește evaluarea ISU.', 'zonă');
  add('stingatoare', 'siguranta', 'Stingătoare, hidranți interiori dacă e cazul, trusă de prim ajutor', 1, 2000 + cam * 150, 'Estimare.');
  add('consumabile', 'siguranta', 'Consumabile inițiale (cosmetice de baie, detergenți, hârtie)', 1, cam * 300, 'Stoc pentru prima lună.');
  add('site', 'sisteme', 'Site cu rezervări, fotografii profesionale, listare pe platforme', 1, 6000, 'Fotografiile bune contează mult pe platformele de rezervări.');
  add('pms', 'sisteme', 'Program de gestiune rezervări și casă de marcat', 1, 3000, 'Unele programe se plătesc lunar.');
  add('srl', 'sisteme', 'Înființare firmă, acte și consultanță', 1, 1500, 'Estimare.');
  add('lansare', 'sisteme', 'Marketing de lansare', 1, 5000, 'Estimare.');
  return cuInv(fin(out));
}

export const GRUPURI_SALON = [
  { id: 'proiectare', nume: 'Proiectare și avize', reperLei: null },
  { id: 'amenajare', nume: 'Amenajare și instalații', reperLei: null },
  { id: 'posturi', nume: 'Echipamente pe posturi', reperLei: null },
  { id: 'comune', nume: 'Recepție, așteptare, sterilizare', reperLei: null },
  { id: 'siguranta', nume: 'Produse și consumabile inițiale', reperLei: null },
  { id: 'sisteme', nume: 'Sisteme, acte și lansare', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

export function devizSalon(m: ModelSalon): LinieInvestitie[] {
  const out: L[] = []; const add = mk(out);
  const n = m.nivel; const pick = (a: [number, number, number]) => a[n];
  const P = m.posturi; const tot = totalPosturi(m);
  const spalatoare = Math.ceil((P.coafura + P.barber) / 2);
  if (m.cladire !== 'amenajat') {
    add('proiect', 'proiectare', 'Proiect de amenajare și documentație pentru aviz sanitar', 1, 4000, 'Saloanele au nevoie de obicei de aviz sau notificare DSP; verifică.');
    add('electric', 'amenajare', 'Instalație electrică (prize la fiecare post, iluminat)', tot + 2, 1600, 'Materiale și manoperă pe zonă.', 'zonă');
    add('apa', 'amenajare', 'Puncte de apă (spălătoare, chiuvete, toaletă)', spalatoare + 3, 1100, 'Materiale și manoperă.', 'punct');
    add('finisaje', 'amenajare', 'Finisaje (pardoseală, pereți, tavan) cu manoperă', 1, pick([15000, 28000, 55000]), 'Estimare pentru un salon mic sau mediu.');
    add('toaleta', 'amenajare', 'Toaletă clienți', 1, pick([4500, 7000, 12000]), 'Estimare.');
  }
  add('iluminat', 'amenajare', 'Iluminat profesional (lumină neutră la posturi)', tot + 2, pick([300, 550, 1100]), 'Contează mult la vopsit și machiaj.');
  add('ac', 'amenajare', 'Aer condiționat și ventilație', 1, pick([4500, 6500, 10000]), 'Vopselele și oja cer aer proaspăt.');
  if (P.coafura + P.barber > 0) {
    add('scaun_coafor', 'posturi', 'Scaune hidraulice coafură / barber', P.coafura + P.barber, pick([1800, 3000, 6000]), 'Pe post.');
    add('statie', 'posturi', 'Stație cu oglindă și blat', P.coafura + P.barber, pick([1500, 2500, 5000]), 'Pe post.');
    add('spalator', 'posturi', 'Spălător cu scaun', spalatoare, pick([3500, 5000, 9000]), 'Unul la două posturi de coafură, orientativ.');
    add('aparatura_coafura', 'posturi', 'Uscătoare, plăci, ondulatoare, mașini de tuns, cărucioare', P.coafura + P.barber, pick([1500, 2500, 4000]), 'Pe post.');
  }
  if (P.manichiura > 0) add('post_manichiura', 'posturi', 'Post manichiură (masă, scaune, lampă UV, freză, aspirator praf)', P.manichiura, pick([2500, 4000, 7000]), 'Pe post.');
  if (P.manichiura > 0) add('pedichiura', 'posturi', 'Fotoliu de pedichiură', Math.ceil(P.manichiura / 2), pick([3000, 6000, 12000]), 'Estimare.');
  if (P.cosmetica > 0) add('post_cosmetica', 'posturi', 'Post cosmetică (pat, aparat facial, lampă lupă, cărucior)', P.cosmetica, pick([7000, 12000, 25000]), 'Aparatura avansată costă mult mai mult.');
  if (P.masaj > 0) add('post_masaj', 'posturi', 'Cabină masaj (pat, încălzitor prosoape, uleiuri)', P.masaj, pick([3500, 6000, 12000]), 'Pe cabină.');
  if (m.receptie) add('receptie', 'comune', 'Recepție și zonă de așteptare', 1, pick([4000, 8000, 15000]), 'Estimare.');
  add('sterilizare', 'comune', 'Sterilizator (autoclav) și dulap UV pentru instrumente', 1, 6500, 'Instrumentele care pot atinge sângele trebuie sterilizate; verifică cerințele DSP.');
  add('spalatorie', 'comune', 'Mașină de spălat și uscător pentru prosoape', 1, 3500, 'Estimare.');
  add('produse', 'siguranta', 'Stoc inițial de produse (vopsele, ojă, cosmetice, consumabile)', tot, 2000, 'Pe post.', 'post');
  add('textile', 'siguranta', 'Prosoape, halate, pelerine', tot * 10, 40, 'Estimare.');
  add('site', 'sisteme', 'Programări online, site și fotografii', 1, 3000, 'Unele aplicații de programări se plătesc lunar.');
  add('casa', 'sisteme', 'Casă de marcat și POS', 1, 2400, 'Estimare.');
  add('srl', 'sisteme', 'Înființare firmă, acte și consultanță', 1, 1500, 'Estimare.');
  add('lansare', 'sisteme', 'Marketing de lansare', 1, 4000, 'Estimare.');
  return cuInv(fin(out));
}
