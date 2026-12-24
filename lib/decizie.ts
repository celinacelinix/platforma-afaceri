// Decizia "merita sau nu", necesarul de finantare si proiectia pe 3 ani.
// Totul e calculat din rezultatele motorului (nu modifica motorul).
// Pragurile de decizie sunt reguli ale platformei, nu norme oficiale.

import { Canale, LUNI, aplicaCanale } from './canale';

export type Finantare = {
  credit: number;        // suma imprumutata (lei)
  dobanda: number;       // dobanda anuala %
  ani: number;           // durata creditului
  alteSurse: number;     // asociati, rude, granturi (lei)
  numeAlteSurse: string;
};

// Dobanda implicita e orientativa: utilizatorul pune oferta reala a bancii.
export const FINANTARE_IMPLICITA: Finantare = { credit: 0, dobanda: 9, ani: 5, alteSurse: 0, numeAlteSurse: 'Asociați / rude / granturi' };

export function normalizeazaFinantare(f?: Partial<Finantare> | null): Finantare {
  return { ...FINANTARE_IMPLICITA, ...(f ?? {}) };
}

// Rata lunara constanta (anuitate)
export function rataLunara(suma: number, dobandaAn: number, ani: number): number {
  const n = Math.max(1, Math.round(ani * 12));
  if (suma <= 0) return 0;
  const i = dobandaAn / 100 / 12;
  if (i <= 0) return suma / n;
  return (suma * i) / (1 - Math.pow(1 + i, -n));
}

type Serie = { luna: number; cash: number }[];

// Soldul de numerar cu finantarea adaugata: banii intra la inceput, ratele ies din luna 1.
export function serieCuFinantare<T extends { luna: number; cash: number }>(serie: T[], f: Finantare): T[] {
  const rata = rataLunara(f.credit, f.dobanda, f.ani);
  const n = Math.round(f.ani * 12);
  const plus = Math.max(0, f.credit) + Math.max(0, f.alteSurse);
  return serie.map(s => ({ ...s, cash: s.cash + plus - rata * Math.min(n, Math.max(0, s.luna)) }));
}

const rotunjeste = (x: number) => Math.ceil(x / 1000) * 1000;

export type Verdict = {
  nivel: 'verde' | 'galben' | 'rosu';
  titlu: string;
  scurt: string;
  motive: string[];
  conditii: string[];
  lipsaRealist: number;      // cat lipseste in estimarea de baza
  lipsaPrudent: number;      // cat lipseste daca merge prost
  cashMinimFin: number;      // cel mai mic sold cu finantarea pusa
  rata: number;
  profitDupaRata: number;
  recuperare: number | null; // luna (de la deschidere) in care profitul cumulat acopera investitia
};

type R = Record<string, unknown>;
const num = (v: unknown) => Number(v) || 0;

