// Fermă: culturi mari, legume în solar, arbuști fructiferi, apicultură, pepinieră.
// Calcul propriu, lună cu lună pe 5 ani: costurile vin în valuri după calendarul lucrărilor, încasările la recoltă (cu decalaj),
// culturile perene au ani fără producție. Motorul general nu poate face asta (el repetă o lună „tip”).
// TOATE valorile implicite (randamente, prețuri, costuri pe ha/mp/stup, ani până la rod) sunt estimări orientative ale platformei, nu surse verificate.
import { cuInv, cuEchipa, varianteDin, continutActiv, cheieVar, type ContinutDom } from './continut';
import type { LinieInvestitie, PostPersonal } from './financiar';

export type VariantaAgro = 'cereale' | 'legume' | 'arbusti' | 'apicultura' | 'pepiniera';
export type UnitateAgro = 'ha' | 'mp' | 'stupi';
export type OpAgro = { id: string; nume: string; luna: number; cost: number; perProdus?: boolean; mec?: boolean; cheie?: string };
export type VanzareAgro = { luna: number; pct: number };
type LinieInvTpl = { id: string; grup: string; nume: string; peUnitate: number; fix?: number; cheie?: string; faraCheie?: string; nota: string; unitate?: string };
export type CulturaTpl = {
  id: string; nume: string; unitate: UnitateAgro; produs: 'kg' | 'buc';
  randament: number; pret: number; pierderi: number; lunaStart: number; decalaj: number;
  ops: OpAgro[]; vanzari: VanzareAgro[]; rod: number[]; arenda: number; lunaArenda: number;
  investitie: LinieInvTpl[];
  procesare: { nume: string; pret: number; cost: number; investitie: number };
};
export type IntrebareAgro = { id: string; t: string; d: string };
export type ModelAgro = {
  varianta: VariantaAgro; cultura: string;
  unitati: number; randament: number; pret: number; pierderi: number;
  ops: OpAgro[]; vanzari: VanzareAgro[]; decalaj: number; rod: number[]; lunaStart: number;
  terenPropriu: boolean; arendaUnit: number; lunaArenda: number;
  sprijinAn: number; lunaSprijin: number;
  raspunsuri: Record<string, boolean>;
  procesat: { activ: boolean; pct: number; pret: number; cost: number };
  seceta: number; pretMic: number; anBun: number;
  misiuni: Record<string, boolean>;
};

const op = (id: string, nume: string, luna: number, cost: number, x: Partial<OpAgro> = {}): OpAgro => ({ id, nume, luna, cost, ...x });
const inv = (id: string, grup: string, nume: string, peUnitate: number, nota: string, x: Partial<LinieInvTpl> = {}): LinieInvTpl => ({ id, grup, nume, peUnitate, nota, ...x });
// lunile: 0 = ianuarie … 11 = decembrie

const UTILAJE_CEREALE: LinieInvTpl[] = [
  inv('tractor', 'utilaje', 'Tractor (second-hand, 150–200 CP)', 0, 'Cu utilaje proprii; altfel plătești prestări pe ha.', { fix: 350000, cheie: 'utilaje' }),
  inv('semanatoare', 'utilaje', 'Semănătoare', 0, 'Estimare.', { fix: 80000, cheie: 'utilaje' }),
  inv('pregatire', 'utilaje', 'Plug, disc, combinator', 0, 'Estimare.', { fix: 70000, cheie: 'utilaje' }),
  inv('erbicidator', 'utilaje', 'Mașină de erbicidat', 0, 'Estimare.', { fix: 40000, cheie: 'utilaje' }),
  inv('magazie', 'constructii', 'Magazie / depozit pentru recoltă', 0, 'Dacă păstrezi recolta ca s-o vinzi mai târziu.', { fix: 60000, cheie: 'depozitare' }),
];

