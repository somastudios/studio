-- 008 · La web de Soma (somastudios.github.io/studio/web/).
-- Quien hace el diagnóstico en la página no tiene cuenta. Su expediente entra por un buzón que deja
-- meter y no deja ver: lo puede escribir y corregir quien tiene su id (un uuid al azar que nace en su
-- aparato), y nadie sin sesión puede listar nada. Vive aparte de los prospectos, y se pasa para allá
-- cuando alguien del equipo lo decide.

-- 1. Los expedientes de la web --------------------------------------------------------------------
create table if not exists public.web_expedientes (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  eliminado timestamptz,
  creado_por uuid,
  sincronizado timestamptz not null default now(),
  -- lo que escribió quien vino
  negocio text,
  giro text,
  giro_otro text,
  contacto text,
  telefono text,
  completo boolean not null default false,
  avance int not null default 0,
  datos jsonb,
  -- lo que pone el equipo
  va text not null default 'nuevo',   -- nuevo, leido, demo, lista: lo que ve quien lo mandó
  mensaje text,                       -- lo que se le dice en su página
  demo text,                          -- el enlace de su demo
  nota text,                          -- solo para el equipo
  prospecto_id uuid                   -- cuando ya se pasó a prospectos
);

-- 2. Los teléfonos del equipo que quieren enterarse ---------------------------------------------------
create table if not exists public.web_telefonos (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  creado_por uuid default auth.uid(),
  quien text,
  endpoint text not null unique,
  llaves jsonb not null
);

-- 3. Cuántos vienen y cuántos escriben, por día. Sin guardar quién ------------------------------------
create table if not exists public.web_conteo (
  dia date not null default ((now() at time zone 'America/Mexico_City')::date),
  que text not null,
  n int not null default 0,
  primary key (dia, que)
);

drop trigger if exists al_escribir on public.web_expedientes;
create trigger al_escribir before insert or update on public.web_expedientes for each row execute function privado.al_escribir();
create index if not exists web_expedientes_sincronizado on public.web_expedientes (sincronizado);
create index if not exists web_expedientes_creado on public.web_expedientes (creado);

do $$
declare
  t text;
