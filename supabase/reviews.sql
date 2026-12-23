-- ═══════════════════════════════════════════════════════════════
--  Estacia – reviews toevoegen aan een bestaande database
--  Plak dit in Supabase → SQL Editor → Run. Veilig om opnieuw te draaien.
-- ═══════════════════════════════════════════════════════════════
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  place text check (char_length(place) <= 80),
  service text check (char_length(service) <= 120),
  rating smallint check (rating between 1 and 5),
  message text not null check (char_length(message) between 10 and 3000),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now()
);
create index if not exists reviews_status_idx on public.reviews (status, created_at desc);
alter table public.reviews enable row level security;

drop policy if exists "reviews_public_read" on public.reviews;
create policy "reviews_public_read" on public.reviews for select using (status = 'approved');
drop policy if exists "reviews_public_insert" on public.reviews;
create policy "reviews_public_insert" on public.reviews for insert to anon, authenticated with check (status = 'pending');
drop policy if exists "reviews_admin_all" on public.reviews;
create policy "reviews_admin_all" on public.reviews for all to authenticated using (true) with check (true);