export const CULTURI: Record<VariantaAgro, CulturaTpl[]> = {
  cereale: [
    { id: 'grau', nume: 'Grâu', unitate: 'ha', produs: 'kg', randament: 5500, pret: 1.0, pierderi: 3, lunaStart: 8, decalaj: 1, rod: [1], arenda: 1000, lunaArenda: 9,
      ops: [op('arat', 'Pregătirea terenului și semănat', 9, 900, { mec: true }), op('samanta', 'Sămânță certificată', 9, 700), op('ingrasamant', 'Îngrășăminte', 2, 1300), op('erbicid', 'Erbicidare', 3, 250), op('tratamente', 'Fungicide și insecticide', 4, 450), op('recoltare', 'Recoltare și transport', 6, 550, { mec: true })],
      vanzari: [{ luna: 6, pct: 60 }, { luna: 10, pct: 40 }], investitie: UTILAJE_CEREALE,
      procesare: { nume: 'Făină măcinată la moară proprie, la sac', pret: 2.2, cost: 0.6, investitie: 120000 } },
    { id: 'porumb', nume: 'Porumb', unitate: 'ha', produs: 'kg', randament: 7000, pret: 0.9, pierderi: 4, lunaStart: 2, decalaj: 1, rod: [1], arenda: 1000, lunaArenda: 9,
      ops: [op('arat', 'Pregătirea terenului', 2, 800, { mec: true }), op('samanta', 'Sămânță hibridă', 3, 1100), op('ingrasamant', 'Îngrășăminte', 3, 1300), op('semanat', 'Semănat', 3, 250, { mec: true }), op('erbicid', 'Erbicidare', 4, 300), op('tratamente', 'Tratamente', 5, 200), op('recoltare', 'Recoltare și transport', 9, 550, { mec: true }), op('uscare', 'Uscare', 9, 400)],
      vanzari: [{ luna: 9, pct: 60 }, { luna: 0, pct: 40 }], investitie: UTILAJE_CEREALE,
      procesare: { nume: 'Mălai la sac', pret: 2.5, cost: 0.7, investitie: 100000 } },
    { id: 'floarea', nume: 'Floarea-soarelui', unitate: 'ha', produs: 'kg', randament: 2800, pret: 2.0, pierderi: 3, lunaStart: 2, decalaj: 1, rod: [1], arenda: 1000, lunaArenda: 9,
      ops: [op('arat', 'Pregătirea terenului', 2, 800, { mec: true }), op('samanta', 'Sămânță hibridă', 3, 900), op('ingrasamant', 'Îngrășăminte', 3, 800), op('semanat', 'Semănat', 3, 250, { mec: true }), op('erbicid', 'Erbicidare', 4, 350), op('tratamente', 'Tratamente', 5, 250), op('recoltare', 'Recoltare și transport', 8, 450, { mec: true })],
      vanzari: [{ luna: 8, pct: 70 }, { luna: 11, pct: 30 }], investitie: UTILAJE_CEREALE,
      procesare: { nume: 'Ulei presat la rece, îmbuteliat', pret: 6.5, cost: 1.8, investitie: 90000 } },
  ],
  legume: [
    { id: 'rosii', nume: 'Roșii în solar', unitate: 'mp', produs: 'kg', randament: 10, pret: 5, pierderi: 10, lunaStart: 1, decalaj: 0, rod: [1], arenda: 0.1, lunaArenda: 9,
      ops: [op('rasaduri', 'Răsaduri', 2, 4), op('pregatire', 'Pregătirea solului și îngrășământ de bază', 2, 2), op('fertirigare', 'Fertirigare și tratamente', 4, 3), op('fertirigare2', 'Fertirigare și tratamente', 6, 3), op('apa', 'Apă și curent pentru irigat', 6, 1.5), op('manopera', 'Sezonieri (legat, copilit, cules)', 5, 6), op('folie', 'Înlocuire folie (o dată la 3–4 ani, pe an)', 1, 1), op('incalzire', 'Încălzirea solarului', 1, 6, { cheie: 'incalzire' }), op('incalzire2', 'Încălzirea solarului', 10, 4, { cheie: 'incalzire' })],
      vanzari: [{ luna: 5, pct: 15 }, { luna: 6, pct: 30 }, { luna: 7, pct: 30 }, { luna: 8, pct: 20 }, { luna: 9, pct: 5 }],
      investitie: [inv('solar', 'constructii', 'Solar (structură și folie)', 60, 'Pe mp.', { unitate: 'mp' }), inv('picurare', 'irigatii', 'Irigare prin picurare', 8, 'Pe mp.', { unitate: 'mp' }), inv('fantana', 'irigatii', 'Sursă de apă (foraj sau bazin)', 0, 'Estimare.', { fix: 15000 }), inv('incalzire', 'constructii', 'Sistem de încălzire pentru solar', 25, 'Pe mp; centrală pe lemne sau gaz.', { cheie: 'incalzire', unitate: 'mp' }), inv('motocultor', 'utilaje', 'Motocultor și unelte', 0, 'Estimare.', { fix: 9000 })],
      procesare: { nume: 'Zacuscă / bulion la borcan', pret: 14, cost: 6, investitie: 40000 } },
    { id: 'castraveti', nume: 'Castraveți în solar', unitate: 'mp', produs: 'kg', randament: 12, pret: 4, pierderi: 10, lunaStart: 1, decalaj: 0, rod: [1], arenda: 0.1, lunaArenda: 9,
      ops: [op('rasaduri', 'Răsaduri / sămânță', 2, 3), op('pregatire', 'Pregătirea solului și îngrășământ', 2, 2), op('fertirigare', 'Fertirigare și tratamente', 4, 3), op('fertirigare2', 'Fertirigare și tratamente', 6, 2), op('apa', 'Apă și curent pentru irigat', 5, 1.5), op('manopera', 'Sezonieri (palisat, cules zilnic)', 5, 7), op('folie', 'Înlocuire folie (pe an)', 1, 1), op('incalzire', 'Încălzirea solarului', 1, 6, { cheie: 'incalzire' })],
      vanzari: [{ luna: 4, pct: 20 }, { luna: 5, pct: 35 }, { luna: 6, pct: 30 }, { luna: 7, pct: 15 }],
      investitie: [inv('solar', 'constructii', 'Solar (structură și folie)', 60, 'Pe mp.', { unitate: 'mp' }), inv('picurare', 'irigatii', 'Irigare prin picurare', 8, 'Pe mp.', { unitate: 'mp' }), inv('fantana', 'irigatii', 'Sursă de apă (foraj sau bazin)', 0, 'Estimare.', { fix: 15000 }), inv('incalzire', 'constructii', 'Sistem de încălzire pentru solar', 25, 'Pe mp.', { cheie: 'incalzire', unitate: 'mp' }), inv('motocultor', 'utilaje', 'Motocultor și unelte', 0, 'Estimare.', { fix: 9000 })],
      procesare: { nume: 'Murături la borcan', pret: 12, cost: 5, investitie: 35000 } },
    { id: 'ardei', nume: 'Ardei în solar', unitate: 'mp', produs: 'kg', randament: 6, pret: 6, pierderi: 8, lunaStart: 1, decalaj: 0, rod: [1], arenda: 0.1, lunaArenda: 9,
      ops: [op('rasaduri', 'Răsaduri', 2, 4), op('pregatire', 'Pregătirea solului și îngrășământ', 2, 2), op('fertirigare', 'Fertirigare și tratamente', 4, 2.5), op('fertirigare2', 'Fertirigare și tratamente', 6, 2.5), op('apa', 'Apă și curent pentru irigat', 6, 1.5), op('manopera', 'Sezonieri', 6, 5), op('folie', 'Înlocuire folie (pe an)', 1, 1), op('incalzire', 'Încălzirea solarului', 1, 6, { cheie: 'incalzire' })],
      vanzari: [{ luna: 6, pct: 25 }, { luna: 7, pct: 35 }, { luna: 8, pct: 30 }, { luna: 9, pct: 10 }],
      investitie: [inv('solar', 'constructii', 'Solar (structură și folie)', 60, 'Pe mp.', { unitate: 'mp' }), inv('picurare', 'irigatii', 'Irigare prin picurare', 8, 'Pe mp.', { unitate: 'mp' }), inv('fantana', 'irigatii', 'Sursă de apă (foraj sau bazin)', 0, 'Estimare.', { fix: 15000 }), inv('incalzire', 'constructii', 'Sistem de încălzire pentru solar', 25, 'Pe mp.', { cheie: 'incalzire', unitate: 'mp' }), inv('motocultor', 'utilaje', 'Motocultor și unelte', 0, 'Estimare.', { fix: 9000 })],
      procesare: { nume: 'Zacuscă la borcan', pret: 16, cost: 7, investitie: 40000 } },
  ],
  arbusti: [
    { id: 'afine', nume: 'Afine', unitate: 'ha', produs: 'kg', randament: 10000, pret: 15, pierderi: 8, lunaStart: 2, decalaj: 0, rod: [0, 0.15, 0.4, 0.7, 1], arenda: 1000, lunaArenda: 9,
      ops: [op('taieri', 'Tăieri (manoperă)', 1, 3000), op('fertilizare', 'Fertilizare', 3, 3500), op('tratamente', 'Tratamente', 4, 2500), op('irigare', 'Apă și curent pentru irigat', 6, 2000), op('intretinere', 'Întreținere (mulci, ierbicidat)', 5, 1500), op('recoltare', 'Cules manual și ambalare (pe kg)', 6, 3, { perProdus: true })],
      vanzari: [{ luna: 5, pct: 10 }, { luna: 6, pct: 50 }, { luna: 7, pct: 40 }],
      investitie: [inv('plante', 'plantatie', 'Plante (circa 3.500 pe ha)', 52000, 'Pe ha.'), inv('sol', 'plantatie', 'Pregătirea solului, turbă, mulci, plantare', 30000, 'Pe ha; afinul cere sol acid.'), inv('irigatii', 'irigatii', 'Irigare prin picurare și fertirigare', 25000, 'Pe ha.'), inv('fantana', 'irigatii', 'Sursă de apă (foraj sau bazin)', 0, 'Estimare.', { fix: 25000 }), inv('plasa', 'plantatie', 'Plasă antigrindină cu structură', 60000, 'Pe ha.', { cheie: 'plasa' }), inv('gard', 'plantatie', 'Împrejmuire', 20000, 'Pe ha, orientativ.')],
      procesare: { nume: 'Gem / suc de afine la borcan', pret: 40, cost: 12, investitie: 45000 } },
    { id: 'zmeura', nume: 'Zmeură', unitate: 'ha', produs: 'kg', randament: 8000, pret: 14, pierderi: 10, lunaStart: 2, decalaj: 0, rod: [0.3, 0.8, 1], arenda: 1000, lunaArenda: 9,
      ops: [op('taieri', 'Tăieri și palisare', 2, 3000), op('fertilizare', 'Fertilizare', 3, 3000), op('tratamente', 'Tratamente', 4, 2500), op('irigare', 'Apă și curent pentru irigat', 6, 1800), op('recoltare', 'Cules manual și ambalare (pe kg)', 6, 3.5, { perProdus: true })],
      vanzari: [{ luna: 5, pct: 30 }, { luna: 6, pct: 40 }, { luna: 8, pct: 30 }],
      investitie: [inv('plante', 'plantatie', 'Butași (circa 10.000 pe ha)', 30000, 'Pe ha.'), inv('sol', 'plantatie', 'Pregătirea solului și plantare', 15000, 'Pe ha.'), inv('spalier', 'plantatie', 'Spalier (stâlpi și sârmă)', 25000, 'Pe ha.'), inv('irigatii', 'irigatii', 'Irigare prin picurare', 22000, 'Pe ha.'), inv('fantana', 'irigatii', 'Sursă de apă', 0, 'Estimare.', { fix: 25000 }), inv('plasa', 'plantatie', 'Plasă antigrindină cu structură', 60000, 'Pe ha.', { cheie: 'plasa' })],
      procesare: { nume: 'Gem / sirop de zmeură', pret: 38, cost: 12, investitie: 45000 } },
    { id: 'aronia', nume: 'Aronia', unitate: 'ha', produs: 'kg', randament: 10000, pret: 3, pierderi: 5, lunaStart: 2, decalaj: 1, rod: [0, 0.2, 0.5, 0.8, 1], arenda: 1000, lunaArenda: 9,
      ops: [op('taieri', 'Tăieri', 1, 1500), op('fertilizare', 'Fertilizare', 3, 2000), op('tratamente', 'Tratamente', 4, 1000), op('recoltare', 'Recoltare (pe kg)', 7, 0.8, { perProdus: true })],
      vanzari: [{ luna: 7, pct: 70 }, { luna: 10, pct: 30 }],
      investitie: [inv('plante', 'plantatie', 'Plante (circa 2.500 pe ha)', 25000, 'Pe ha.'), inv('sol', 'plantatie', 'Pregătirea solului și plantare', 12000, 'Pe ha.'), inv('irigatii', 'irigatii', 'Irigare prin picurare', 20000, 'Pe ha.', { cheie: 'irigatii' }), inv('plasa', 'plantatie', 'Plasă antigrindină', 60000, 'Pe ha.', { cheie: 'plasa' })],
      procesare: { nume: 'Suc de aronia la sticlă', pret: 15, cost: 5, investitie: 50000 } },
  ],
  apicultura: [
    { id: 'poliflora', nume: 'Miere polifloră', unitate: 'stupi', produs: 'kg', randament: 25, pret: 18, pierderi: 2, lunaStart: 1, decalaj: 1, rod: [0.6, 1], arenda: 0, lunaArenda: 9,
      ops: [op('hranire', 'Hrănire de primăvară (sirop, turte)', 2, 40), op('varroa', 'Tratamente varroa', 7, 30), op('varroa2', 'Tratament de toamnă', 9, 15), op('faguri', 'Faguri artificiali și ceară', 3, 20), op('iernare', 'Înlocuirea familiilor pierdute peste iarnă', 3, 35), op('pastoral', 'Transport în pastoral (motorină, vatră)', 4, 60, { cheie: 'pastoral' }), op('borcane', 'Recoltare și extracție (pe kg)', 6, 0.5, { perProdus: true })],
      vanzari: [{ luna: 6, pct: 40 }, { luna: 7, pct: 40 }, { luna: 8, pct: 20 }],
      investitie: [inv('stupi', 'stupina', 'Stup echipat', 450, 'Pe stup.', { unitate: 'stup' }), inv('familii', 'stupina', 'Familie de albine', 350, 'Pe stup.', { unitate: 'stup' }), inv('centrifuga', 'echipamente', 'Centrifugă, maturator, echipament de extracție', 0, 'Estimare.', { fix: 8000 }), inv('echipament', 'echipamente', 'Costum, afumător, unelte', 0, 'Estimare.', { fix: 1500 }), inv('platforma', 'utilaje', 'Platformă / remorcă pentru pastoral', 0, 'Estimare.', { fix: 40000, cheie: 'pastoral' })],
      procesare: { nume: 'Miere la borcan, cu etichetă, vândută direct', pret: 35, cost: 4, investitie: 5000 } },
    { id: 'salcam', nume: 'Miere de salcâm', unitate: 'stupi', produs: 'kg', randament: 18, pret: 25, pierderi: 2, lunaStart: 1, decalaj: 1, rod: [0.6, 1], arenda: 0, lunaArenda: 9,
      ops: [op('hranire', 'Hrănire de primăvară', 2, 40), op('varroa', 'Tratamente varroa', 7, 30), op('varroa2', 'Tratament de toamnă', 9, 15), op('faguri', 'Faguri artificiali', 3, 20), op('iernare', 'Înlocuirea familiilor pierdute', 3, 35), op('pastoral', 'Transport în pastoral la salcâm', 4, 60, { cheie: 'pastoral' }), op('borcane', 'Recoltare și extracție (pe kg)', 5, 0.5, { perProdus: true })],
      vanzari: [{ luna: 5, pct: 60 }, { luna: 8, pct: 40 }],
      investitie: [inv('stupi', 'stupina', 'Stup echipat', 450, 'Pe stup.', { unitate: 'stup' }), inv('familii', 'stupina', 'Familie de albine', 350, 'Pe stup.', { unitate: 'stup' }), inv('centrifuga', 'echipamente', 'Centrifugă și echipament de extracție', 0, 'Estimare.', { fix: 8000 }), inv('echipament', 'echipamente', 'Costum, afumător, unelte', 0, 'Estimare.', { fix: 1500 }), inv('platforma', 'utilaje', 'Platformă / remorcă pentru pastoral', 0, 'Estimare.', { fix: 40000, cheie: 'pastoral' })],
      procesare: { nume: 'Miere la borcan, vândută direct', pret: 45, cost: 4, investitie: 5000 } },
  ],
  pepiniera: [
    { id: 'rasaduri', nume: 'Răsaduri de legume și flori (în seră)', unitate: 'mp', produs: 'buc', randament: 500, pret: 1.2, pierderi: 15, lunaStart: 0, decalaj: 0, rod: [1], arenda: 0, lunaArenda: 9,
      ops: [op('seminte', 'Semințe, substrat, tăvi', 0, 80), op('seminte2', 'Semințe și substrat (al doilea ciclu)', 2, 70), op('incalzire', 'Încălzire', 0, 15), op('incalzire2', 'Încălzire', 1, 15), op('incalzire3', 'Încălzire', 2, 10), op('manopera', 'Manoperă (repicat, udat)', 2, 40), op('ghivece', 'Ghivece și ambalaje', 3, 25)],
      vanzari: [{ luna: 2, pct: 20 }, { luna: 3, pct: 45 }, { luna: 4, pct: 35 }],
      investitie: [inv('sera', 'constructii', 'Seră (structură, policarbonat sau folie dublă)', 250, 'Pe mp.', { unitate: 'mp' }), inv('mese', 'constructii', 'Mese de cultură', 40, 'Pe mp.', { unitate: 'mp' }), inv('incalzire', 'constructii', 'Sistem de încălzire', 0, 'Estimare.', { fix: 30000 }), inv('irigare', 'irigatii', 'Udare prin aspersie / ceață', 10, 'Pe mp.', { unitate: 'mp' })],
      procesare: { nume: 'Vânzare cu amănuntul, la ghiveci', pret: 3, cost: 0.6, investitie: 8000 } },
    { id: 'puieti', nume: 'Puieți de pomi fructiferi (în câmp)', unitate: 'ha', produs: 'buc', randament: 30000, pret: 12, pierderi: 20, lunaStart: 2, decalaj: 0, rod: [0, 1], arenda: 1000, lunaArenda: 9,
      ops: [op('portaltoi', 'Portaltoi', 2, 60000), op('altoire', 'Altoire (manoperă)', 7, 20000), op('tratamente', 'Tratamente', 4, 6000), op('irigare', 'Irigare', 6, 4000), op('scoatere', 'Scoatere și ambalare (pe bucată)', 9, 0.8, { perProdus: true })],
      vanzari: [{ luna: 9, pct: 50 }, { luna: 10, pct: 20 }, { luna: 2, pct: 30 }],
      investitie: [inv('irigatii', 'irigatii', 'Irigare prin picurare', 22000, 'Pe ha.'), inv('fantana', 'irigatii', 'Sursă de apă', 0, 'Estimare.', { fix: 25000 }), inv('gard', 'plantatie', 'Împrejmuire', 20000, 'Pe ha.'), inv('depozit', 'constructii', 'Depozit răcit pentru puieți', 0, 'Estimare.', { fix: 40000 })],
      procesare: { nume: 'Vânzare cu amănuntul, cu ghiveci', pret: 25, cost: 4, investitie: 10000 } },
  ],
};