begin
  foreach t in array array['web_expedientes', 'web_telefonos', 'web_conteo']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "solo el equipo" on public.%I', t);
    execute format('create policy "solo el equipo" on public.%I for all to authenticated using ((select privado.es_equipo())) with check ((select privado.es_equipo()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end
$$;

-- 4. El buzón ------------------------------------------------------------------------------------------
-- Recorta todo a su tamaño, pide un teléfono de verdad y pone un tope por hora, por día y por número.
-- Lo que pone el equipo no lo toca.
create or replace function public.web_guarda(p_id uuid, p_datos jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tel text := right(regexp_replace(coalesce(p_datos ->> 'telefono', ''), '\D', '', 'g'), 13);
  v_negocio text := left(btrim(coalesce(p_datos ->> 'negocio', '')), 80);
  v_datos jsonb;
begin
  if p_id is null or p_datos is null or jsonb_typeof(p_datos) <> 'object' or length(p_datos::text) > 24000 then
    raise exception 'expediente mal formado' using errcode = 'PT400';
  end if;
  if length(v_tel) < 10 or length(v_negocio) < 2 then
    raise exception 'faltan el negocio o el teléfono' using errcode = 'PT400';
  end if;

  v_datos := jsonb_strip_nulls(jsonb_build_object(
    'respuestas', p_datos -> 'respuestas',
    'matices', p_datos -> 'matices',
    'propias', p_datos -> 'propias',
    'marcados', p_datos -> 'marcados',
    'pesa', left(p_datos ->> 'pesa', 60),
    'frecuencia', left(p_datos ->> 'frecuencia', 20),
    'extras', p_datos -> 'extras',
    'de', left(p_datos ->> 'de', 120)
  ));

  if exists (select 1 from public.web_expedientes e where e.id = p_id) then
    update public.web_expedientes e set
      negocio = v_negocio,
      giro = left(p_datos ->> 'giro', 40),
      giro_otro = left(p_datos ->> 'giro_otro', 80),
      contacto = left(p_datos ->> 'contacto', 80),
      telefono = v_tel,
      -- lo que ya estaba completo se queda completo
      completo = e.completo or coalesce((p_datos ->> 'completo')::boolean, false),
      avance = greatest(e.avance, least(100, coalesce((p_datos ->> 'avance')::int, 0))),
      datos = v_datos,
      actualizado = greatest(now(), e.actualizado)
    where e.id = p_id and e.eliminado is null and e.creado > now() - interval '30 days';
    return true;
  end if;

  if (select count(*) from public.web_expedientes e where e.creado > now() - interval '1 hour') >= 40
    or (select count(*) from public.web_expedientes e where e.creado > now() - interval '1 day') >= 200
    or (select count(*) from public.web_expedientes e where e.telefono = v_tel and e.creado > now() - interval '1 day') >= 4 then
    raise exception 'demasiados a la vez' using errcode = 'PT429';
  end if;

  insert into public.web_expedientes (id, negocio, giro, giro_otro, contacto, telefono, completo, avance, datos)
  values (
    p_id, v_negocio, left(p_datos ->> 'giro', 40), left(p_datos ->> 'giro_otro', 80), left(p_datos ->> 'contacto', 80), v_tel,
    coalesce((p_datos ->> 'completo')::boolean, false), least(100, greatest(0, coalesce((p_datos ->> 'avance')::int, 0))), v_datos
  )
  on conflict (id) do nothing;
  return true;
end
$$;

-- 5. Cómo va: solo con el id, y solo lo que esa persona ya sabe o lo que el equipo quiso decirle -------
create or replace function public.web_ver(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'negocio', e.negocio,
    'creado', e.creado,
    'va', e.va,
    'mensaje', e.mensaje,
    'demo', e.demo,
    'marcados', coalesce(e.datos -> 'marcados', '[]'::jsonb)
  )
  from public.web_expedientes e
  where e.id = p_id and e.eliminado is null
$$;

-- 6. La cuenta del día ----------------------------------------------------------------------------------
create or replace function public.web_cuenta(p_que text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_que not in ('visita', 'whatsapp', 'diagnostico', 'contacto', 'ticket', 'demo', 'suyo', 'trabajo') then
    return;
  end if;
  insert into public.web_conteo as c (dia, que, n)
  values ((now() at time zone 'America/Mexico_City')::date, p_que, 1)
  on conflict (dia, que) do update set n = c.n + 1 where c.n < 20000;
end
$$;

-- 7. Lo que se cambia desde Studio: textos, trabajos y sistemas ------------------------------------------
-- Un trabajo solo sale si tiene palomita de que su dueño dijo que sí.
create or replace function public.web_lee()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'textos', coalesce(a.valor -> 'textos', '{}'::jsonb),
    'contacto', coalesce(a.valor -> 'contacto', '{}'::jsonb),
    'trabajos', (
      select jsonb_agg(t - 'permiso' - 'nota' order by o)
      from jsonb_array_elements(a.valor -> 'trabajos') with ordinality as x (t, o)
      where coalesce((t ->> 'permiso')::boolean, false) and not coalesce((t ->> 'oculto')::boolean, false)
    )
  )
  from public.ajustes a
  where a.id = 'web' and a.eliminado is null
$$;

-- 8. El aviso al teléfono ----------------------------------------------------------------------------------
-- Cuando entra un expediente (o se completa), la base le toca el timbre a la función `aviso-web`, y ella
-- le avisa a cada teléfono anotado. Si algo de esto falla, el expediente entra igual.
insert into privado.config (clave, valor)
values ('web_timbre', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
on conflict (clave) do nothing;

create or replace function public.web_timbre_valido(p_timbre text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from privado.config c where c.clave = 'web_timbre' and c.valor = p_timbre)
$$;

/* Las llaves con las que se firman los avisos: la función las guarda la primera vez que se usan. */
create or replace function public.web_llaves(p_guarda jsonb default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_guarda is not null then
    insert into privado.config (clave, valor) values ('web_vapid', p_guarda::text) on conflict (clave) do nothing;
  end if;
  return (select c.valor::jsonb from privado.config c where c.clave = 'web_vapid');
end
$$;

create or replace function privado.web_toca_timbre()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or (new.completo and not old.completo) then
    begin
      perform net.http_post(
        url := 'https://flrblwvagcgzqgogognw.supabase.co/functions/v1/aviso-web',
        body := jsonb_build_object('id', new.id, 'negocio', new.negocio, 'completo', new.completo),
        headers := jsonb_build_object('Content-Type', 'application/json', 'x-timbre', (select c.valor from privado.config c where c.clave = 'web_timbre')),
        timeout_milliseconds := 8000
      );
    exception when others then
      null;
    end;
  end if;
  return null;
end
$$;

do $$
begin
  create extension if not exists pg_net;
exception when others then
  raise notice 'sin pg_net: los expedientes entran igual, pero no suena el teléfono';
end
$$;

drop trigger if exists toca_timbre on public.web_expedientes;
create trigger toca_timbre after insert or update of completo on public.web_expedientes for each row execute function privado.web_toca_timbre();

-- 9. Quién puede llamar a qué ---------------------------------------------------------------------------------
revoke all on function public.web_guarda(uuid, jsonb), public.web_ver(uuid), public.web_cuenta(text), public.web_lee(), public.web_timbre_valido(text), public.web_llaves(jsonb) from public, anon, authenticated;
revoke all on function privado.web_toca_timbre() from public;
grant execute on function public.web_guarda(uuid, jsonb), public.web_ver(uuid), public.web_cuenta(text), public.web_lee() to anon, authenticated;
grant execute on function public.web_timbre_valido(text), public.web_llaves(jsonb) to service_role;
