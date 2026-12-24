// Conținutul editabil din panoul de administrare. Fișierul configs/continut.json păstrează doar ce diferă de varianta din cod.
// Aici nu sunt formule: doar nume, texte, întrebări, variante, cifre de pornire și liste.
import brut from '@/configs/continut.json';
import generic from '@/configs/capitole.generic.json';
import restaurant from '@/configs/restaurant.json';

export type OptiuneCap = { id: string; eticheta: string; text?: string; [k: string]: unknown };
export type IntrebareCap = {
  id: string; tip: 'alege_una' | 'alege_multi' | 'misiune' | 'tabel' | 'canale' | 'autorizatii' | 'comision';
  label?: string; ajutor?: string; obligatoriu?: boolean; ascuns?: boolean; optiuni?: OptiuneCap[];
  titlu?: string; instructiune?: string; input?: 'bifa' | 'numar'; eticheta?: string;
  paragraf?: string; fraza?: string; // propoziția din plan; {raspuns} = ce alege utilizatorul; o propoziție pe rând
  [k: string]: unknown;
};
export type PasAct = { id: string; titlu: string; zile_inainte: number; grup: string; ajutor?: string; ascuns?: boolean };
export type VariantaCont = { nume?: string; d?: string; ascuns?: boolean; baza?: string; model?: unknown };
type Mod = { nume?: string; nota?: string; valoare?: number; pu?: number; cant?: number; brut?: number; nr?: number; ascuns?: boolean };
export type ContinutDom = {
  id: string; nou?: boolean; core?: string; stare?: 'activ' | 'proba' | 'ascuns';
  nume?: string; grup?: string; descriere?: string; hint?: string; titlu?: string; pas0?: string;
  texte?: Record<string, string>;
  misiuni?: { id: string; t: string; d: string }[];
  variante?: Record<string, VariantaCont>;
  capitole?: Record<string, IntrebareCap[]>; pasi?: PasAct[];
  cheltuieli?: { mod?: Record<string, Mod>; noi?: { id: string; nume: string; valoare: number; tip?: 'fix' | 'pct_venit'; nota?: string }[] };
  investitie?: { mod?: Record<string, Mod>; noi?: { id: string; nume: string; grup: string; cant: number; pu: number; nota?: string }[] };
  echipa?: { mod?: Record<string, Mod>; noi?: { id: string; nume: string; nr: number; brut: number; nota?: string }[] };
  formular?: Record<string, { label?: string; placeholder?: string; ascuns?: boolean }>;
};

export const CONTINUT = (brut as unknown as { domenii: Record<string, ContinutDom> }).domenii;
const GOL: ContinutDom = { id: '' };
let activ: ContinutDom = GOL;
export const setDomeniuActiv = (tip: string | null | undefined) => { activ = CONTINUT[String(tip || '').toLowerCase()] ?? GOL; };
export const continutActiv = () => activ;

// Text cu înlocuire: cheia e textul din cod. '' = ascuns. Numerele calculate sunt în cheie ca {1}, {2}.
const NR = /\d+(?:[.,]\d+)*/g;
export const cheieText = (s: string): string => { let i = 0; return s.replace(NR, () => `{${++i}}`); };
export const miez = (s: string) => s.trim().replace(/\s*[▼▲▾▸✓]+$/u, '');
export function traduce(s: string): string {
  const t = activ.texte; if (!t) return s;
  const pune = (v: string) => { const n = s.match(NR) ?? []; return v.replace(/\{(\d+)\}/g, (x, i) => n[Number(i) - 1] ?? ''); };
  const cauta = (x: string) => { const e = t[x]; if (e !== undefined) return e; if (!/\d/.test(x)) return undefined; const v = t[cheieText(x)]; return v === undefined ? undefined : pune(v); };
  const r = cauta(s); if (r !== undefined) return r;
  const c = miez(s); if (c === s || !c) return s; // spațiile și semnele de la capete (▼, ✓) nu contează
  const r2 = cauta(c); return r2 === undefined ? s : r2 === '' ? '' : s.replace(c, () => r2);
}
export const tx = traduce;
const noteaza = (fel: 'inv' | 'ech' | 'ch', l: { id: string | number }[]) => { // doar pentru scripts/admin/aduna-texte.js
  const w = (globalThis as { __TXREC?: Record<string, Record<string, unknown>> }).__TXREC;
  if (w) for (const x of l) w[fel][x.id] ??= x;
};

// ---- variante ----
export const cheieVar = (d: ContinutDom, k: string) => d.nou ? `${d.id}__${k}` : k;
export function varianteDin(core: string): { cheie: string; baza: string; v: VariantaCont; nou: boolean }[] {
  return Object.values(CONTINUT).filter(d => d.core === core).flatMap(d =>
    Object.entries(d.variante ?? {}).map(([k, v]) => ({ cheie: cheieVar(d, k), baza: v.baza || k, v, nou: !!d.nou })));
}
// cheile vizibile pentru un domeniu, din tabelul mare de variante al core-ului
export function cheiVizibile<T extends string>(toate: T[], d: ContinutDom = activ): T[] {
  const v = d.variante ?? {};
  if (d.nou) return Object.keys(v).filter(k => !v[k].ascuns).map(k => cheieVar(d, k) as T).filter(k => toate.includes(k));
  return toate.filter(k => !k.includes('__') && !v[k]?.ascuns);
}
export const modelStd = <T extends object>(baza: T): T => {
  const m = activ.variante?.std?.model as Partial<T> | undefined;
  return m ? { ...baza, ...m } : baza;
};