export const NUME_VARIANTA: Record<VariantaAgro, string> = { cereale: 'Culturi mari', legume: 'Legume în solar', arbusti: 'Arbuști fructiferi', apicultura: 'Apicultură', pepiniera: 'Pepinieră' };
export const DESCRIERE_VARIANTA: Record<VariantaAgro, string> = {
  cereale: 'Grâu, porumb, floarea-soarelui. Încasezi o dată pe an.',
  legume: 'Roșii, castraveți, ardei. Muncă multă, încasări vara.',
  arbusti: 'Afine, zmeură, aronia. Ani de așteptare până la rod.',
  apicultura: 'Miere. Investiție mică, risc la iernare.',
  pepiniera: 'Răsaduri în seră sau puieți în câmp.',
};
export const UNITATE_NUME: Record<UnitateAgro, { scurt: string; lung: string }> = { ha: { scurt: 'ha', lung: 'hectare' }, mp: { scurt: 'mp', lung: 'mp' }, stupi: { scurt: 'stupi', lung: 'stupi' } };

export const INTREBARI_AGRO: Record<VariantaAgro, IntrebareAgro[]> = {
  cereale: [
    { id: 'utilaje', t: 'Ai sau cumperi utilaje proprii?', d: 'Altfel plătești prestări pe ha. Cu utilaje, lucrările costă mai puțin pe ha, dar investiția e mare.' },
    { id: 'depozitare', t: 'Păstrezi recolta ca s-o vinzi mai târziu?', d: 'Prețul e de obicei mai bun după recoltă; ai nevoie de magazie.' },
  ],
  legume: [
    { id: 'incalzire', t: 'Încălzești solarul?', d: 'Începi mai devreme și produci mai mult, dar plătești încălzirea.' },
  ],
  arbusti: [
    { id: 'plasa', t: 'Pui plasă antigrindină?', d: 'Investiție mare, dar o grindină poate distruge recolta unui an.' },
    { id: 'irigatii', t: 'Irigi?', d: 'La afine și zmeură irigarea e practic obligatorie; aici întrebăm pentru aronia.' },
  ],
  apicultura: [
    { id: 'pastoral', t: 'Practici stupăritul pastoral (muți stupii la cules)?', d: 'Produci mai multă miere, dar ai nevoie de remorcă și plătești transportul.' },
  ],
  pepiniera: [],
};
const PASTORAL_RANDAMENT = 1.6;
const INCALZIRE_RANDAMENT = 1.4;
const MEC_PROPRII = 0.45; // cu utilaje proprii, lucrările mecanizate costă ~45% (motorină, reparații), estimare

