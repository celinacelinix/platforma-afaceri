-- Variante salvate (simulări blocate) pentru fiecare proiect.
-- Rulează o singură dată în Supabase: Dashboard → SQL Editor → New query → lipește → Run.

-- Locuri extra cumpărate pentru un proiect (pe lângă cele 5 incluse)
alter table public.proiecte add column if not exists locuri_extra integer not null default 0;

create table if not exists public.variante (
  id uuid primary key default gen_random_uuid(),
  proiect_id uuid not null references public.proiecte(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  titlu text not null,
  stare jsonb not null,
  rezumat jsonb,
  creat_la timestamptz not null default now()
);
create index if not exists variante_proiect_idx on public.variante(proiect_id);

alter table public.variante enable row level security;

-- Fiecare utilizator vede și adaugă doar variantele lui
drop policy if exists "variante_select_proprii" on public.variante;
create policy "variante_select_proprii" on public.variante for select using (auth.uid() = user_id);
drop policy if exists "variante_insert_proprii" on public.variante;
create policy "variante_insert_proprii" on public.variante for insert with check (
  auth.uid() = user_id
  and exists (select 1 from public.proiecte p where p.id = proiect_id and p.user_id = auth.uid())
);
drop policy if exists "variante_update_titlu" on public.variante;
create policy "variante_update_titlu" on public.variante for update using (auth.uid() = user_id);
-- Fără politică de ștergere: variantele salvate rămân blocate (locurile nu se eliberează).

-- Variantele sunt blocate: după salvare se poate schimba doar titlul
create or replace function public.variante_doar_titlu() returns trigger language plpgsql as $$
begin
  if new.stare is distinct from old.stare or new.rezumat is distinct from old.rezumat
     or new.proiect_id is distinct from old.proiect_id or new.user_id is distinct from old.user_id then
    raise exception 'Varianta salvată este blocată; se poate schimba doar titlul.';
  end if;
  return new;
end $$;
drop trigger if exists variante_blocate on public.variante;
create trigger variante_blocate before update on public.variante for each row execute function public.variante_doar_titlu();

-- Limita de locuri, verificată pe server (5 incluse + locuri_extra)
create or replace function public.variante_limita() returns trigger language plpgsql security definer set search_path = public as $$
declare
  folosite integer;
  permise integer;
begin
  select count(*) into folosite from public.variante where proiect_id = new.proiect_id;
  select 5 + coalesce(locuri_extra, 0) into permise from public.proiecte where id = new.proiect_id;
  if folosite >= coalesce(permise, 5) then
    raise exception 'S-a atins limita de variante pentru acest proiect (%).', permise;
  end if;
  return new;
end $$;
drop trigger if exists variante_limita_trg on public.variante;
create trigger variante_limita_trg before insert on public.variante for each row execute function public.variante_limita();

-- Notă: coloana locuri_extra (și platit) trebuie modificate DOAR de server (webhook-ul de plată),
-- nu din browser. Verifică politicile de update de pe tabela proiecte înainte de lansare.
