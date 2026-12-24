import { CONTINUT, continutActiv } from './continut';
// Catalogul de domenii. „activ” = are dashboard; „in_lucru” = urmează; „curand” = planificat.
export type Domeniu = { id: string; nume: string; grup: string; stare: 'activ' | 'in_lucru' | 'curand' | 'proba' | 'ascuns'; descriere: string };

// Cât timp plata nu e activă, formularul duce direct în dashboard (fără cont)
export const PLATA_ACTIVA = false;

// Domeniile care au dashboard propriu
export type DomeniuDash = 'restaurant' | 'pensiune' | 'salon' | 'spalatorie' | 'constructii' | 'magazin' | 'agentie' | 'retail' | 'agro' | 'digital' | 'b2b' | 'atelier';
export function domeniuDin(tip: string | null | undefined): DomeniuDash {
  const t = String(tip || '');
  const nou = CONTINUT[t.toLowerCase()]; if (nou?.nou && nou.core) return nou.core as DomeniuDash;
  if (/agenti.*turism|turism.*agenti/i.test(t)) return 'agentie';
  if (/software|saas|digital/i.test(t)) return 'digital';
  if (/b2b/i.test(t)) return 'b2b';
  if (/atelier/i.test(t)) return 'atelier';
  if (/agro|ferm[aă]|agricult|apicult|pepinier|legumicult/i.test(t)) return 'agro';
  if (/retail|fizic|proximitate|b[aă]c[aă]nie|pet ?shop|plafar|neperisabil|minimarket/i.test(t)) return 'retail';
  if (/magazin|e-?commerce|dropship/i.test(t)) return 'magazin';
  if (/pensiun|cazare/i.test(t)) return 'pensiune';
  if (/salon/i.test(t)) return 'salon';
  if (/spalator/i.test(t)) return 'spalatorie';
  if (/construc|renovar/i.test(t)) return 'constructii';
  return 'restaurant';
}
// Cum se numește „unitatea” vândută, pentru etichete (constructii: pe lună)
export const UNITATE: Record<DomeniuDash, { plural: string; per: 'zi' | 'lună' | 'an' }> = {
  restaurant: { plural: 'clienți', per: 'zi' }, pensiune: { plural: 'camere ocupate', per: 'zi' }, salon: { plural: 'programări', per: 'zi' },
  spalatorie: { plural: 'spălări', per: 'zi' }, constructii: { plural: 'lucrări', per: 'lună' },
  magazin: { plural: 'comenzi', per: 'zi' }, agentie: { plural: 'rezervări', per: 'lună' }, retail: { plural: 'bonuri', per: 'zi' }, agro: { plural: 'kg sau bucăți pe unitate', per: 'an' },
  digital: { plural: 'clienți activi', per: 'lună' }, b2b: { plural: 'ore facturate', per: 'lună' }, atelier: { plural: 'bucăți livrate', per: 'lună' },
};
// Etichete pe domeniu, pentru Planul financiar
export const ETICHETE: Record<DomeniuDash, { volum: string; pret: string; marfa: string; pas0: string; titlu: string; personal: string }> = {
  restaurant: { volum: 'Clienți pe zi', pret: 'Preț mediu pe client', marfa: 'Marfă (ingrediente, băuturi)', pas0: 'Localul tău', titlu: 'Planul restaurantului tău', personal: 'Locurile, mesele și terasa le setezi în Localul tău; de acolo se calculează și echipa recomandată.' },
  pensiune: { volum: 'Camere ocupate pe noapte', pret: 'Tarif mediu pe noapte', marfa: 'Cost direct (mic dejun, consumabile)', pas0: 'Pensiunea ta', titlu: 'Planul pensiunii tale', personal: 'Camerele le setezi în Pensiunea ta și în Venituri; apasă „Propune echipa” după ce le schimbi.' },
  salon: { volum: 'Programări pe zi', pret: 'Bon mediu', marfa: 'Cost direct (produse folosite)', pas0: 'Salonul tău', titlu: 'Planul salonului tău', personal: 'Posturile le setezi în Salonul tău și în Venituri; apasă „Propune echipa” după ce le schimbi.' },
  spalatorie: { volum: 'Spălări pe zi', pret: 'Încasare medie pe spălare', marfa: 'Apă, curent și chimicale pe spălare', pas0: 'Spălătoria ta', titlu: 'Planul spălătoriei tale', personal: 'Boxele le setezi în Spălătoria ta și în Venituri; apasă „Propune echipa” după ce le schimbi.' },
  constructii: { volum: 'Lucrări pe lună', pret: 'Valoare medie lucrare', marfa: 'Materiale', pas0: 'Firma ta', titlu: 'Planul firmei tale de construcții', personal: 'Echipele le setezi în Firma ta și în Venituri; apasă „Propune echipa” după ce le schimbi.' },
  magazin: { volum: 'Comenzi pe zi', pret: 'Încasat pe comandă (după retururi)', marfa: 'Produse, curier, ambalaj și reclame', pas0: 'Magazinul tău', titlu: 'Planul magazinului tău online', personal: 'Echipa crește cu numărul de comenzi; apasă „Propune echipa” după ce schimbi traficul în Venituri.' },
  retail: { volum: 'Bonuri pe zi', pret: 'Bon mediu', marfa: 'Marfă (cost de achiziție și pierderi)', pas0: 'Magazinul tău', titlu: 'Planul magazinului tău', personal: 'Casierii se calculează din bonuri pe oră și program; apasă „Propune echipa” după ce le schimbi.' },
  digital: { volum: 'Clienți activi pe lună', pret: 'Preț mediu pe client', marfa: 'Reclame, servere, plăți, suport', pas0: 'Produsul tău', titlu: 'Planul produsului tău digital', personal: 'Aici pui oamenii angajați permanent. Omul de suport se adaugă singur, din numărul de clienți (Venituri).' },
  b2b: { volum: 'Ore facturate pe lună', pret: 'Încasat pe oră', marfa: 'Colaboratori și licențe', pas0: 'Firma ta', titlu: 'Planul firmei tale de servicii', personal: 'Numărul de specialiști dă orele pe care le poți vinde: dacă îl schimbi aici, se schimbă și veniturile.' },
  atelier: { volum: 'Bucăți livrate pe lună', pret: 'Preț mediu pe bucată', marfa: 'Materiale și curent pentru utilaje', pas0: 'Atelierul tău', titlu: 'Planul atelierului tău', personal: 'Numărul de oameni din producție dă cât poți livra: dacă îl schimbi aici, se schimbă și veniturile.' },
  agro: { volum: 'Randament pe unitate, pe an', pret: 'Preț de vânzare (lei pe kg sau bucată)', marfa: 'Inputuri și lucrări (semințe, tratamente, recoltare)', pas0: 'Ferma ta', titlu: 'Planul fermei tale', personal: 'Aici pui oamenii angajați permanent; sezonierii sunt în calendarul lucrărilor, din Venituri.' },
  agentie: { volum: 'Rezervări pe lună', pret: 'Câștig mediu pe rezervare', marfa: 'Cost direct', pas0: 'Agenția ta', titlu: 'Planul agenției tale de turism', personal: 'Agenții îi setezi în Agenția ta; apasă „Propune echipa” după ce îi schimbi.' },
};
export const PRET_PRIMUL = 149;
export const PRET_DOMENIU = 99;

