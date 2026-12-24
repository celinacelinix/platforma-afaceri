// Rezumat executiv: compus din textele deja confirmate ale celorlalte capitole + cifrele din motor.
// Nu apeleaza AI. Aceleasi alegeri -> acelasi text.

export type ParagrafRez = { titlu: string; text: string };
type ChData = { assembledData?: ParagrafRez[] | null; isSaved?: boolean };
export type CfgRezumat = { titlu: string; din: { cap: number; paragrafe: string[] }[] }[];

export type CtxRezumat = {
  rez: Record<string, unknown>;
  concept: string; localitate: string; suprafata: number; locuri: number; capital: number;
  alerte: { nivel: string; mesaj: string }[];
  altDomeniu?: { nume: string; prag: string | null; ani: number; atentie: string[] }; // pentru orice în afară de restaurant
};

const lei = (n: unknown) => Math.round(Number(n) || 0).toLocaleString('ro-RO');

export function construiesteRezumat(cfg: CfgRezumat, chapters: Record<number, ChData | undefined>, c: CtxRezumat): ParagrafRez[] {
  const r = c.rez as Record<string, number | null | undefined>;
  const out: ParagrafRez[] = [];

  // 1. Pe scurt
  const profit = Number(r.profitNet) || 0;
  const marja = Number(r.marjaNetaPct) || 0;
  const fraze: string[] = [];
  const alt = c.altDomeniu;
  if (alt) {
    fraze.push(`Prezentul plan descrie pornirea unei afaceri din domeniul „${alt.nume}”${c.concept && c.concept !== alt.nume ? ` (${c.concept.toLowerCase()})` : ''}${c.localitate ? `, în ${c.localitate}` : ''}.`);
    fraze.push(`Investiția totală necesară este de ${lei(r.investitieTotala)} lei. După pornire se estimează un venit lunar mediu de ${lei(r.venitLunar)} lei și un rezultat net de ${lei(profit)} lei pe lună.`);
  } else {
  fraze.push(`Prezentul plan descrie deschiderea unui local${c.concept ? ` de tip ${c.concept}` : ''}${c.localitate ? ` în ${c.localitate}` : ''}${c.suprafata ? `, pe o suprafață de ${Math.round(c.suprafata)} mp` : ''}.`);
  fraze.push(`Investiția totală necesară este de ${lei(r.investitieTotala)} lei. La capacitate, localul estimează un venit lunar de ${lei(r.venitLunar)} lei și un profit net de ${lei(profit)} lei (marjă netă ${marja.toLocaleString("ro-RO", { maximumFractionDigits: 1 })}%).`);
  }
  out.push({ titlu: 'Pe scurt', text: fraze.join(' ') });

  // 2. Sectiuni din textele celorlalte capitole (cele confirmate)
  for (const sectiune of cfg) {
    const bucati: string[] = [];
    for (const sursa of sectiune.din) {
      const par = chapters[sursa.cap]?.assembledData || [];
      for (const titlu of sursa.paragrafe) {
        const p = par.find(x => x.titlu === titlu);
        if (p && p.text.trim()) bucati.push(p.text.trim());
      }
    }
    if (bucati.length) out.push({ titlu: sectiune.titlu, text: bucati.join(' ') });
  }

  // 3. Situatia financiara, din cifre
  const f: string[] = [];
  f.push(`Investiția inițială totală este de ${lei(r.investitieTotala)} lei${c.capital > 0 ? `, față de un buget disponibil de ${lei(c.capital)} lei` : ''}.`);
  f.push(`La capacitate, venitul lunar net este de ${lei(r.venitLunar)} lei, iar profitul net lunar de ${lei(profit)} lei.`);
  if (alt) { if (alt.prag) f.push(alt.prag); }
  else if (r.pragRupere != null && Number(r.clientiZiFinal) > 0)
    f.push(`Pragul de rentabilitate este atins la aproximativ ${Math.round(Number(r.pragRupere))} clienți pe zi, față de ${Math.round(Number(r.clientiZiFinal))} clienți pe zi planificați.`);
  if (r.lunaRecuperare != null) f.push(`Recuperarea investiției este estimată în luna ${r.lunaRecuperare} de la deschidere.`);
  else f.push(`În orizontul de ${alt ? alt.ani * 12 : 36} de luni al proiecției, investiția nu se recuperează integral.`);
  const cm = Number(r.cashMinim) || 0;
  if (cm < 0) f.push(`Proiecția arată un deficit de lichiditate de ${lei(-cm)} lei, în luna ${r.lunaCashMinim}. Este nevoie de un capital de lucru suplimentar sau de ajustarea planului.`);
  else f.push(`Soldul de numerar minim din proiecție este de ${lei(cm)} lei, în luna ${r.lunaCashMinim}, deci proiecția nu intră pe minus.`);
  out.push({ titlu: 'Situația financiară', text: f.join(' ') });

  // 4. Concluzie si puncte de atentie (din verdict)
  const pct = alt ? alt.atentie.slice(0, 4).map(mesaj => ({ mesaj })) : c.alerte.filter(a => a.nivel === 'danger' || a.nivel === 'warning' || a.nivel === 'warn').slice(0, 4);
  const concl = pct.length
    ? `Verificările automate semnalează următoarele puncte de atenție: ${pct.map(a => a.mesaj.replace(/\.$/, '')).join('; ')}.`
    : 'Verificările automate nu au semnalat probleme majore la cifrele introduse. Cifrele rămân estimări și trebuie confirmate cu oferte reale de la furnizori și cu date din teren.';
  out.push({ titlu: 'Concluzie și puncte de atenție', text: concl });
  return out;
}
