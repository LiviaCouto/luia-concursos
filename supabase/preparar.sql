-- Rode uma vez no Supabase, em SQL Editor. Cria só a tabela luia_dados e não mexe nas tabelas que já existem.
create table if not exists public.luia_dados (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chave text not null check (char_length(chave) <= 200),
  valor jsonb not null,
  atualizado_em timestamptz not null default now(),
  primary key (user_id, chave)
);

alter table public.luia_dados enable row level security;

revoke all on public.luia_dados from anon, authenticated;
grant select, insert, update, delete on public.luia_dados to authenticated;

drop policy if exists "cada conta acessa os seus dados" on public.luia_dados;
create policy "cada conta acessa os seus dados" on public.luia_dados
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
