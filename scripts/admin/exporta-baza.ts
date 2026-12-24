// Scoate din cod conținutul de pornire pentru panoul de administrare. Rulează: npx tsx scripts/admin/exporta-baza.ts > baza-cod.json
import { DOMENII, domeniuDin, ETICHETE } from '../../lib/domenii';
import { CONTINUT, capitoleDomeniu, setDomeniuActiv, type IntrebareCap } from '../../lib/continut';
import { campuriPentru, hintDomeniu } from '../../lib/formular';
import { CONCEPTE, NUME_CONCEPT } from '../../lib/financiar';
import { variantaRetail, NUME_TIP, type TipRetail } from '../../lib/retail';
import { CULTURI, NUME_VARIANTA, grupuriAgro } from '../../lib/agro';
import { VAR_DIGITAL, VAR_B2B, VAR_ATELIER } from '../../lib/lunar';
import { GRUPURI_GHID } from '../../lib/ghidLocal';
import { GRUPURI_RETAIL } from '../../lib/retail';
import { GRUPURI_AGRO } from '../../lib/agro';
import { GRUPURI_LUNAR } from '../../lib/lunar';
import { GRUPURI_PENSIUNE, GRUPURI_SALON, PENSIUNE_IMPLICIT, SALON_IMPLICIT } from '../../lib/modeleDomenii';
import { GRUPURI_SPALATORIE, GRUPURI_CONSTRUCTII, SPALATORIE_IMPLICIT, CONSTRUCTII_IMPLICIT } from '../../lib/modeleDomenii2';
import { GRUPURI_MAGAZIN, GRUPURI_AGENTIE, MAGAZIN_IMPLICIT, AGENTIE_IMPLICIT } from '../../lib/modeleDomenii3';
import restaurant from '../../configs/restaurant.json';
import generic from '../../configs/capitole.generic.json';

type V = { nume: string; d?: string; grup?: string; model: unknown };
const fara = (m: object) => { const { misiuni, ...r } = m as { misiuni?: unknown }; void misiuni; return r; };
const std = (m: object): Record<string, V> => ({ std: { nume: 'Cifrele de pornire', model: fara(m) } });
const lunar = (t: Record<string, { nume: string; d: string; model: object }>): Record<string, V> => Object.fromEntries(Object.entries(t).filter(([k]) => !k.includes('__')).map(([k, x]) => { const { nume, d, ...r } = x; const { misiuni, varianta, ...mo } = r.model as { misiuni?: unknown; varianta?: string }; void misiuni; void varianta; return [k, { nume, d, model: { ...r, model: mo } }]; }));
const VARIANTE: Record<string, () => Record<string, V>> = {
  restaurant: () => Object.fromEntries(Object.keys(CONCEPTE).filter(k => !k.includes('__')).map(k => [k, { nume: NUME_CONCEPT[k], model: CONCEPTE[k] }])),
  pensiune: () => std(PENSIUNE_IMPLICIT), salon: () => std(SALON_IMPLICIT), spalatorie: () => std(SPALATORIE_IMPLICIT), constructii: () => std(CONSTRUCTII_IMPLICIT), magazin: () => std(MAGAZIN_IMPLICIT), agentie: () => std(AGENTIE_IMPLICIT),
  retail: () => Object.fromEntries((Object.keys(NUME_TIP) as TipRetail[]).filter(k => !k.includes('__')).map(k => [k, { nume: NUME_TIP[k], model: variantaRetail(k) }])),
  agro: () => Object.fromEntries(grupuriAgro({ id: '' }).flatMap(g => CULTURI[g].map(c => { const { id, nume, ...r } = c; return [`${g}/${id}`, { nume, grup: NUME_VARIANTA[g], model: r }]; }))),
  digital: () => lunar(VAR_DIGITAL), b2b: () => lunar(VAR_B2B), atelier: () => lunar(VAR_ATELIER),
};
const GRUPURI: Record<string, { id: string; nume: string }[]> = { restaurant: GRUPURI_GHID, retail: GRUPURI_RETAIL, agro: GRUPURI_AGRO, digital: GRUPURI_LUNAR, b2b: GRUPURI_LUNAR, atelier: GRUPURI_LUNAR, pensiune: GRUPURI_PENSIUNE, salon: GRUPURI_SALON, spalatorie: GRUPURI_SPALATORIE, constructii: GRUPURI_CONSTRUCTII, magazin: GRUPURI_MAGAZIN, agentie: GRUPURI_AGENTIE };
const G = generic as unknown as { capitole: Record<string, IntrebareCap[]>; pasi: unknown[] };
const out = {
  capitoleGeneric: G.capitole, pasiGeneric: G.pasi,
  domenii: DOMENII.filter(d => d.stare === 'activ' || CONTINUT[d.id]?.nou).filter(d => !CONTINUT[d.id]?.nou).map(d => {
    setDomeniuActiv(''); const core = domeniuDin(d.id); const cap = capitoleDomeniu(core);
    return {
      id: d.id, core, nume: d.nume, grup: d.grup, descriere: d.descriere, hint: hintDomeniu(d.id), titlu: ETICHETE[core].titlu, pas0: ETICHETE[core].pas0,
      grupuri: GRUPURI[core].map(g => ({ id: g.id, nume: g.nume })),
      variante: VARIANTE[core](),
      capitole: core === 'restaurant' ? Object.fromEntries(['2', '3', '4', '5', '6', '8'].map(n => [n, cap['capitol' + n].blocuri])) : null,
      pasi: core === 'restaurant' ? (restaurant as unknown as { capitol10: { pasi_fixe: unknown[] } }).capitol10.pasi_fixe : null,
      formular: campuriPentru(d.id, {}).map(c => ({ name: c.name, label: c.label, placeholder: c.placeholder ?? '', tip: c.tip, optional: !!c.optional })),
    };
  }),
};
process.stdout.write(JSON.stringify(out));
