// Ghidul "Localul tău": întrebări despre spațiu -> listă de investiție generată.
// TOATE prețurile de aici sunt estimări orientative ale platformei (nu oferte, nu surse verificate).
import { cuInv } from './continut';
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

export type Art = { id: string; nume: string; per: 'loc' | 'masa' | 'locuri15' | 'locuri2'; x: number; pu: number; marja: boolean };
export const VASE: Art[] = [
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

  // Mărime: mic / mediu / mare (după suprafață)
  const mare = mp > 150 ? 2 : mp > 80 ? 1 : 0;
  const dupaMarime = (a: [number, number, number]) => a[mare];
  const zile = (x: number) => Math.max(1, Math.ceil(x));
  const nrEchipForta = 4 + (c.meniu.gratar ? 1 : 0) + (c.meniu.pizza ? 1 : 0) + (c.meniu.prajeli ? 1 : 0) + (c.meniu.patiserie ? 1 : 0) + (c.bar.cafea > 0 ? 1 : 0);
  const toaleteClienti = o.locuriSala + o.locuriTerasa > 50 ? 2 : 1;
  const puncteApa = 3 + 1 + toaleteClienti * 2 + 2 + (c.bar.cafea > 0 ? 1 : 0); // chiuvete, mașina de vase, toalete, personal, bar
  const perimetru = (a: number) => 4 * Math.sqrt(Math.max(a, 1));

  // Proiectare
  if (nou) {
    add('proiect_cladire', 'proiectare', 'Proiect complet clădire (arhitectură, structură, instalații)', 1, dupaMarime([35000, 55000, 85000]), 'Estimare largă; cere oferte de la 2–3 birouri de proiectare.');
    add('topo_geo', 'proiectare', 'Studiu topografic și geotehnic', 1, 6000, 'Cerute de obicei pentru autorizația de construire.');
  } else if (!amenajat) add('proiect', 'proiectare', 'Proiect de amenajare și documentație pentru avize (arhitect)', 1, dupaMarime([6000, 9000, 14000]), 'Depinde de ce avize cere primăria pentru lucrările tale.');
  if (c.proiectant) add('flux', 'proiectare', 'Proiect flux tehnologic bucătărie', 1, dupaMarime([4000, 5500, 8000]), 'Desenează traseul mărfii și al vaselor; cerut de obicei la avizele sanitare.');
  if (c.designer) add('designer', 'proiectare', 'Designer de interior (concept sală și bar, randări, lista de mobilier)', 1, dupaMarime([6000, 10000, 16000]) * (n === 2 ? 1.6 : n === 0 ? 0.7 : 1), 'Unii lucrează la preț fix, alții la mp.');
  if (nou || renov) add('taxe_ac', 'proiectare', 'Certificat de urbanism, autorizație de construire și taxe', 1, nou ? 8000 : 2500, 'Taxele depind de valoarea lucrărilor și de primărie; întreabă la urbanism.');
  if (!amenajat) add('diriginte', 'proiectare', 'Diriginte de șantier / verificator proiect', 1, nou ? 12000 : 3000, 'Obligatoriu la lucrările cu autorizație; verifică dacă e cazul la tine.');

  // Construcție / lucrări de bază
  if (nou) {
    add('fundatie', 'constructie', 'Fundație și structură de rezistență', mp, pick([1500, 1900, 2400]), 'Estimare pe mp construit; depinde mult de teren.', 'mp');
    add('acoperis', 'constructie', 'Acoperiș și izolație', mp, pick([550, 750, 1000]), 'Estimare.', 'mp');
    add('inchideri', 'constructie', 'Pereți exteriori, termoizolație și tâmplărie', 1, mp * pick([900, 1200, 1700]), 'Ferestre, uși, vitrine incluse.');
    add('racorduri', 'constructie', 'Racorduri la utilități (apă, canal, curent, gaz)', 1, 25000, 'Variază foarte mult după distanța până la rețele; cere avizele de la furnizori.');
    add('organizare', 'constructie', 'Organizare de șantier, schele, curățenie finală', 1, 8000, 'Estimare.');
  }
  if (c.spatiu === 'renovare_alt') {
    add('desfaceri', 'constructie', 'Desfaceri (pereți, pardoseli vechi) și evacuare moloz', zile(mp / 40), 1800, 'Pe container de moloz, inclusiv manopera de desfacere.', 'container');
    add('pereti_noi', 'constructie', 'Pereți despărțitori noi (bucătărie, depozit, toalete, vestiar)', Math.round(perimetru(z.bucatarie) + perimetru(z.depozit) / 2 + perimetru(z.toalete) / 2), 380, 'Gips-carton rezistent la umezeală, cu manoperă; pe metru liniar de perete.', 'ml');
    add('usi', 'constructie', 'Uși interioare (bucătărie, depozit, toalete, vestiar)', 3 + toaleteClienti, pick([900, 1500, 2800]), 'Ușa bucătăriei e bine să fie batantă.');
  }
  if (c.spatiu === 'renovare_restaurant') add('reparatii', 'constructie', 'Reparații și adaptări (tencuieli, uși, mici modificări)', 1, dupaMarime([6000, 10000, 16000]), 'Spațiul a mai fost restaurant: de obicei doar adaptări.');

  // Instalații — pe lucrări concrete
  const inst = (k: keyof LocalCfg['stare']) => nou || c.stare[k] === 'refac';
  if (inst('electrica')) {
    add('tablou', 'instalatii', 'Tablou electric nou, împământare și protecții', 1, dupaMarime([4500, 6500, 9000]), 'Echipamentele profesionale pot cere putere suplimentară de la furnizorul de energie.');
    add('forta', 'instalatii', 'Circuite de forță pentru echipamente (aragaz, cuptor, mașină de vase etc.)', nrEchipForta, 750, 'Câte un circuit pentru fiecare echipament mare.', 'circuit');
    add('prize', 'instalatii', 'Prize și întrerupătoare', Math.round(mp / 4), 140, 'Material și montaj.', 'punct');
    add('iluminat_tehnic', 'instalatii', 'Corpuri de iluminat bucătărie, depozit și toalete', zile((z.bucatarie + z.depozit + z.toalete + z.personal) / 5), 280, 'Lămpi etanșe pentru zonele cu umezeală.');
    add('electrician', 'instalatii', 'Manoperă electrician (echipă de 2)', zile(mp / 12), 1000, 'Estimare în zile de lucru.', 'zi');
  }
  if (inst('apa')) {
    add('puncte_apa', 'instalatii', 'Puncte de apă și scurgere (chiuvete, mașina de vase, toalete, bar)', puncteApa, 950, 'Material și montaj pe fiecare punct.', 'punct');
    add('separator', 'instalatii', 'Separator de grăsimi', 1, 6500, 'Cerut de obicei la restaurante, înainte de canalizare.');
    add('apa_calda', 'instalatii', 'Boiler sau centrală pentru apă caldă', 1, pick([3500, 5000, 7500]), 'Bucătăria are nevoie de multă apă caldă.');
    add('instalator', 'instalatii', 'Manoperă instalator', zile(puncteApa / 3), 850, 'Estimare în zile de lucru.', 'zi');
  }
  if (c.stare.gaz === 'refac' || (nou && c.stare.gaz !== 'nu')) add('gaz', 'instalatii', 'Instalație de gaz (proiect, execuție, recepție)', 1, 9000, 'Doar dacă gătești pe gaz; cere oferta unui instalator autorizat.');
  if (inst('ventilatie')) {
    add('tubulatura', 'instalatii', 'Tubulatură de evacuare de la hotă până afară', 6 + Math.ceil(z.bucatarie / 8) * 2, 450, 'Pe metru liniar; traseul real îl stabilește proiectul.', 'ml');
    add('ventilator', 'instalatii', 'Ventilator de extracție și aer proaspăt compensat', 1, dupaMarime([8000, 11000, 15000]), 'Fără aer proaspăt, bucătăria intră în depresiune și hota nu trage.');
    add('montaj_vent', 'instalatii', 'Montaj ventilație', 1, dupaMarime([4000, 6000, 8000]), 'Estimare.');
  }
  if (inst('clima')) add('clima', 'instalatii', 'Aparate de aer condiționat sală (cu montaj)', Math.max(1, Math.ceil(z.sala / 30)), 4500, 'Orientativ, un aparat la circa 30 mp de sală.');

  // Finisaje — pe lucrări, materialul cumpărat după suprafață
  if (!amenajat) {
    const mpSala = z.sala + z.bar;
    const mpUmede = z.bucatarie + z.depozit + z.toalete + z.personal;
    add('pard_sala', 'amenajare', `Pardoseală sală și bar (${['gresie simplă', 'gresie sau parchet tehnic', 'parchet, piatră sau microciment'][n]}), cu 10% pierderi`, Math.round(mpSala * 1.1), pick([70, 120, 260]), 'Material; se cumpără după suprafața de acoperit.', 'mp');
    add('pard_sala_man', 'amenajare', 'Montaj pardoseală sală și bar', mpSala, pick([55, 65, 90]), 'Manoperă.', 'mp');
    add('gresie_buc', 'amenajare', 'Gresie antiderapantă bucătărie, depozit, toalete (cu 10% pierderi)', Math.round(mpUmede * 1.1), 95, 'Material; cerut în zonele cu mâncare și apă.', 'mp');
    add('faianta', 'amenajare', 'Faianță pereți bucătărie și toalete (până la 2 m înălțime)', Math.round((perimetru(z.bucatarie) + perimetru(z.toalete)) * 2 * 1.1), 75, 'Material.', 'mp');
    add('montaj_ceramica', 'amenajare', 'Montaj gresie și faianță', Math.round(mpUmede + (perimetru(z.bucatarie) + perimetru(z.toalete)) * 2), 80, 'Manoperă.', 'mp');
    add('zugraveli', 'amenajare', 'Glet, vopsea lavabilă pereți și tavane (material și manoperă)', 1, Math.round(mp * 3 * pick([28, 38, 60])), 'Calculat pe suprafața aproximativă de pereți și tavane.');
    add('tavan_buc', 'amenajare', 'Tavan lavabil în bucătărie (casetat sau panouri)', 1, Math.round(z.bucatarie * 140), 'Ușor de curățat, cerut de obicei în bucătărie.');
    add('toalete', 'amenajare', 'Obiecte sanitare toalete clienți (vas, lavoar, oglindă, uscător, accesorii)', toaleteClienti, pick([3500, 5500, 10000]), 'Una ar trebui să fie accesibilă persoanelor cu dizabilități.');
    add('toaleta_pers', 'amenajare', 'Toaletă, duș și dulapuri vestiar personal', 1, pick([4500, 6500, 9000]), 'Separate de toaletele clienților.');
  }
  add('iluminat_sala', 'amenajare', 'Iluminat ambiental sală și bar (lămpi, spoturi)', Math.max(6, Math.round((z.sala + z.bar) / 5)), pick([180, 350, 800]), 'Corpuri de iluminat decorative.');
  add('decor', 'amenajare', 'Decor (tablouri, plante, textile, accesorii)', 1, Math.max(3000, (z.sala + z.bar) * pick([25, 50, 120])), 'Estimare.');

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

  return cuInv(out.map(l => ({ ...l, valoare: Math.round((l.cant ?? 1) * (l.pu ?? 0)) })) as LinieInvestitie[]);
}

export const ROTATII_MAX: Record<string, number> = { bistro: 3, fast_casual: 6, cafenea: 5, fine_dining: 1.5, pizzerie: 3, traditional: 2.5, livrari: 4, food_truck: 0 };
