// Variante salvate (simulări blocate) ale unui proiect.
// Pe server: tabela `variante` din Supabase (limita de 5 e impusă de un trigger, vezi supabase/variante.sql).
// Fără cont / fără Supabase: se păstrează în acest browser (localStorage).
import { createClient } from './supabase';

export const LOCURI_INCLUSE = 5;
export const PRET_LOC_EXTRA = 14.99;

export type RezumatVarianta = { venit: number; profit: number; investitie: number; angajati: number; clientiZi: number };
export type Varianta = { id: string; titlu: string; creat_la: string; rezumat: RezumatVarianta; stare: Record<string, unknown> };

const cheieLocala = (proiect: string) => `variante_${proiect || 'local'}`;

function citesteLocal(proiect: string): Varianta[] {
  try { return JSON.parse(localStorage.getItem(cheieLocala(proiect)) || '[]') as Varianta[]; } catch { return []; }
}
function scrieLocal(proiect: string, v: Varianta[]) {
  try { localStorage.setItem(cheieLocala(proiect), JSON.stringify(v)); } catch { /* */ }
}

export async function listeazaVariante(proiectId: string | null, peServer: boolean): Promise<Varianta[]> {
  if (peServer && proiectId) {
    try {
      const { data, error } = await createClient().from('variante')
        .select('id, titlu, creat_la, rezumat, stare').eq('proiect_id', proiectId).order('creat_la', { ascending: true });
      if (!error && data) return data as Varianta[];
    } catch { /* cade pe local */ }
  }
  return citesteLocal(proiectId ?? 'local');
}

export async function citesteVarianta(proiectId: string | null, id: string, peServer: boolean): Promise<Varianta | null> {
  const toate = await listeazaVariante(proiectId, peServer);
  return toate.find(v => v.id === id) ?? null;
}

export async function salveazaVarianta(
  proiectId: string | null, peServer: boolean, userId: string | null,
  titlu: string, stare: Record<string, unknown>, rezumat: RezumatVarianta, locuri: number,
): Promise<{ ok: true; v: Varianta } | { ok: false; motiv: string }> {
  const existente = await listeazaVariante(proiectId, peServer);
  if (existente.length >= locuri) return { ok: false, motiv: `Ai folosit toate cele ${locuri} locuri pentru variante în acest proiect.` };
  if (peServer && proiectId && userId) {
    const { data, error } = await createClient().from('variante')
      .insert({ proiect_id: proiectId, user_id: userId, titlu, stare, rezumat }).select('id, titlu, creat_la, rezumat, stare').single();
    if (error || !data) return { ok: false, motiv: error?.message?.includes('limita') ? `Ai folosit toate cele ${locuri} locuri.` : 'Nu am putut salva pe server. Încearcă din nou.' };
    return { ok: true, v: data as Varianta };
  }
  const v: Varianta = { id: 'v_' + Date.now().toString(36), titlu, creat_la: new Date().toISOString(), rezumat, stare };
  scrieLocal(proiectId ?? 'local', [...existente, v]);
  return { ok: true, v };
}

export async function redenumesteVarianta(proiectId: string | null, peServer: boolean, id: string, titlu: string) {
  if (peServer && proiectId) {
    await createClient().from('variante').update({ titlu }).eq('id', id);
    return;
  }
  scrieLocal(proiectId ?? 'local', citesteLocal(proiectId ?? 'local').map(v => v.id === id ? { ...v, titlu } : v));
}
