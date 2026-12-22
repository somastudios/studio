-- 007 · Lo que Soma paga para que los sistemas de sus clientes sigan abiertos.
-- Dominios, hospedaje, base de datos y correos, con lo que cuestan y cuándo se renuevan. Sin negocio,
-- el gasto es de todos (un solo hospedaje, una sola base); con negocio, es de ese cliente.
create table if not exists public.servicios (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  eliminado timestamptz,
  creado_por uuid,
  sincronizado timestamptz not null default now(),
  prospecto_id uuid,
  tipo text,                      -- dominio, hospedaje, base, correo, otro
  nombre text,
  proveedor text,
  costo numeric,                  -- lo que cuesta la siguiente renovación
  moneda text default 'MXN',      -- MXN o USD
  cada int default 12,            -- cada cuántos meses se paga
  vence date,                     -- cuándo toca la siguiente
  auto boolean not null default false, -- se cobra solo en la tarjeta
  estado text default 'activo',   -- activo o baja
  notas text,
  datos jsonb
);

drop trigger if exists al_escribir on public.servicios;
create trigger al_escribir before insert or update on public.servicios for each row execute function privado.al_escribir();
create index if not exists servicios_sincronizado on public.servicios (sincronizado);
create index if not exists servicios_prospecto on public.servicios (prospecto_id);
alter table public.servicios enable row level security;
drop policy if exists "solo el equipo" on public.servicios;
create policy "solo el equipo" on public.servicios for all to authenticated
  using ((select privado.es_equipo())) with check ((select privado.es_equipo()));
grant select, insert, update, delete on public.servicios to authenticated;
grant all on public.servicios to service_role;
revoke all on public.servicios from anon;
