-- Ravenhall: prepara o servidor. Cole tudo no SQL Editor do Supabase e toque em Run.
-- Pode rodar de novo sem perder nada.

-- 1. Os dados: uma linha por livro, nota, sessão de leitura, marca...
create sequence if not exists public.ravenhall_versao;
create table if not exists public.registros (
  dono uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (char_length(tipo) between 1 and 40),
  id text not null check (char_length(id) between 1 and 200),
  dados jsonb,
  apagado boolean not null default false,
  mudou bigint not null,                -- relógio do aparelho que mudou, em milissegundos
  versao bigint not null default 0,     -- ordem de chegada ao servidor
  primary key (dono, tipo, id)
);
create index if not exists registros_versao on public.registros (dono, versao);

-- Dois aparelhos mexeram na mesma coisa: fica a mudança mais nova. Relógio adiantado demais é trazido para agora.
create or replace function public.ravenhall_chegou() returns trigger language plpgsql security invoker set search_path = '' as $$
begin
  new.mudou := least(new.mudou, (extract(epoch from clock_timestamp()) * 1000)::bigint + 300000);
  if tg_op = 'UPDATE' and new.mudou < old.mudou then return null; end if;
  new.versao := nextval('public.ravenhall_versao');
  return new;
end $$;
drop trigger if exists ravenhall_chegou on public.registros;
create trigger ravenhall_chegou before insert or update on public.registros for each row execute function public.ravenhall_chegou();

-- 2. Cada conta só enxerga o que é dela; sem entrar, ninguém vê nada.
alter table public.registros enable row level security;
revoke all on public.registros from anon, authenticated;
grant select, insert, update, delete on public.registros to authenticated;
grant usage on sequence public.ravenhall_versao to authenticated;
drop policy if exists "só o dono" on public.registros;
create policy "só o dono" on public.registros for all to authenticated using (dono = (select auth.uid())) with check (dono = (select auth.uid()));

-- 3. Arquivos dos livros, capas e fotos das notas, em pastas separadas por conta.
insert into storage.buckets (id, name, public, file_size_limit) values ('ravenhall', 'ravenhall', false, 52428800) on conflict (id) do update set public = false;
drop policy if exists "ravenhall só o dono" on storage.objects;
create policy "ravenhall só o dono" on storage.objects for all to authenticated
  using (bucket_id = 'ravenhall' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'ravenhall' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- 4. Uma conta só. Depois da primeira, ninguém mais consegue se cadastrar.
--    Para abrir a mais gente um dia: drop trigger ravenhall_uma_conta on auth.users;
create or replace function public.ravenhall_uma_conta() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users) then raise exception 'O Ravenhall aceita uma conta só.'; end if;
  return new;
end $$;
revoke all on function public.ravenhall_uma_conta() from public, anon, authenticated;
drop trigger if exists ravenhall_uma_conta on auth.users;
create trigger ravenhall_uma_conta before insert on auth.users for each row execute function public.ravenhall_uma_conta();

-- 5. O cutucão diário: mexe no banco para o projeto grátis não hibernar. Não lê nem mostra dado nenhum.
create table if not exists public.ravenhall_cutucao (unico boolean primary key default true check (unico), quando timestamptz not null default now());
alter table public.ravenhall_cutucao enable row level security;
revoke all on public.ravenhall_cutucao from anon, authenticated;
create or replace function public.cutucar() returns text language sql security definer set search_path = '' as $$
  insert into public.ravenhall_cutucao (unico, quando) values (true, now()) on conflict (unico) do update set quando = now() returning 'acordado'::text;
$$;
revoke all on function public.cutucar() from public;
grant execute on function public.cutucar() to anon, authenticated;

select 'Tudo certo! Pode ir para o próximo passo.' as ravenhall;
