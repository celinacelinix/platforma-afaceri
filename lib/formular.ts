// Câmpurile formularului de pe prima pagină, pe domeniu. Valorile ajung în dashboard ca parametri în adresă.
import { CONTINUT, cheiVizibile, type ContinutDom } from './continut';
import { DOMENIU_CORE, domeniuDin } from './domenii';
import { NUME_TIP, type TipRetail } from './retail';
import { NUME_CONCEPT } from './financiar';
import { VAR_DIGITAL, VAR_B2B, VAR_ATELIER } from './lunar';
import { grupuriAgro, bazaAgro, CULTURI, NUME_VARIANTA, UNITATE_NUME, type VariantaAgro } from './agro';

export type CampForm = {
  name: 'nume_local' | 'concept' | 'localitate' | 'tip_zona' | 'buget' | 'suprafata' | 'cultura' | 'teren' | 'oameni';
  label: string; tip: 'text' | 'number' | 'select';
  placeholder?: string; optional?: boolean; suffix?: string;
  options?: { v: string; t: string }[];
};

const ZONE_ORAS = [{ v: 'centru', t: 'Centru' }, { v: 'rezidential', t: 'Cartier rezidențial' }, { v: 'industrial', t: 'Zonă industrială' }, { v: 'periferie', t: 'Periferie' }];
const buget: CampForm = { name: 'buget', label: 'Buget disponibil', tip: 'number', placeholder: 'ex. 150000', suffix: 'lei' };
const nume = (label: string, placeholder: string): CampForm => ({ name: 'nume_local', label, tip: 'text', placeholder, optional: true });
const oras = (label = 'Localitate', placeholder = 'ex. Cluj-Napoca', optional = false): CampForm => ({ name: 'localitate', label, tip: 'text', placeholder, optional });
const zona = (label = 'Tip zonă', options = ZONE_ORAS): CampForm => ({ name: 'tip_zona', label, tip: 'select', options });
const mp = (label = 'Suprafață', placeholder = 'ex. 90', optional = true): CampForm => ({ name: 'suprafata', label, tip: 'number', placeholder, suffix: 'mp', optional });

const variante = (label: string, v: Record<string, { nume: string }>, d: ContinutDom): CampForm => ({ name: 'concept', label, tip: 'select', options: cheiVizibile(Object.keys(v), d).map(k => ({ v: k, t: v[k].nume })) });
const oameni = (label: string): CampForm => ({ name: 'oameni', label, tip: 'number', placeholder: 'ex. 2', suffix: 'oameni', optional: true });

export function campuriPentru(tip: string, form: Record<string, string>): CampForm[] {
  const c = CONTINUT[tip];
  const baza = c?.nou ? DOMENIU_CORE[domeniuDin(tip)] : tip;
  let l = campuriCod(baza, form, c ?? { id: tip });
  // domeniu nou pe core de restaurant: conceptul se alege din variantele lui
  if (c?.nou && baza === 'restaurant') l = [{ name: 'concept', label: 'Ce fel de local', tip: 'select', options: cheiVizibile(Object.keys(NUME_CONCEPT), c).map(k => ({ v: k, t: NUME_CONCEPT[k] })) }, ...l.filter(x => x.name !== 'concept')];
  // o singură variantă: nu mai întrebăm, dar o trimitem
  return l.filter(x => !c?.formular?.[x.name]?.ascuns).map(x => { const m = c?.formular?.[x.name]; return m ? { ...x, label: m.label || x.label, placeholder: m.placeholder ?? x.placeholder } : x; });
}
export const hintDomeniu = (tip: string) => CONTINUT[tip]?.hint ?? HINT_DOMENIU[CONTINUT[tip]?.nou ? DOMENIU_CORE[domeniuDin(tip)] : tip] ?? '';