// Culturi modificate sau adăugate din panou. Cheia e „grup/cultură”; un domeniu nou primește grupurile lui.
const BAZA_AGRO: Record<string, VariantaAgro> = {};
export const bazaAgro = (v: VariantaAgro): VariantaAgro => BAZA_AGRO[v] ?? v;
for (const { cheie, baza, v, nou } of varianteDin('agro')) {
  const [gb, cb] = baza.split('/') as [VariantaAgro, string];
  const dom = nou ? cheie.split('__')[0] + '__' : '', g = (dom + cheie.replace(dom, '').split('/')[0]) as VariantaAgro, id = cheie.split('/')[1];
  const b = CULTURI[gb]?.find(c => c.id === cb) ?? CULTURI.cereale[0];
  if (!CULTURI[g]) { CULTURI[g] = []; NUME_VARIANTA[g] = NUME_VARIANTA[gb]; DESCRIERE_VARIANTA[g] = DESCRIERE_VARIANTA[gb]; INTREBARI_AGRO[g] = INTREBARI_AGRO[gb]; BAZA_AGRO[g] = gb; }
  const c = { ...b, ...(v.model as Partial<CulturaTpl> | undefined), id, nume: v.nume || b.nume };
  const l = CULTURI[g].filter(x => x.id !== id); const poz = CULTURI[g].findIndex(x => x.id === id);
  if (v.ascuns) { if (l.length) CULTURI[g] = l; } else if (poz >= 0) CULTURI[g] = CULTURI[g].map(x => x.id === id ? c : x); else CULTURI[g] = [...l, c];
}
// grupurile (culturi mari, legume…) pe care le arată un domeniu
export function grupuriAgro(d: ContinutDom = continutActiv()): VariantaAgro[] {
  const t = Object.keys(CULTURI) as VariantaAgro[];
  if (!d.nou) return t.filter(g => !g.includes('__'));
  const ale = new Set(Object.entries(d.variante ?? {}).filter(([, v]) => !v.ascuns).map(([k]) => cheieVar(d, k).split('/')[0]));
  return t.filter(g => ale.has(g));
}
export function agroNou(varianta: VariantaAgro, culturaId?: string, unitati?: number, terenPropriu?: boolean): ModelAgro {
  const t = CULTURI[varianta].find(c => c.id === culturaId) ?? CULTURI[varianta][0];
  const implicit = t.unitate === 'ha' ? (bazaAgro(varianta) === 'cereale' ? 50 : bazaAgro(varianta) === 'pepiniera' ? 1 : 2) : t.unitate === 'stupi' ? 60 : (bazaAgro(varianta) === 'pepiniera' ? 300 : 1000);
  return {
    varianta, cultura: t.id, unitati: unitati && unitati > 0 ? unitati : implicit,
    randament: t.randament, pret: t.pret, pierderi: t.pierderi,
    ops: t.ops.map(o => ({ ...o })), vanzari: t.vanzari.map(v => ({ ...v })), decalaj: t.decalaj, rod: [...t.rod], lunaStart: t.lunaStart,
    terenPropriu: terenPropriu ?? (t.arenda === 0 || t.unitate !== 'ha'), arendaUnit: t.arenda, lunaArenda: t.lunaArenda,
    sprijinAn: 0, lunaSprijin: 11,
    raspunsuri: bazaAgro(varianta) === 'arbusti' ? { irigatii: true } : {},
    procesat: { activ: false, pct: 30, pret: t.procesare.pret, cost: t.procesare.cost },
    seceta: 25, pretMic: 15, anBun: 15, misiuni: {},
  };
}
export const AGRO_IMPLICIT = agroNou('cereale');
export const tplDin = (m: ModelAgro) => CULTURI[m.varianta].find(c => c.id === m.cultura) ?? CULTURI[m.varianta][0];

