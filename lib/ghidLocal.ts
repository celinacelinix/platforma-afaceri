// Ghidul "Localul tău": întrebări despre spațiu -> listă de investiție generată.
// TOATE prețurile de aici sunt estimări orientative ale platformei (nu oferte, nu surse verificate).
import type { LinieInvestitie } from './financiar';

export type TipSpatiu = 'nou' | 'renovare_restaurant' | 'renovare_alt' | 'amenajat';
export type Nivel = 'economic' | 'mediu' | 'premium';
export type Stare = 'ok' | 'refac';

export type LocalCfg = {
  completat: boolean;
  spatiu: TipSpatiu;
  zone: { sala: number; bucatarie: number; depozit: number; bar: number; toalete: number; personal: number };
  stare: { electrica: Stare; apa: Stare; gaz: Stare | 'nu'; ventilatie: Stare; clima: Stare };
  fatada: boolean; firma: boolean;
  terasa: { pergola: boolean; pardoseala: boolean };
  proiectant: boolean; designer: boolean;
  finisaje: Nivel;
  meniu: { gratar: boolean; pizza: boolean; prajeli: boolean; patiserie: boolean };
  bar: { cafea: 0 | 1 | 2; cocktail: boolean; draft: boolean };
  flux: Record<string, boolean>;
  misiuni: Record<string, boolean>;
};

export function zoneImplicite(mp: number) {
  const r = (p: number) => Math.max(1, Math.round(mp * p));
  return { sala: r(0.55), bucatarie: r(0.22), depozit: r(0.08), bar: r(0.06), toalete: r(0.06), personal: r(0.03) };
}

export function localImplicit(mp: number, concept: string): LocalCfg {
  const c = concept.toLowerCase();
  const cafenea = /cafe|brunch/.test(c);
  const pizza = /pizz/.test(c);
  const fast = /fast|street|burger/.test(c);
  return {
    completat: false,
    spatiu: 'renovare_alt',
    zone: zoneImplicite(mp),
    stare: { electrica: 'refac', apa: 'refac', gaz: 'nu', ventilatie: 'refac', clima: 'refac' },
    fatada: false, firma: true,
    terasa: { pergola: false, pardoseala: false },
    proiectant: true, designer: false,
    finisaje: 'mediu',
    meniu: { gratar: !cafenea, pizza, prajeli: fast || !cafenea, patiserie: cafenea },
    bar: { cafea: cafenea ? 2 : 1, cocktail: false, draft: !cafenea },
    flux: {}, misiuni: {},
  };
}

export function normalizeazaLocal(x: Partial<LocalCfg> | null | undefined, mp: number, concept: string): LocalCfg {
  const d = localImplicit(mp, concept);
  if (!x) return d;
  return {
    ...d, ...x,
    zone: { ...d.zone, ...(x.zone ?? {}) }, stare: { ...d.stare, ...(x.stare ?? {}) },
    terasa: { ...d.terasa, ...(x.terasa ?? {}) }, meniu: { ...d.meniu, ...(x.meniu ?? {}) },
    bar: { ...d.bar, ...(x.bar ?? {}) }, flux: x.flux ?? {}, misiuni: x.misiuni ?? {},
  };
}