function campuriCod(tip: string, form: Record<string, string>, d: ContinutDom): CampForm[] {
  switch (tip) {
    case 'restaurant': return [nume('Numele localului', 'ex. La Bunica'), { name: 'concept', label: 'Concept', tip: 'text', placeholder: 'ex. bistro, pizzerie, cafenea, food truck', optional: true }, oras(), zona(), buget, mp()];
    case 'pensiune': return [nume('Numele pensiunii', 'ex. Casa din Deal'), oras('Localitate / stațiune', 'ex. Bran'), zona('Unde e', [{ v: 'munte', t: 'La munte' }, { v: 'litoral', t: 'La mare' }, { v: 'rural', t: 'La țară / agroturism' }, { v: 'oras', t: 'În oraș' }]), buget, mp('Suprafața construită', 'ex. 350')];
    case 'salon': return [nume('Numele salonului', 'ex. Studio Bella'), oras(), zona(), buget, mp('Suprafața spațiului', 'ex. 80')];
    case 'spalatorie_auto': return [nume('Numele spălătoriei', 'ex. Spălătoria Expres'), oras(), zona('Unde e terenul', [{ v: 'centru', t: 'Pe un drum principal, trafic mare' }, { v: 'rezidential', t: 'În cartier' }, { v: 'industrial', t: 'Zonă industrială' }, { v: 'periferie', t: 'La ieșirea din oraș' }]), buget, mp('Suprafața terenului', 'ex. 500', false)];
    case 'constructii': return [nume('Numele firmei', 'ex. Renovări Rapide'), oras('Orașul sau zona în care lucrezi', 'ex. Brașov și împrejurimi'), buget];
    case 'magazin_online': return [nume('Numele magazinului / brandul', 'ex. Natura Shop'), { name: 'concept', label: 'Ce vinzi', tip: 'text', placeholder: 'ex. cosmetice naturale, haine, jucării', optional: true }, buget, mp('Depozit', 'lasă gol dacă nu ai')];
    case 'agentie_turism': return [nume('Numele agenției', 'ex. Vacanțe Senine'), oras(), zona(), buget, mp('Suprafața biroului', 'ex. 30')];
    case 'retail': return [{ name: 'concept', label: 'Ce fel de magazin', tip: 'select', options: cheiVizibile(Object.keys(NUME_TIP) as TipRetail[], d).map(k => ({ v: k, t: NUME_TIP[k] }))}, nume('Numele magazinului', 'ex. Magazinul din colț'), oras(), zona(), buget, mp('Suprafața magazinului', 'ex. 80', false)];
    case 'software': return [variante('Ce vinzi', VAR_DIGITAL, d), nume('Numele produsului', 'ex. Orar Simplu'), buget];
    case 'servicii_b2b': return [variante('Ce servicii vinzi', VAR_B2B, d), oameni('Câți oameni lucrează pentru clienți'), nume('Numele firmei', 'ex. Studio Nord'), oras('Localitate', 'ex. Iași', true), buget];
    case 'atelier': return [variante('Ce produci', VAR_ATELIER, d), oameni('Câți oameni în producție'), mp('Suprafața atelierului', 'ex. 120', false), nume('Numele atelierului', 'ex. Atelierul de Lemn'), oras('Localitate', 'ex. Sibiu', true), buget];
    case 'agro': {
      const grupuri = grupuriAgro(d);
      const v = (grupuri.includes(form.concept as VariantaAgro) ? form.concept : grupuri[0] ?? 'cereale') as VariantaAgro;
      const culturi = CULTURI[v] ?? CULTURI.cereale;
      const c = culturi.find(x => x.id === form.cultura) ?? culturi[0];
      const u = UNITATE_NUME[c.unitate];
      const campuri: CampForm[] = [
        { name: 'concept', label: 'Ce faci', tip: 'select', options: grupuri.map(x => ({ v: x, t: NUME_VARIANTA[x] })) },
        { name: 'cultura', label: 'Cultura', tip: 'select', options: culturi.map(x => ({ v: x.id, t: x.nume })) },
        { name: 'suprafata', label: c.unitate === 'stupi' ? 'Câți stupi' : c.unitate === 'mp' ? (bazaAgro(v) === 'pepiniera' ? 'Suprafața serei' : 'Suprafața solarului') : 'Suprafața', tip: 'number', placeholder: c.unitate === 'ha' ? 'ex. 50' : c.unitate === 'stupi' ? 'ex. 60' : 'ex. 1000', suffix: u.scurt },
      ];
      if (c.unitate === 'ha') campuri.push({ name: 'teren', label: 'Terenul', tip: 'select', options: [{ v: 'arenda', t: 'Îl iau în arendă' }, { v: 'propriu', t: 'E al meu' }] });
      campuri.push(oras('Județul', 'ex. Dolj', true), nume('Numele fermei', 'ex. Ferma Verde'), buget);
      return campuri;
    }
    default: return [nume('Numele afacerii', ''), oras(), buget];
  }
}

export const HINT_DOMENIU: Record<string, string> = {
  restaurant: 'Avem date de chirie și salarii pentru câteva orașe mari; restul sunt estimări pe care le ajustezi.',
  pensiune: 'Camere, tarife, grad de ocupare pe luni; valorile de pornire sunt estimări pe care le ajustezi.',
  salon: 'Posturi, servicii și programări; valorile de pornire sunt estimări pe care le ajustezi.',
  spalatorie_auto: 'Boxe self-service sau cu personal, spălări pe zi, apă și chimicale.',
  constructii: 'Echipe, lucrări, materiale și subcontractori; valorile de pornire sunt estimări.',
  magazin_online: 'Conversie, reclame, retururi și curier; vezi imediat cât rămâne dintr-o comandă.',
  agentie_turism: 'Intermediară sau organizatoare, cu vitrină sau online; comisioane și calculator de excursii.',
  retail: 'Rulaj și marjă pe categorii, produse diferite (SKU), zile de stoc, termen la furnizori, pierderi.',
  software: 'Câți abonați îți trebuie, câți pleacă pe lună și cât te costă un client nou.',
  servicii_b2b: 'Câte ore poți vinde, cât câștigi pe oră și când îți intră banii.',
  atelier: 'Ce încape în program, ce produs merită și cine plătește materialele.',
  agro: 'Calendarul lucrărilor, recolta și încasările pe luni, ani până la rod; cifrele de pornire sunt estimări.',
};
