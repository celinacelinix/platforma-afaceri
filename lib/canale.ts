// Canale de venit si sezonalitate (valori orientative, marcate "estimat" in interfata)

export type Canale = {
  sezon: number[];            // 12 coeficienti lunari (1 = luna medie)
  lunaStart: number;          // 0 = ianuarie ... 11 = decembrie (luna deschiderii)
  terasa: { locuri: number; rotatie: number; luni: number[] }; // luni: indexuri 0..11 in care terasa e deschisa
  delivery: { activ: boolean; comenzi: number; bon: number; comisionPct: number; ambalajePct: number; foodCostPct: number };
  terasaActiva?: boolean;
  weekend?: { activ: boolean; lucru: number; wk: number };
  misiuni?: Record<string, boolean>;
};

export const LUNI = ['Ian', 'Feb', 'Mar', 'Apr', 'Mai', 'Iun', 'Iul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const CANALE_IMPLICIT: Canale = {
  sezon: [0.85, 0.85, 0.95, 1.0, 1.05, 1.1, 1.1, 1.1, 1.0, 1.0, 0.95, 1.05],
  lunaStart: 0,
  terasa: { locuri: 0, rotatie: 1, luni: [4, 5, 6, 7, 8] },
  delivery: { activ: false, comenzi: 300, bon: 70, comisionPct: 28, ambalajePct: 4, foodCostPct: 30 },
};

export function normalizeazaCanale(c?: Partial<Canale> | null): Canale {
  const d = CANALE_IMPLICIT;
  return {
    sezon: Array.isArray(c?.sezon) && c!.sezon!.length === 12 ? c!.sezon! : d.sezon,
    lunaStart: typeof c?.lunaStart === 'number' ? c.lunaStart : d.lunaStart,
    terasa: { ...d.terasa, ...(c?.terasa ?? {}) },
    delivery: { ...d.delivery, ...(c?.delivery ?? {}) },
    terasaActiva: c?.terasaActiva ?? ((c?.terasa?.locuri ?? 0) > 0),
    weekend: { activ: false, lucru: 0, wk: 0, ...(c?.weekend ?? {}) },
    misiuni: c?.misiuni ?? {},
  };
}

// Coeficientul brut pe luna calendaristica: sezon x (1 + clienti terasa / clienti sala, in lunile cu terasa deschisa)
export function coeficientiBruti(c: Canale, clientiBaza: number): number[] {
  const locT = c.terasaActiva === false ? 0 : c.terasa.locuri;
  const extra = clientiBaza > 0 ? (Math.max(0, locT) * Math.max(0, c.terasa.rotatie)) / clientiBaza : 0;
  return c.sezon.map((s, i) => (Number(s) > 0 ? Number(s) : 1) * (1 + (c.terasa.luni.includes(i) ? extra : 0)));
}

// Media anuala a clientilor/zi (cu sezon si terasa) si coeficientii normalizati (media = 1)
export function aplicaCanale(c: Canale, clientiBaza: number) {
  const brut = coeficientiBruti(c, clientiBaza);
  const medie = brut.reduce((s, x) => s + x, 0) / 12 || 1;
  return { clientiZi: clientiBaza * medie, sezonalitate: brut.map(x => x / medie), lunaStart: c.lunaStart };
}

// Venitul si costul lunar al livrarilor (venit brut cu TVA; cost fara TVA daca esti platitor)
export function livrari(c: Canale, cotaTvaPct: number, platitorTva: boolean) {
  const d = c.delivery;
  if (!d.activ) return { venitBrut: 0, cost: 0 };
  const brut = Math.max(0, d.comenzi) * Math.max(0, d.bon);
  const net = platitorTva && cotaTvaPct > 0 ? brut / (1 + cotaTvaPct / 100) : brut;
  return { venitBrut: brut, cost: net * ((d.comisionPct + d.ambalajePct + d.foodCostPct) / 100) };
}