export function evalueaza(rez: R, rezPesimist: R, buget: number, f: Finantare, et: { prost: string; prag?: string | null; ani?: number } = { prost: 'cu 32% mai puțini clienți' }): Verdict {
  const profit = num(rez.profitNet);
  const profitP = num(rezPesimist.profitNet);
  const rec = rez.lunaRecuperare as number | null;
  // Finantarea acopera investitia si lunile de pornire, nu pierderi permanente.
  const lipsaRealist = profit > 0 ? rotunjeste(Math.max(0, -num(rez.cashMinim))) : 0;
  // Prudent: rezerva pentru un prim an slab (scenariul cu mai putini clienti, primele 12 luni)
  const serieP = ((rezPesimist.serieCash as Serie) || []).filter(s => s.luna <= 12);
  const minP = serieP.length ? Math.min(...serieP.map(s => s.cash)) : num(rezPesimist.cashMinim);
  const lipsaPrudent = profit > 0 ? Math.max(lipsaRealist, rotunjeste(Math.max(0, -minP))) : 0;
  const rata = rataLunara(f.credit, f.dobanda, f.ani);
  const serie = serieCuFinantare((rez.serieCash as Serie) || [], f);
  const cashMinimFin = serie.length ? Math.min(...serie.map(s => s.cash)) : num(rez.cashMinim) + f.credit + f.alteSurse;
  const profitDupaRata = profit - rata;

  const motive: string[] = [];
  const conditii: string[] = [];
  const prag = rez.pragRupere as number | null;
  const czf = num(rez.clientiZiFinal);

  if (profit > 0) motive.push(`În estimarea de bază îți rămân ${lei(profit)} pe lună după toate cheltuielile și impozit.`);
  else motive.push(`În estimarea de bază pierzi ${lei(-profit)} pe lună: cheltuielile sunt mai mari decât încasările.`);
  if (profitP >= 0) motive.push(`Chiar dacă merge prost (${et.prost}), nu intri pe pierdere (${lei(profitP)} pe lună).`);
  else motive.push(`Dacă merge prost (${et.prost}), pierzi ${lei(-profitP)} pe lună.`);
  if (rec != null) motive.push(`Investiția se recuperează din profit în circa ${rec} luni de la deschidere.`);
  else if (profit > 0) motive.push(`Investiția nu se recuperează în primii ${et.ani ?? 3} ani.`);
  if (et.prag !== undefined) { if (et.prag) motive.push(et.prag); }
  else if (prag != null && czf > 0) motive.push(`Ca să nu pierzi bani îți trebuie cam ${Math.round(prag)} clienți pe zi; tu ai estimat ${Math.round(czf)}.`);

  if (lipsaRealist > 0) conditii.push(`Îți mai trebuie cel puțin ${lei(lipsaRealist)} peste bugetul de ${lei(buget)}, ca să nu rămâi fără bani în primele luni.`);
  if (lipsaPrudent > lipsaRealist) conditii.push(`Ca să fii acoperit și dacă primul an merge prost, ar fi bine să ai ${lei(lipsaPrudent)} în plus.`);
  if (profit <= 0) conditii.push('Un credit nu rezolvă problema: ar acoperi doar pierderi lunare. Întâi trebuie ca afacerea să iasă pe plus.');
  if (f.credit > 0 && profitDupaRata < 0) conditii.push(`Rata creditului (${lei(rata)} pe lună) e mai mare decât profitul: ar trebui plătită din alte surse.`);
  if (rec != null && rec > 36) conditii.push('Recuperarea durează peste 3 ani, mai mult decât acceptă de obicei un investitor sau o bancă.');

  let nivel: Verdict['nivel'];
  let titlu: string;
  let scurt: string;
  if (profit <= 0) {
    nivel = 'rosu';
    titlu = 'În forma de acum, nu merită';
    scurt = 'Cu cifrele actuale afacerea pierde bani lunar. Schimbă ceva important (preț, clienți, chirie, echipă) înainte să investești.';
  } else if (profitP >= 0 && rec != null && rec <= 24 && lipsaRealist === 0) {
    nivel = 'verde';
    titlu = 'Pare să merite';
    scurt = 'Planul aduce profit, rezistă și dacă vin mai puțini clienți și își recuperează investiția în cel mult 2 ani.';
  } else {
    nivel = 'galben';
    titlu = 'Poate merita, cu condiții';
    scurt = 'Planul aduce profit în estimarea de bază, dar are puncte slabe pe care trebuie să le rezolvi înainte.';
    if (profitP < 0) conditii.push('Ai nevoie de o rezervă de bani pentru lunile slabe sau de costuri mai mici, pentru cazul în care merge mai prost decât ai estimat.');
  }
  if (f.credit + f.alteSurse > 0 && cashMinimFin < 0) conditii.push(`Chiar și cu finanțarea pusă, soldul coboară la ${lei(cashMinimFin)}. Mărește finanțarea sau redu investiția.`);
  return { nivel, titlu, scurt, motive, conditii, lipsaRealist, lipsaPrudent, cashMinimFin, rata, profitDupaRata, recuperare: rec };
}

function lei(n: number) { return `${Math.round(n).toLocaleString('ro-RO')} lei`; }

// Proiectie lunara (36 luni), aceleasi formule ca graficul din Rezultate.
export type LunaProiectie = { idx: number; eticheta: string; venit: number; marfa: number; personal: number; chirie: number; alte: number; profitBrut: number; impozit: number; profitNet: number };

export function proiectie36(opt: {
  rez: R; personalCost: number; chirie: number; rampaLuni: number; clientiZi: number; canale?: Canale;
  regim: 'micro' | 'profit'; cotaImpozit: number;
}): LunaProiectie[] {
  const { rez } = opt;
  const venit = num(rez.venitLunar);
  const fixe = num(rez.cheltuieliFixe);
  const contrib = num(rez.profitOperational) + fixe;
  const marfaLuna = num(rez.consumLunar);
  const ce = opt.canale ? aplicaCanale(opt.canale, opt.clientiZi) : null;
  return Array.from({ length: 36 }, (_, m) => {
    const r = opt.rampaLuni > 0 ? Math.min(1, (m + 1) / opt.rampaLuni) : 1;
    const idx = ((ce ? ce.lunaStart : 0) + m) % 12;
    const f = r * (ce ? ce.sezonalitate[idx] : 1);
    const v = venit * f;
    const pb = contrib * f - fixe;
    const mf = marfaLuna * f;
    const imp = opt.regim === 'micro' ? v * (opt.cotaImpozit / 100) : Math.max(0, pb) * (opt.cotaImpozit / 100);
    return {
      idx: m + 1, eticheta: LUNI[idx], venit: v, marfa: mf, personal: opt.personalCost, chirie: opt.chirie,
      alte: v - pb - mf - opt.personalCost - opt.chirie, profitBrut: pb, impozit: imp, profitNet: pb - imp,
    };
  });
}

export function peAni(l: LunaProiectie[]) {
  return [0, 1, 2].map(a => {
    const s = l.slice(a * 12, a * 12 + 12);
    const t = (k: keyof LunaProiectie) => s.reduce((x, y) => x + (y[k] as number), 0);
    return { an: a + 1, venit: t('venit'), marfa: t('marfa'), personal: t('personal'), chirie: t('chirie'), alte: t('alte'), profitBrut: t('profitBrut'), impozit: t('impozit'), profitNet: t('profitNet') };
  });
}