// ---- liste ----
const curat = (m: Mod) => Object.fromEntries(Object.entries(m).filter(([k, v]) => k !== 'ascuns' && v !== undefined && v !== null && v !== ''));
export function cuInv<T extends { id: string; nume: string; cant?: number; pu?: number; valoare: number }>(l: T[]): T[] {
  noteaza('inv', l);
  const c = activ.investitie; if (!c) return l;
  const r = l.filter(x => !c.mod?.[x.id]?.ascuns).map(x => { const m = c.mod?.[x.id]; if (!m) return x; const y = { ...x, ...curat(m) } as T; return { ...y, valoare: Math.round((y.cant ?? 1) * (y.pu ?? y.valoare)) }; });
  return [...r, ...(c.noi ?? []).map(n => ({ id: 'g_' + n.id, grup: n.grup, nume: n.nume, cant: n.cant, pu: n.pu, unitate: 'buc', valoare: Math.round(n.cant * n.pu), origine: 'estimat', nota: n.nota ?? 'Estimare.' }) as unknown as T)];
}
export function cuEchipa<T extends { id: string; nume: string; nr: number; brut: number }>(l: T[]): T[] {
  noteaza('ech', l);
  const c = activ.echipa; if (!c) return l;
  return [...l.filter(x => !c.mod?.[x.id]?.ascuns).map(x => c.mod?.[x.id] ? { ...x, ...curat(c.mod[x.id]) } as T : x),
    ...(c.noi ?? []).map(n => ({ id: n.id, nume: n.nume, nr: n.nr, brut: n.brut, origine: 'estimat', zona: 'altele', nota: n.nota }) as unknown as T)];
}
export function cuChelt<T extends { id: number; nume: string; valoare: number }>(l: T[]): T[] {
  noteaza('ch', l);
  const c = activ.cheltuieli; if (!c) return l;
  return [...l.filter(x => !c.mod?.[x.id]?.ascuns).map(x => c.mod?.[x.id] ? { ...x, ...curat(c.mod[x.id]) } as T : x),
    ...(c.noi ?? []).map((n, i) => ({ id: 97000 + i, nume: n.nume, categorie: 'operational', valoare: n.valoare, tip: n.tip ?? 'fix', origine: 'estimat', nota: n.nota ?? 'Estimare.' }) as unknown as T)];
}

// ---- capitolele de text ----
type Propozitie = { necesita: string[]; text: string };
type Sablon = { titlu: string; propozitii: Propozitie[] };
type CapCfg = { blocuri: IntrebareCap[]; sabloane: Sablon[]; checkuri_v2?: unknown[] };
export type CapitoleCfg = Record<string, CapCfg> & { capitol10: { nota?: string; pasi_fixe: PasAct[] } };

function propozitii(q: IntrebareCap): Propozitie[] {
  return String(q.fraza ?? '').split('\n').map(x => x.trim()).filter(Boolean).map(f => {
    const text = f.replace(/\{raspuns\}/g, `{${q.id}}`).replace(/\{(masuri|sfaturi|nume|total)\}/g, (_, k) => `{${q.id}_${k}}`);
    const nec = [...text.matchAll(/\{(\w+)\}/g)].map(m => m[1]);
    return { text, necesita: nec.length ? nec : [q.tip === 'misiune' && q.input === 'bifa' ? `${q.id}_bifat` : q.id] };
  });
}
export function capitoleDomeniu(core: string): CapitoleCfg {
  const R = restaurant as unknown as CapitoleCfg, G = generic as unknown as { capitole: Record<string, IntrebareCap[]>; pasi: PasAct[]; nota: string };
  const rest = core === 'restaurant';
  const out = {} as CapitoleCfg;
  for (const nr of ['2', '3', '4', '5', '6', '8']) {
    const orig = rest ? R['capitol' + nr] : null;
    const baza: IntrebareCap[] = orig ? orig.blocuri : G.capitole[nr] ?? [];
    const lista = activ.capitole?.[nr] ?? baza;
    const bl: IntrebareCap[] = []; const sab: Sablon[] = orig ? orig.sabloane.map(s => ({ ...s, propozitii: [...s.propozitii] })) : [];
    for (const q of lista) {
      if (q.ascuns) continue;
      const b = baza.find(x => x.id === q.id);
      const x: IntrebareCap = b ? { ...b, ...q } : { nu_stiu: q.tip === 'alege_una', ...q };
      if (x.optiuni) x.optiuni = x.optiuni.map(o => { const bo = b?.optiuni?.find(y => y.id === o.id); const z = { ...bo, ...o }; return { ...z, text: String(z.text || '').trim() || z.eticheta.toLowerCase() }; });
      bl.push(x);
      const pr = propozitii(x);
      if (pr.length) { const t = x.paragraf || 'Alte informații'; const s = sab.find(y => y.titlu === t); if (s) s.propozitii.push(...pr); else sab.push({ titlu: t, propozitii: pr }); }
    }
    out['capitol' + nr] = { ...(orig ?? {}), blocuri: bl, sabloane: sab } as CapCfg;
  }
  const pasi = activ.pasi ?? (rest ? R.capitol10.pasi_fixe : G.pasi);
  (out as { capitol10: unknown }).capitol10 = { ...(rest ? R.capitol10 : { nota: G.nota }), pasi_fixe: pasi.filter(p => !p.ascuns) };
  return out;
}