const DOMENII_COD: Domeniu[] = [
  { id: 'restaurant', nume: 'Restaurant, bistro, cafenea, food truck', grup: 'HoReCa', stare: 'activ', descriere: 'Meniu, personal, investiție, terasă, livrări.' },
  { id: 'pensiune', nume: 'Pensiune / cazare', grup: 'Turism', stare: 'activ', descriere: 'Camere, tarif pe noapte, grad de ocupare pe luni, mic dejun.' },
  { id: 'salon', nume: 'Salon de înfrumusețare', grup: 'Servicii pe programare', stare: 'activ', descriere: 'Posturi, servicii, programări, comisioane.' },
  { id: 'pensiune_restaurant', nume: 'Pensiune cu restaurant', grup: 'Turism', stare: 'curand', descriere: 'Cazare și restaurant în același plan.' },
  { id: 'hotel_restaurant', nume: 'Hotel cu restaurant', grup: 'Turism', stare: 'curand', descriere: '' },
  { id: 'hotel_evenimente', nume: 'Hotel cu restaurant și sală de evenimente', grup: 'Turism', stare: 'curand', descriere: '' },
  { id: 'evenimente', nume: 'Sală de evenimente', grup: 'Turism', stare: 'curand', descriere: '' },
  { id: 'glamping', nume: 'Glamping / camping', grup: 'Turism', stare: 'curand', descriere: '' },
  { id: 'apartamente', nume: 'Apartamente în regim hotelier', grup: 'Turism', stare: 'curand', descriere: '' },
  { id: 'catering', nume: 'Catering', grup: 'HoReCa', stare: 'curand', descriere: '' },
  { id: 'patiserie', nume: 'Brutărie / laborator cofetărie', grup: 'Alimentație', stare: 'curand', descriere: '' },
  { id: 'retail', nume: 'Magazin fizic (proximitate, băcănie, pet shop, plafar, neperisabile)', grup: 'Comerț', stare: 'activ', descriere: 'Rulaj și marjă pe categorii, SKU, zile de stoc, termen la furnizori, pierderi.' },
  { id: 'stomatologie', nume: 'Cabinet stomatologic', grup: 'Servicii pe programare', stare: 'curand', descriere: '' },
  { id: 'clinica', nume: 'Clinică medicală', grup: 'Servicii pe programare', stare: 'curand', descriere: '' },
  { id: 'veterinar', nume: 'Cabinet veterinar', grup: 'Servicii pe programare', stare: 'curand', descriere: '' },
  { id: 'fitness', nume: 'Sală de fitness', grup: 'Servicii pe programare', stare: 'curand', descriere: '' },
  { id: 'gradinita', nume: 'Grădiniță / after-school', grup: 'Educație', stare: 'curand', descriere: '' },
  { id: 'service_auto', nume: 'Service auto', grup: 'Auto', stare: 'curand', descriere: '' },
  { id: 'spalatorie_auto', nume: 'Spălătorie auto', grup: 'Auto', stare: 'activ', descriere: 'Self-service sau cu personal: boxe, spălări, apă și chimicale, avize de mediu.' },
  { id: 'atelier', nume: 'Atelier / producție la comandă', grup: 'Producție', stare: 'activ', descriere: 'Mobilier, croitorie, print, metal, artizanat: ore de utilaj și de om, rebuturi, avans.' },
  { id: 'software', nume: 'Produs digital (aplicație, curs, comunitate)', grup: 'Digital', stare: 'activ', descriere: 'Abonați care vin și pleacă, cost pe client, plafonul de creștere.' },
  { id: 'servicii_b2b', nume: 'Servicii pentru firme (marketing, design, contabilitate, IT)', grup: 'Servicii', stare: 'activ', descriere: 'Ore de specialist, contracte lunare, proiecte, facturi încasate târziu.' },
  { id: 'constructii', nume: 'Firmă de construcții și renovări', grup: 'Servicii', stare: 'activ', descriere: 'Echipe, lucrări cu durată și valoare, materiale, subcontractori, scule și mașini.' },
  { id: 'agro', nume: 'Fermă (culturi mari, legume, arbuști, apicultură, pepinieră)', grup: 'Agricultură', stare: 'activ', descriere: 'Calendarul lucrărilor, recolta și încasările pe luni, ani până la rod, arendă, sprijin, procesare.' },
  { id: 'magazin_online', nume: 'Magazin online', grup: 'Comerț', stare: 'activ', descriere: 'Stoc, dropshipping sau brand propriu: conversie, reclame, retururi, curier.' },
  { id: 'agentie_turism', nume: 'Agenție de turism', grup: 'Turism', stare: 'activ', descriere: 'Intermediară sau organizatoare, cu vitrină sau online: comisioane și calculator de excursii.' },
];
// Lista din cod, cu numele și descrierile din panou, plus domeniile noi
export const DOMENII: Domeniu[] = [
  ...DOMENII_COD.map(d => { const c = CONTINUT[d.id]; return c ? { ...d, nume: c.nume || d.nume, grup: c.grup || d.grup, descriere: c.descriere ?? d.descriere, stare: c.stare === 'ascuns' ? 'ascuns' as const : d.stare } : d; }),
  ...Object.values(CONTINUT).filter(c => c.nou).map(c => ({ id: c.id, nume: c.nume || c.id, grup: c.grup || 'Altele', stare: c.stare ?? 'proba', descriere: c.descriere ?? '' }) as Domeniu),
];
// Domeniul din cod care dă întrebările din formular pentru fiecare core
export const DOMENIU_CORE: Record<DomeniuDash, string> = { restaurant: 'restaurant', pensiune: 'pensiune', salon: 'salon', spalatorie: 'spalatorie_auto', constructii: 'constructii', magazin: 'magazin_online', agentie: 'agentie_turism', retail: 'retail', agro: 'agro', digital: 'software', b2b: 'servicii_b2b', atelier: 'atelier' };
export const etichete = (d: DomeniuDash) => { const c = continutActiv(); return { ...ETICHETE[d], ...(c.titlu ? { titlu: c.titlu } : {}), ...(c.pas0 ? { pas0: c.pas0 } : {}) }; };

