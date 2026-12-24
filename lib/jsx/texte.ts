// Textele afișate trec pe aici: dacă în panou există alt text pentru ele, îl punem pe acela. Fără modificări în panou nu se schimbă nimic.
// Cheia e textul din cod. Numerele calculate apar ca {1}, {2}, iar cuvintele îngroșate între ** **.
import { Fragment } from 'react';
import { continutActiv, traduce } from '@/lib/continut';

type El = { type: unknown; props: { children?: unknown }; key: string | null };
type Rec = { on: boolean };
const rec = () => (globalThis as { __TXREC?: Rec }).__TXREC;
const ORIG = new WeakMap<object, string>(); // textul din cod al unui cuvânt îngroșat deja înlocuit
const GROS = new Set(['strong', 'b', 'em']);
const prim = (x: unknown): x is string | number => typeof x === 'string' || typeof x === 'number';
const gol = (x: unknown) => x === null || x === undefined || typeof x === 'boolean';
const textDin = (c: unknown): string | null => prim(c) ? String(c) : Array.isArray(c) && c.length && c.every(x => prim(x) || gol(x)) ? c.filter(prim).join('') : null;
const gros = (x: unknown): string | null => {
  const e = x as El | null;
  if (!e || typeof e !== 'object' || !GROS.has(e.type as string)) return null;
  return ORIG.get(e) ?? textDin(e.props?.children);
};
const ATR = ['placeholder', 'title', 'aria-label', 'alt'];
const FARA = new Set(['style', 'script', 'textarea', 'title']);
const CELULA = new Set(['td', 'th', 'tr', 'option', 'text', 'tspan']);

type Fabrica = (type: unknown, props: Record<string, unknown>, ...r: unknown[]) => unknown;

export function cuTexte(f: Fabrica, type: unknown, props: Record<string, unknown>, rest: unknown[]): unknown {
  const r = rec(), are = continutActiv().texte;
  if ((!r && !are) || !props || (typeof type !== 'string' && type !== Fragment) || FARA.has(type as string)) return f(type, props, ...rest);
  let p = props; const chei: string[] = [], cheiAtr: string[] = [];
  const scrie = (k: string, v: unknown) => { if (p === props) p = { ...props }; p[k] = v; };
  for (const a of ATR) if (typeof props[a] === 'string' && props[a]) { cheiAtr.push(props[a] as string); const t = are && traduce(props[a] as string); if (typeof t === 'string' && t !== props[a]) scrie(a, t); }
  const c = props.children; let origGros: string | null = null;
  if (prim(c)) {
    const s = String(c); chei.push(s); const t = are ? traduce(s) : s;
    if (t !== s) {
      origGros = s; scrie('children', simplu(t));
      if (type === 'option' && props.value === undefined) scrie('value', s);
      if (t === '' && typeof type === 'string' && !CELULA.has(type)) scrie('style', { ...(props.style as object), display: 'none' });
    }
  } else if (Array.isArray(c)) {
    const l = c as unknown[]; let nou: unknown[] | null = null;
    for (let i = 0; i < l.length;) {
      // o bucată de propoziție: texte și cuvinte îngroșate unul după altul
      if (!prim(l[i]) && gros(l[i]) === null) { i++; continue; }
      let j = i, s = '', nText = 0; const el: unknown[] = [];
      while (j < l.length && (prim(l[j]) || gol(l[j]) || gros(l[j]) !== null)) {
        if (prim(l[j])) { s += l[j]; if (/\p{L}/u.test(String(l[j]))) nText++; } else if (!gol(l[j])) { s += `**${gros(l[j])}**`; el.push(l[j]); }
        j++;
      }
      if (nText > 0) {
        chei.push(s); const t = are ? traduce(s) : s;
        if (t !== s) {
          nou ??= [...l]; for (let k = i; k < j; k++) nou[k] = null;
          nou[i] = f(Fragment, { children: t.split('**').map((b, k) => k % 2 === 0 ? b : cuGros(f, el[(k - 1) / 2] ?? el[0], b, k)) }, 'tx' + i);
          if (el.length === 0) { nou[i] = t; origGros = textDin(l); }
          if (t === '' && l.every((x, k) => (k >= i && k < j) || gol(x)) && typeof type === 'string' && !CELULA.has(type)) scrie('style', { ...(props.style as object), display: 'none' });
        }
      }
      i = j;
    }
    if (nou) scrie('children', nou);
  }
  if (r && typeof type === 'string') { if (chei.length) scrie('data-tx', JSON.stringify(chei)); if (cheiAtr.length) scrie('data-txa', JSON.stringify(cheiAtr)); }
  const e = f(type, p, ...rest);
  if (origGros !== null && GROS.has(type as string)) ORIG.set(e as object, origGros);
  return e;
}
const simplu = (t: string) => t.replace(/\*\*/g, '');
const cuGros = (f: Fabrica, e: unknown, t: string, k: number) => e ? f((e as El).type, { ...(e as El).props, children: t }, 'b' + k) : t;