// ------- calculul lună cu lună -------
export const LUNI_AGRO = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'nov', 'dec'];
export type AgroCtx = { personalLuna: number; fixeLuna: number; pctVenit: number; investitie: number; capital: number; regim: 'micro' | 'profit'; cotaImpozit: number; factorR?: number; factorP?: number; faraSprijin?: boolean };
export type LunaAgro = { t: number; luna: number; an: number; venit: number; inputuri: number; arenda: number; personal: number; alte: number; sprijin: number; impozit: number; profitBrut: number; profitNet: number; cash: number };

export const randamentEfectiv = (m: ModelAgro) => m.randament * (m.raspunsuri.pastoral ? PASTORAL_RANDAMENT : 1) * (m.raspunsuri.incalzire ? INCALZIRE_RANDAMENT : 1);
export const opsActive = (m: ModelAgro) => m.ops.filter(o => !o.cheie || m.raspunsuri[o.cheie]);
export const rodAn = (m: ModelAgro, an: number) => m.rod.length ? m.rod[Math.min(an, m.rod.length - 1)] : 1;
export const productieAn = (m: ModelAgro, an: number, factorR = 1) => m.unitati * randamentEfectiv(m) * rodAn(m, an) * factorR;

export function agroSerie(m: ModelAgro, c: AgroCtx, luni = 60): LunaAgro[] {
  const fR = c.factorR ?? 1, fP = c.factorP ?? 1;
  const venit = new Array(luni + 24).fill(0), inputuri = new Array(luni + 24).fill(0), arenda = new Array(luni + 24).fill(0), sprijin = new Array(luni + 24).fill(0);
  const off = (luna: number) => ((luna - m.lunaStart) % 12 + 12) % 12;
  // prima lună de vânzare e recolta; vânzările din lunile de dinaintea ei (în anul agricol) sunt din recolta stocată, deci în anul următor
  const baza = m.vanzari.length ? off(m.vanzari[0].luna) : 0;
  const offV = (luna: number) => { const o = off(luna); return o < baza ? o + 12 : o; };
  const ops = opsActive(m);
  const sumaV = m.vanzari.reduce((a, v) => a + v.pct, 0) || 1;
  const pr = m.procesat.activ ? Math.min(100, m.procesat.pct) / 100 : 0;
  for (let an = 0; an * 12 < luni; an++) {
    const prodBrut = productieAn(m, an, fR);
    const prod = prodBrut * (1 - m.pierderi / 100);
    for (const o of ops) {
      const t = an * 12 + off(o.luna);
      const cost = o.perProdus ? o.cost * prodBrut : o.cost * m.unitati * (o.mec && m.raspunsuri.utilaje ? MEC_PROPRII : 1);
      inputuri[t] += cost;
    }
    // vânzare în stare proaspătă / en-gros, la lunile de vânzare, cu decalajul de plată
    for (const v of m.vanzari) venit[an * 12 + offV(v.luna) + m.decalaj] += prod * (1 - pr) * m.pret * fP * (v.pct / sumaV);
    // vânzare procesată: produci după recoltă și vinzi pe parcursul a 12 luni
    if (pr > 0) {
      const prim = baza;
      inputuri[an * 12 + prim] += prod * pr * m.procesat.cost;
      for (let k = 1; k <= 12; k++) venit[an * 12 + prim + k] += prod * pr * m.procesat.pret * fP / 12;
    }
    if (!m.terenPropriu && m.arendaUnit > 0) arenda[an * 12 + off(m.lunaArenda)] += m.arendaUnit * m.unitati;
    if (!c.faraSprijin && m.sprijinAn > 0) sprijin[an * 12 + off(m.lunaSprijin)] += m.sprijinAn;
  }
  const out: LunaAgro[] = [];
  let cash = c.capital - c.investitie;
  let anProfit = 0, anVenit = 0;
  for (let t = 0; t < luni; t++) {
    const alte = c.fixeLuna + venit[t] * c.pctVenit / 100;
    const pb = venit[t] + sprijin[t] - inputuri[t] - arenda[t] - c.personalLuna - alte;
    anProfit += pb; anVenit += venit[t];
    let imp = 0;
    if (t % 12 === 11) { imp = c.regim === 'micro' ? anVenit * c.cotaImpozit / 100 : Math.max(0, anProfit) * c.cotaImpozit / 100; anProfit = 0; anVenit = 0; }
    cash += pb - imp;
    out.push({ t, luna: (m.lunaStart + t) % 12, an: Math.floor(t / 12), venit: venit[t], inputuri: inputuri[t], arenda: arenda[t], personal: c.personalLuna, alte, sprijin: sprijin[t], impozit: imp, profitBrut: pb, profitNet: pb - imp, cash });
  }
  return out;
}