export const numeDomeniu = (id: string | null | undefined) => DOMENII.find(d => d.id === (id || '').toLowerCase())?.nume ?? (id || 'Altele');

// Domeniile cu calcul propriu, lună cu lună (nu folosesc luna „tip” a motorului)
export const CALCUL_PROPRIU: DomeniuDash[] = ['agro', 'digital', 'b2b', 'atelier'];
export const arePropriu = (d: DomeniuDash) => CALCUL_PROPRIU.includes(d);

export type Scenarii = { prost: string; bun: string; btnProst: string; btnBun: string; metoda: string };
export function scenarii(d: DomeniuDash): Scenarii {
  const x = (prost: string, bun: string, btnProst: string, btnBun: string): Scenarii => ({ prost, bun, btnProst, btnBun, metoda: `Scenariul „dacă merge prost” presupune: ${prost}. Scenariul „dacă merge bine” presupune: ${bun}. Sunt ipoteze de lucru.` });
  if (d === 'agro') return x('an secetos și preț mic, fără sprijin', 'an bun, randament mai mare', 'An secetos, preț mic', 'An bun');
  if (d === 'digital') return x('cu 30% mai puțini clienți noi; la abonamente renunță și cu 30% mai mulți', 'cu 25% mai mulți clienți noi; la abonamente renunță cu 20% mai puțini', 'Mai puțini clienți noi', 'Mai mulți clienți noi');
  if (d === 'b2b') return x('cu 30% mai puțini clienți noi și proiecte, plata cu 30 de zile mai târziu', 'cu 25% mai mulți clienți noi și proiecte', 'Clienți puțini, plată târzie', 'Mai mulți clienți noi');
  if (d === 'atelier') return x('cu 25% mai puține comenzi, materiale cu 10% mai scumpe', 'cu 20% mai multe comenzi, dacă încap', 'Comenzi puține, materiale scumpe', 'Mai multe comenzi');
  if (d === 'restaurant') return x('cu 32% mai puțini clienți', 'cu 25% mai mulți clienți', 'Mai puțini clienți (−32%)', 'Mai mulți clienți (+25%)');
  const u = UNITATE[d].plural;
  return x(`cu 32% mai puțin volum (${u})`, `cu 25% mai mult volum (${u})`, 'Volum mai mic (−32%)', 'Volum mai mare (+25%)');
}
export const titluCapitol = (id: number, titlu: string, d: DomeniuDash) => id === 0 ? etichete(d).pas0 : titlu;