export const GRUPURI_GHID = [
  { id: 'proiectare', nume: 'Proiectare și avize pentru lucrări', reperLei: null },
  { id: 'constructie', nume: 'Construcție și lucrări de bază', reperLei: null },
  { id: 'instalatii', nume: 'Instalații', reperLei: null },
  { id: 'amenajare', nume: 'Finisaje și amenajare interioară', reperLei: null },
  { id: 'exterior', nume: 'Fațadă, firmă și terasă', reperLei: null },
  { id: 'bucatarie', nume: 'Echipamente bucătărie', reperLei: null },
  { id: 'refrigerare', nume: 'Refrigerare și depozitare', reperLei: null },
  { id: 'bar', nume: 'Bar și cafea', reperLei: null },
  { id: 'mobilier', nume: 'Mobilier sală', reperLei: null },
  { id: 'vesela', nume: 'Veselă, vase de gătit și ustensile', reperLei: null },
  { id: 'siguranta', nume: 'Siguranță alimentară și consumabile inițiale', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

// Zonele uzuale ale fluxului tehnologic (orientativ; cerințele exacte le stabilește proiectantul și DSP/DSVSA)
export const ZONE_FLUX = [
  { id: 'receptie', t: 'Recepția mărfii', d: 'Loc unde verifici marfa la primire, separat de zona de preparare.' },
  { id: 'dep_uscat', t: 'Depozitare uscată', d: 'Rafturi pentru produse neperisabile, departe de căldură și umezeală.' },
  { id: 'dep_frig', t: 'Depozitare la rece și congelat', d: 'Frigidere și congelatoare separate pe categorii (carne, lactate, legume).' },
  { id: 'prep_leg', t: 'Pregătire legume', d: 'Masă și chiuvetă doar pentru legume și fructe.' },
  { id: 'prep_carne', t: 'Pregătire carne și pește', d: 'Separat de legume și de produsele gata gătite.' },
  { id: 'gatire', t: 'Gătire', d: 'Aragaz, cuptor, grătar, sub hotă.' },
  { id: 'pas', t: 'Porționare și pas spre sală', d: 'Ultimul punct înainte ca farfuria să plece la client.' },
  { id: 'spalare', t: 'Spălarea vaselor', d: 'Vasele murdare nu se întâlnesc cu mâncarea curată.' },
  { id: 'deseuri', t: 'Deșeuri', d: 'Loc închis pentru gunoi și uleiul uzat, cu ieșire separată dacă se poate.' },
  { id: 'vestiar', t: 'Vestiar și toaletă pentru personal', d: 'Separate de toaletele clienților.' },
];

export const MISIUNI_INVESTITIE = [
  { id: 'constructori', t: 'Cere 3 oferte de la constructori', d: 'Cu lista de lucrări de mai jos; cere separat materiale și manoperă.' },
  { id: 'proiectant', t: 'Întâlnește un proiectant (și unul pentru fluxul bucătăriei)', d: 'Arată-i spațiul și întreabă ce avize îți trebuie și cât costă proiectul.' },
  { id: 'echipamente', t: 'Cere oferte pentru echipamente', d: 'De la 2 furnizori HoReCa; întreabă de pachete, transport, montaj și garanție.' },
  { id: 'utilitati', t: 'Verifică puterea electrică și gazul', d: 'Echipamentele profesionale cer multă putere; întreabă furnizorul de energie dacă e nevoie de suplimentare.' },
  { id: 'proprietar', t: 'Discută cu proprietarul cine plătește lucrările', d: 'Uneori proprietarul acoperă o parte sau dă luni de chirie gratuită.' },
];

type L = Omit<LinieInvestitie, 'valoare'> & { valoare?: number };
const NIV = { economic: 0, mediu: 1, premium: 2 } as const;

export function genereazaInvestitie(c: LocalCfg, o: { locuriSala: number; mese: number; locuriTerasa: number; clientiZi: number; marjaVase: number; vase: { id: string; nume: string; n: number; pu: number }[] }): LinieInvestitie[] {
  const out: L[] = [];
  const n = NIV[c.finisaje];
  const pick = (a: [number, number, number]) => a[n];
  const z = c.zone;
  const mp = z.sala + z.bucatarie + z.depozit + z.bar + z.toalete + z.personal;
  const add = (id: string, grup: string, nume: string, cant: number, pu: number, nota: string, unitate = 'buc') => {
    if (cant <= 0 || pu <= 0) return;
    out.push({ id: 'g_' + id, grup, nume, cant: Math.round(cant * 10) / 10, pu: Math.round(pu), unitate, origine: 'estimat', nota });
  };
  const nou = c.spatiu === 'nou';
  const renov = c.spatiu === 'renovare_alt' || c.spatiu === 'renovare_restaurant';
  const amenajat = c.spatiu === 'amenajat';

  // Proiectare
  if (nou) add('proiect_cladire', 'proiectare', 'Proiect complet clădire (arhitectură, structură, instalații)', mp, 90, 'Estimare largă pe mp construit; cere oferte de la birouri de proiectare.', 'mp');
  else if (!amenajat || c.proiectant) add('proiect', 'proiectare', 'Proiect de amenajare și documentație pentru avize', 1, 6000 + mp * 25, 'Estimare; depinde de ce avize cere primăria pentru lucrările tale.');
  if (c.proiectant) add('flux', 'proiectare', 'Proiect flux tehnologic bucătărie', 1, 5000, 'Proiectantul tehnolog desenează traseul mărfii și al vaselor; cerut de obicei la avizele sanitare.');
  if (c.designer) add('designer', 'proiectare', 'Designer de interior', Math.max(z.sala + z.bar, 40), pick([40, 70, 120]), 'Estimare pe mp de sală; unii designeri lucrează la preț fix.', 'mp');
  if (nou || renov) add('taxe_ac', 'proiectare', 'Certificat de urbanism, autorizație de construire, taxe', 1, nou ? 8000 : 2500, 'Taxele depind de valoarea lucrărilor și de primărie; verifică la urbanism.');

  // Construcție / lucrări de bază
  if (nou) add('cladire', 'constructie', 'Construcție clădire (structură, acoperiș, pereți, tâmplărie)', mp, pick([3200, 4200, 5500]), 'Interval foarte larg; depinde de teren, fundație și materiale. Cere neapărat oferte.', 'mp');
  if (c.spatiu === 'renovare_alt') add('demolari', 'constructie', 'Desfaceri, pereți noi, recompartimentare (manoperă și materiale)', mp, 110, 'Când spațiul a fost altceva (magazin, birou) și trebuie împărțit pe zone.', 'mp');
  if (c.spatiu === 'renovare_restaurant') add('reparatii', 'constructie', 'Reparații și adaptări (manoperă și materiale)', mp, 40, 'Spațiul a mai fost restaurant: de obicei doar adaptări.', 'mp');

  // Instalații
  const inst = (k: keyof LocalCfg['stare']) => nou || c.stare[k] === 'refac';
  if (inst('electrica')) { add('el_mat', 'instalatii', 'Instalație electrică și tablou: materiale', mp, 100, 'Echipamentele profesionale pot cere putere suplimentară.', 'mp'); add('el_man', 'instalatii', 'Instalație electrică: manoperă', mp, 80, 'Estimare.', 'mp'); }
  if (inst('apa')) { add('apa_mat', 'instalatii', 'Apă, canalizare, separator de grăsimi: materiale', z.bucatarie + z.toalete + z.bar, 220, 'Separatorul de grăsimi e cerut de obicei la restaurante.', 'mp'); add('apa_man', 'instalatii', 'Apă și canalizare: manoperă', z.bucatarie + z.toalete + z.bar, 150, 'Estimare.', 'mp'); }
  if (c.stare.gaz === 'refac' || (nou && c.stare.gaz !== 'nu')) add('gaz', 'instalatii', 'Instalație de gaz (proiect, execuție, recepție)', 1, 9000, 'Doar dacă gătești pe gaz; cere oferta unui instalator autorizat.');
  if (inst('ventilatie')) add('ventilatie', 'instalatii', 'Ventilație și evacuare aer bucătărie (tubulatură, motor, montaj)', Math.max(z.bucatarie, 15), 450, 'Hota propriu-zisă e la echipamente bucătărie.', 'mp');
  if (inst('clima')) add('clima', 'instalatii', 'Aer condiționat sală (unități, montaj)', Math.max(1, Math.ceil(z.sala / 30)), 4500, 'O unitate la circa 30 mp de sală, orientativ.');

  // Finisaje
  if (!amenajat) {
    add('pard_mat', 'amenajare', 'Pardoseli sală și bar: materiale', z.sala + z.bar, pick([70, 120, 250]), 'Nivelul de finisaj ales de tine.', 'mp');
    add('pard_man', 'amenajare', 'Pardoseli sală și bar: manoperă', z.sala + z.bar, pick([55, 65, 85]), 'Estimare.', 'mp');
    add('pereti_mat', 'amenajare', 'Pereți și tavane (gips-carton, vopsea): materiale', mp, pick([40, 70, 140]), 'Estimare pe mp de spațiu.', 'mp');
    add('pereti_man', 'amenajare', 'Pereți și tavane: manoperă', mp, pick([50, 60, 80]), 'Estimare.', 'mp');
    add('buc_fin', 'amenajare', 'Bucătărie și depozit: pardoseală antiderapantă, faianță, pereți lavabili (materiale și manoperă)', z.bucatarie + z.depozit, 290, 'Suprafețe ușor de spălat, cerute în zonele cu mâncare.', 'mp');
    const toaleteClienti = o.locuriSala + o.locuriTerasa > 50 ? 2 : 1;
    add('toalete', 'amenajare', 'Toalete clienți (obiecte sanitare, faianță, montaj)', toaleteClienti, pick([6000, 9000, 15000]), 'Numărul minim de toalete îl stabilește proiectul; una ar trebui să fie accesibilă.');
    add('toaleta_pers', 'amenajare', 'Toaletă și vestiar personal', 1, pick([5000, 7000, 10000]), 'Separat de toaletele clienților.');
  }
  add('decor', 'amenajare', 'Decor și iluminat ambiental', z.sala + z.bar, pick([40, 80, 180]), 'Lămpi, tablouri, plante, textile.', 'mp');

  // Exterior
  if (c.fatada) add('fatada', 'exterior', 'Refacere fațadă (tencuială, vopsea, vitrină)', 1, pick([8000, 15000, 30000]), 'Depinde mult de clădire; uneori cere aviz de la primărie.');
  if (c.firma) add('firma', 'exterior', 'Firmă luminoasă și semnalistică', 1, pick([4000, 7000, 15000]), 'Firma poate avea nevoie de aviz de la primărie.');
  if (o.locuriTerasa > 0) {
    const mpT = Math.round(o.locuriTerasa * 1.5);
    add('mob_terasa', 'exterior', 'Mobilier terasă (scaune și mese)', o.locuriTerasa, pick([150, 220, 400]), 'Pe loc de terasă.', 'loc');
    add('umbrele', 'exterior', 'Umbrele și jardiniere', Math.max(1, Math.ceil(o.locuriTerasa / 8)), 1500, 'O umbrelă la circa 8 locuri.');
    if (c.terasa.pergola) add('pergola', 'exterior', 'Pergolă sau copertină', mpT, pick([450, 650, 1000]), 'Poate cere aviz sau autorizație.', 'mp');
    if (c.terasa.pardoseala) add('deck', 'exterior', 'Pardoseală terasă (deck sau dale)', mpT, 260, 'Estimare.', 'mp');
  }

  // Bucătărie — dimensionată după clienții la vârf
  const varf = o.clientiZi * 0.3; // porții în ora de vârf, aproximativ
  const loc = o.locuriSala + o.locuriTerasa;
  add('aragaz', 'bucatarie', varf > 40 ? 'Aragaz profesional 6 ochiuri cu cuptor' : 'Aragaz profesional 4 ochiuri', 1, varf > 40 ? 8500 : 5200, `Pentru aproximativ ${Math.round(varf)} porții în ora de vârf.`);
  if (varf > 35 || n >= 1) add('combi', 'bucatarie', 'Cuptor combi (convecție și abur), 6 tăvi GN', 1, 25000, 'Ajută la volume mari și porții constante; se poate începe cu un cuptor cu convecție mai simplu.');
  else add('conv', 'bucatarie', 'Cuptor cu convecție, 4 tăvi', 1, 9000, 'Estimare.');
  add('hota', 'bucatarie', 'Hotă inox cu filtre', Math.max(2, Math.ceil(z.bucatarie / 8)), 2200, 'Pe metru liniar; acoperă toate echipamentele de gătit.', 'm');
  add('mese_inox', 'bucatarie', 'Mese de lucru inox (preparare separată carne / legume)', Math.max(3, Math.ceil(loc / 12)), 1200, 'Mese separate pentru carne și pentru legume, conform fluxului.');
  add('chiuvete', 'bucatarie', 'Chiuvete inox (legume, carne, spălat mâini)', 3, 1500, 'Separate pe utilizări.');
  add('spalare', 'bucatarie', loc > 40 ? 'Mașină de spălat vase cu capotă' : 'Mașină de spălat vase frontală', 1, loc > 40 ? 18000 : 12000, 'Cu dedurizator.');
  add('cuva', 'bucatarie', 'Cuvă dublă pentru vase mari și dus de prespălare', 1, 3500, 'Estimare.');
  add('roboti', 'bucatarie', 'Mixer, feliator, blender și robot de bucătărie', 1, 6000, 'Estimare.');
  if (c.meniu.gratar) add('gratar', 'bucatarie', 'Grătar / plită (fry-top)', 1, 9000, 'Pentru preparate la grătar.');
  if (c.meniu.prajeli) add('friteuza', 'bucatarie', 'Friteuză dublă', 1, 4500, 'Uleiul uzat se predă unei firme autorizate.');
  if (c.meniu.pizza) { add('cuptor_pizza', 'bucatarie', 'Cuptor pizza (electric, 2 camere)', 1, 14000, 'Un cuptor pe lemne costă mai mult și cere alte avize.'); add('masa_pizza', 'bucatarie', 'Masă frigorifică pentru pizza', 1, 8500, 'Estimare.'); }
  if (c.meniu.patiserie) { add('patiserie', 'bucatarie', 'Mixer planetar și cuptor patiserie', 1, 11000, 'Estimare.'); add('vitrina_desert', 'bucatarie', 'Vitrină frigorifică deserturi', 1, 6500, 'Estimare.'); }

  // Refrigerare și depozitare
  add('frigider', 'refrigerare', 'Dulap frigorific inox, 2 uși', Math.max(1, Math.ceil(loc / 40)), 6500, 'Separat pe categorii de produse.');
  add('congelator', 'refrigerare', 'Dulap sau ladă de congelare', Math.max(1, Math.ceil(loc / 60)), 5500, 'Estimare.');
  add('masa_frig', 'refrigerare', 'Masă frigorifică la linia de gătit', 1, 7500, 'Estimare.');
  if (loc > 80) add('camera_frig', 'refrigerare', 'Cameră frigorifică', 1, 28000, 'Pentru localuri mari; înlocuiește mai multe dulapuri.');
  add('rafturi', 'refrigerare', 'Rafturi inox pentru depozit', Math.max(2, Math.ceil(z.depozit / 2)), 900, 'Marfa nu stă pe jos.');

  // Bar
  if (c.bar.cafea > 0) {
    add('espressor', 'bar', c.bar.cafea === 2 ? 'Espressor profesional cu 2 grupuri' : 'Espressor profesional cu 1 grup', 1, c.bar.cafea === 2 ? 22000 : 12000, 'Unii furnizori de cafea dau espressorul în comodat, dacă cumperi cafeaua de la ei.');
    add('rasnita', 'bar', 'Râșniță profesională de cafea', c.bar.cafea, 4500, 'Una pentru fiecare tip de cafea folosit.');
    add('acc_cafea', 'bar', 'Accesorii cafea (ulcioare de spumat, tamper, cutie pentru zaț)', 1, 1200, 'Estimare.');
    add('filtru_apa', 'bar', 'Filtru și dedurizator apă pentru espressor', 1, 2500, 'Protejează aparatul de calcar.');
  }
  add('frigider_bar', 'bar', 'Frigider / vitrină băuturi', loc > 60 ? 2 : 1, 4000, 'Estimare.');
  if (c.bar.cocktail || loc > 40) add('gheata', 'bar', 'Mașină de gheață', 1, 6500, 'Estimare.');
  if (c.bar.cocktail) { add('blender', 'bar', 'Blender profesional', 1, 2500, 'Estimare.'); add('set_cocktail', 'bar', 'Set bar pentru cocktailuri (shaker, jigger, strecurători)', 1, 1500, 'Estimare.'); }
  if (c.bar.draft) add('draft', 'bar', 'Instalație bere la draft', 1, 3000, 'Distribuitorii de bere o oferă uneori gratuit; verifică.');
  add('tejghea', 'bar', 'Tejghea / bar (mobilier)', Math.max(3, Math.round(z.bar / 2)), pick([1500, 2500, 4500]), 'Pe metru liniar.', 'm');

  // Mobilier sală
  if (o.locuriSala > 0) {
    add('scaune', 'mobilier', 'Scaune sală', o.locuriSala, pick([150, 280, 500]), 'Nivelul de finisaj ales de tine.');
    add('mese', 'mobilier', 'Mese sală', o.mese, pick([450, 750, 1300]), 'Estimare.');
  }

  // Veselă și ustensile
  for (const v of o.vase) add('v_' + v.id, 'vesela', v.nume, v.n, v.pu, `Pentru ${loc} locuri, plus ${o.marjaVase}% rezervă unde e cazul.`);
  add('vase_gatit', 'vesela', 'Oale, tigăi, tăvi GN', 1, Math.max(4000, loc * 60), 'Estimare după numărul de locuri.');
  add('ustensile', 'vesela', 'Cuțite, ustensile, recipiente alimentare', 1, Math.max(2000, loc * 30), 'Estimare.');

  // Siguranță alimentară
  add('termometre', 'siguranta', 'Termometre pentru frigidere și sondă pentru alimente', 1, 600, 'Temperaturile se notează zilnic.');
  add('recipiente', 'siguranta', 'Recipiente cu capac și etichete de dată', 1, 1500, 'Fiecare produs deschis se etichetează.');
  add('haccp', 'siguranta', 'Plan HACCP, registre și instruire igienă', 1, 2500, 'Se face de obicei cu o firmă de consultanță.');
  add('detergenti', 'siguranta', 'Detergenți și dezinfectanți avizați (stoc inițial)', 1, 1200, 'Estimare.');
  add('psi', 'siguranta', 'Stingătoare, trusă de prim ajutor, semnalizare', 1, Math.max(800, Math.ceil(mp / 50) * 300), 'Numărul de stingătoare îl stabilește evaluarea PSI.');

  return out.map(l => ({ ...l, valoare: Math.round((l.cant ?? 1) * (l.pu ?? 0)) })) as LinieInvestitie[];
}

export const ROTATII_MAX: Record<string, number> = { bistro: 3, fast_casual: 6, cafenea: 5, fine_dining: 1.5, pizzerie: 3, traditional: 2.5, livrari: 4, food_truck: 0 };