export function peAniAgro(s: LunaAgro[]) {
  const ani: { an: number; venit: number; inputuri: number; arenda: number; personal: number; alte: number; sprijin: number; impozit: number; profitNet: number; cashFinal: number }[] = [];
  for (const l of s) {
    if (!ani[l.an]) ani[l.an] = { an: l.an + 1, venit: 0, inputuri: 0, arenda: 0, personal: 0, alte: 0, sprijin: 0, impozit: 0, profitNet: 0, cashFinal: 0 };
    const a = ani[l.an]; a.venit += l.venit; a.inputuri += l.inputuri; a.arenda += l.arenda; a.personal += l.personal; a.alte += l.alte; a.sprijin += l.sprijin; a.impozit += l.impozit; a.profitNet += l.profitNet; a.cashFinal = l.cash;
  }
  return ani;
}

// Primul an cu producție întreagă (rod = 1), ca „an tip” pentru indicatori
export const anTip = (m: ModelAgro) => { const i = m.rod.findIndex(r => r >= 1); return i >= 0 ? Math.min(i, 4) : Math.min(m.rod.length - 1, 4); };

// Rezultatul în forma pe care o folosesc ecranele (aceleași câmpuri ca motorul)
export function agroRezultat(m: ModelAgro, c: AgroCtx) {
  const s = agroSerie(m, c, 60);
  const ani = peAniAgro(s);
  const at = anTip(m);
  // an tip calculat separat, „în regim”, ca să nu depindă de decalajul de la început
  const sReg = agroSerie({ ...m, rod: [1] }, { ...c, investitie: 0, capital: 0 }, 36).slice(12, 24);
  const tot = (k: keyof LunaAgro) => sReg.reduce((a, l) => a + (l[k] as number), 0);
  const venitAn = tot('venit'), inputAn = tot('inputuri'), arendaAn = tot('arenda'), personalAn = tot('personal'), sprijinAn = tot('sprijin');
  const fixeAn = c.fixeLuna * 12, pctAn = venitAn * c.pctVenit / 100;
  const profitAn = venitAn + sprijinAn - inputAn - arendaAn - personalAn - fixeAn - pctAn;
  const impAn = c.regim === 'micro' ? venitAn * c.cotaImpozit / 100 : Math.max(0, profitAn) * c.cotaImpozit / 100;
  const nevar = inputAn - opsActive(m).filter(o => o.perProdus).reduce((a, o) => a + o.cost * productieAn(m, 9, c.factorR ?? 1), 0);
  const fixeTot = (nevar + arendaAn + personalAn + fixeAn - sprijinAn) / 12;
  let min = s[0]?.cash ?? 0, lunaMin = 0, lunaBe: number | null = null, lunaRec: number | null = null, cum = 0;
  for (const l of s) {
    if (l.cash < min) { min = l.cash; lunaMin = l.t; }
    if (lunaBe === null && l.venit > 0) lunaBe = l.t;
    cum += l.profitNet; if (lunaRec === null && c.investitie > 0 && cum >= c.investitie) lunaRec = l.t;
  }
  const re = randamentEfectiv(m) * (c.factorR ?? 1);
  const contrib = profitAn / 12 + fixeTot;
  const prag = contrib > 0 ? fixeTot * re / contrib : null;
  const luniProiectie = s.map(l => ({ idx: l.t + 1, eticheta: LUNI_AGRO[l.luna], venit: l.venit + l.sprijin, marfa: l.inputuri, personal: l.personal, chirie: l.arenda, alte: l.alte, profitBrut: l.profitBrut, impozit: l.impozit, profitNet: l.profitNet }));
  return {
    venitLunar: venitAn / 12, venitBrut: venitAn / 12, consumLunar: inputAn / 12,
    profitOperational: profitAn / 12, profitNet: (profitAn - impAn) / 12, cheltuieliFixe: fixeTot,
    serieCash: s.map(l => ({ luna: l.t, cash: l.cash, preDeschidere: false })),
    cashMinim: min, lunaCashMinim: lunaMin, lunaBreakeven: lunaBe, lunaRecuperare: lunaRec,
    pragRupere: prag, clientiZiFinal: re, marjaSigurantaPct: prag != null && re > 0 ? (re - prag) / re * 100 : null,
    meniu: { pretMediu: m.pret, costMediu: re > 0 ? inputAn / (m.unitati * re) : 0, foodCostPct: venitAn > 0 ? inputAn / venitAn * 100 : 0 },
    marjaNetaPct: venitAn > 0 ? (profitAn - impAn) / venitAn * 100 : 0, investitieTotala: c.investitie, capitalBlocatStoc: 0, creditFurnizor: 0,
    sprijinLunar: sprijinAn / 12, chirieLunar: arendaAn / 12,
    anexa: [['Produs', 'Preț fără TVA (lei)', 'Randament pe an', 'Pierderi'], [`${tplDin(m).nume} (${tplDin(m).produs})`, m.pret.toLocaleString('ro-RO'), `${Math.round(re).toLocaleString('ro-RO')} ${tplDin(m).produs} pe ${UNITATE_NUME[tplDin(m).unitate].scurt}`, `${m.pierderi}%`], ...(m.procesat.activ ? [[tplDin(m).procesare.nume, m.procesat.pret.toLocaleString('ro-RO'), `${m.procesat.pct}% din recoltă`, '–']] : [])],
    luniProiectie, aniAgro: ani, anTipAgro: at, sprijinAnAgro: sprijinAn,
  };
}

