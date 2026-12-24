// Catalogul de domenii. „activ” = are dashboard; „in_lucru” = urmează; „curand” = planificat.
export type Domeniu = { id: string; nume: string; grup: string; stare: 'activ' | 'in_lucru' | 'curand'; descriere: string };

// Cât timp plata nu e activă, formularul duce direct în dashboard (fără cont)
export const PLATA_ACTIVA = false;
export const PRET_PRIMUL = 149;
export const PRET_DOMENIU = 99;

export const DOMENII: Domeniu[] = [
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
  { id: 'minimarket', nume: 'Minimarket', grup: 'Comerț', stare: 'curand', descriere: '' },
  { id: 'stomatologie', nume: 'Cabinet stomatologic', grup: 'Servicii pe programare', stare: 'curand', descriere: '' },
  { id: 'clinica', nume: 'Clinică medicală', grup: 'Servicii pe programare', stare: 'curand', descriere: '' },
  { id: 'veterinar', nume: 'Cabinet veterinar', grup: 'Servicii pe programare', stare: 'curand', descriere: '' },
  { id: 'fitness', nume: 'Sală de fitness', grup: 'Servicii pe programare', stare: 'curand', descriere: '' },
  { id: 'gradinita', nume: 'Grădiniță / after-school', grup: 'Educație', stare: 'curand', descriere: '' },
  { id: 'service_auto', nume: 'Service auto', grup: 'Auto', stare: 'curand', descriere: '' },
  { id: 'spalatorie_auto', nume: 'Spălătorie auto', grup: 'Auto', stare: 'curand', descriere: '' },
  { id: 'atelier', nume: 'Atelier de mobilier / tâmplărie', grup: 'Producție', stare: 'curand', descriere: '' },
  { id: 'renovari', nume: 'Firmă de construcții și renovări', grup: 'Producție', stare: 'curand', descriere: '' },
  { id: 'ferma', nume: 'Fermă vegetală / solarii', grup: 'Agricultură', stare: 'curand', descriere: '' },
  { id: 'magazin_online', nume: 'Magazin online', grup: 'Comerț', stare: 'curand', descriere: '' },
];

export const numeDomeniu = (id: string | null | undefined) => DOMENII.find(d => d.id === (id || '').toLowerCase())?.nume ?? (id || 'Altele');
