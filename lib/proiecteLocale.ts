// Proiecte păstrate în acest browser, pentru cine lucrează fără cont.
// Fiecare proiect din formular primește un id; „proiect_curent” rămâne copia celui deschis (compatibilitate).
export type ProiectLocal = { id: string; actualizat: string; state: Record<string, unknown> };

const CHEIE = 'proiecte_locale';
const CURENT = 'proiect_local_id';

export function listaLocale(): ProiectLocal[] {
  try {
    const m = JSON.parse(localStorage.getItem(CHEIE) || '{}') as Record<string, ProiectLocal>;
    const lista = Object.values(m);
    // proiect vechi, salvat înainte de lista locală
    if (lista.length === 0) {
      const vechi = JSON.parse(localStorage.getItem('proiect_curent') || 'null');
      if (vechi) { const p = { id: 'local', actualizat: new Date().toISOString(), state: vechi }; salveazaLocal(p.id, vechi); return [p]; }
    }
    return lista.sort((a, b) => b.actualizat.localeCompare(a.actualizat));
  } catch { return []; }
}

export function citesteLocal(id: string): ProiectLocal | null {
  return listaLocale().find(p => p.id === id) ?? null;
}

export function salveazaLocal(id: string, state: Record<string, unknown>) {
  try {
    const m = JSON.parse(localStorage.getItem(CHEIE) || '{}') as Record<string, ProiectLocal>;
    m[id] = { id, actualizat: new Date().toISOString(), state };
    localStorage.setItem(CHEIE, JSON.stringify(m));
    localStorage.setItem(CURENT, id);
    localStorage.setItem('proiect_curent', JSON.stringify(state));
  } catch { /* spațiu plin sau stocare blocată */ }
}

export const idCurent = () => { try { return localStorage.getItem(CURENT); } catch { return null; } };
export const idNou = () => 'loc_' + Date.now().toString(36);

// Aceleași date de bază? (domeniu, localitate, suprafață, concept)
export function aceeasiBaza(s: Record<string, unknown> | null | undefined, p: { tip: string; localitate: string; suprafata: number; concept: string; cultura?: string | null; nume?: string | null }) {
  if (!s) return false;
  // altă cultură sau alt nume de afacere = alt proiect
  const cult = (s.modelAgro as { cultura?: string } | undefined)?.cultura;
  if (p.tip === 'agro' && p.cultura && cult && cult !== p.cultura) return false;
  if (p.nume && s.numeLocal && String(s.numeLocal) !== p.nume) return false;
  return String(s.tipAfacere ?? 'restaurant') === p.tip && String(s.localitate ?? '') === p.localitate
    && Number(s.suprafata ?? 0) === Number(p.suprafata) && String(s.concept ?? '') === p.concept;
}