// ------- investiție, echipă -------
export const GRUPURI_AGRO = [
  { id: 'plantatie', nume: 'Înființarea plantației', reperLei: null },
  { id: 'stupina', nume: 'Stupina', reperLei: null },
  { id: 'constructii', nume: 'Solarii, sere, magazii', reperLei: null },
  { id: 'irigatii', nume: 'Apă și irigații', reperLei: null },
  { id: 'utilaje', nume: 'Utilaje', reperLei: null },
  { id: 'echipamente', nume: 'Echipamente', reperLei: null },
  { id: 'procesare', nume: 'Procesare și ambalare', reperLei: null },
  { id: 'acte', nume: 'Acte și pornire', reperLei: null },
] as { id: string; nume: string; reperLei: [number, number] | null }[];

export function devizAgro(m: ModelAgro): LinieInvestitie[] {
  const t = tplDin(m);
  const u = UNITATE_NUME[t.unitate].scurt;
  const out: LinieInvestitie[] = [];
  for (const l of t.investitie) {
    if (l.cheie && !m.raspunsuri[l.cheie]) continue;
    const cant = l.fix ? 1 : m.unitati, pu = l.fix ?? l.peUnitate;
    if (cant > 0 && pu > 0) out.push({ id: 'g_' + l.id, grup: l.grup, nume: l.nume, cant, pu, unitate: l.fix ? 'buc' : (l.unitate ?? u), valoare: Math.round(cant * pu), origine: 'estimat', nota: l.nota } as LinieInvestitie);
  }
  if (m.procesat.activ) out.push({ id: 'g_procesare', grup: 'procesare', nume: `Echipamente pentru procesare: ${t.procesare.nume.toLowerCase()}`, cant: 1, pu: t.procesare.investitie, unitate: 'buc', valoare: t.procesare.investitie, origine: 'estimat', nota: 'Estimare; spațiul de procesare are nevoie de aviz sanitar-veterinar.' } as LinieInvestitie);
  // capitalul de lucru pentru primul ciclu: banii cheltuiți până la prima încasare sunt în cash-flow, nu aici
  out.push({ id: 'g_acte', grup: 'acte', nume: 'Înființare firmă / PFA, înregistrări (APIA, DSVSA după caz)', cant: 1, pu: 2000, unitate: 'buc', valoare: 2000, origine: 'estimat', nota: 'Estimare.' } as LinieInvestitie);
  return cuInv(out);
}

export function agroPersonal(m: ModelAgro): PostPersonal[] {
  const v = bazaAgro(m.varianta);
  // la o fermă mică lucrează proprietarul, fără salariu; profitul e și plata lui
  const mica = v === 'cereale' ? m.unitati < 100 : v === 'legume' ? m.unitati < 3000 : v === 'arbusti' ? m.unitati < 3 : v === 'apicultura' ? m.unitati < 150 : m.cultura === 'rasaduri' ? m.unitati < 500 : m.unitati < 2;
  const p: PostPersonal[] = [{ id: 'f_admin', nume: 'Administrator fermă (proprietarul)', nr: 1, brut: mica ? 0 : 5000, origine: 'estimat', zona: 'conducere', nota: mica ? 'La o fermă de mărimea asta lucrează de obicei proprietarul, fără salariu: profitul e și plata ta. Pune un salariu dacă vrei să-l vezi separat.' : 'Pune 0 dacă ești tu și nu-ți plătești salariu.' }];
  const n = v === 'cereale' ? (m.raspunsuri.utilaje ? Math.ceil(m.unitati / 150) : 0)
    : v === 'legume' ? Math.floor(m.unitati / 2000)
    : v === 'arbusti' ? Math.floor(m.unitati / 5)
    : v === 'apicultura' ? Math.floor(m.unitati / 150)
    : (m.cultura === 'rasaduri' ? Math.floor(m.unitati / 500) : Math.ceil(m.unitati / 3));
  if (n > 0) p.push({ id: 'f_muncitor', nume: v === 'cereale' ? 'Tractorist / mecanizator' : v === 'apicultura' ? 'Ajutor apicultor' : 'Muncitor permanent', nr: n, brut: 4500, origine: 'estimat', zona: 'altele', nota: 'Sezonierii sunt în calendarul lucrărilor (Venituri).' });
  return cuEchipa(p);
}
