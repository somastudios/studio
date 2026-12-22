-- 005 · Lo que hacía falta para salir a vender.
-- De dónde salió cada negocio, quién lo lleva y por qué no avanzó; los pendientes de cada quien;
-- las fotos del local; y dos documentos que el cliente abre con su enlace: su recibo y su propuesta.

-- 1. Datos de venta ---------------------------------------------------------------------------
alter table public.prospectos
  add column if not exists origen text,           -- caminando, recomendado, redes, conocido, claude, otro
  add column if not exists recomendado_por text,
  add column if not exists responsable text,      -- id del presentador que lo lleva
  add column if not exists redes text,            -- su Instagram, Facebook o página
  add column if not exists mejor_hora text,       -- cuándo se puede hablar con el dueño
  add column if not exists motivo text,           -- por qué no avanzó o quedó en pausa
  add column if not exists ubicacion jsonb,       -- { lat, lng }
  add column if not exists datos jsonb;

alter table public.propuestas
  add column if not exists enviada timestamptz,
  add column if not exists respondida timestamptz,
  add column if not exists datos jsonb;

alter table public.pagos
  add column if not exists recibo_enviado timestamptz,
  add column if not exists datos jsonb;

-- 2. Pendientes de cada quien (también la lista de entrega de un sistema vendido) --------------
create table if not exists public.tareas (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  eliminado timestamptz,
  creado_por uuid,
  sincronizado timestamptz not null default now(),
  prospecto_id uuid,
  sistema_id uuid,
  texto text,
  tipo text,
  quien text,
  para date,
  hecha timestamptz,
  hecha_por text,
  orden int,
  nota text,
  datos jsonb
);

-- 3. Fotos del negocio (fachada, menú, logotipo). El archivo vive en Storage, aquí su ficha -----
create table if not exists public.fotos (
  id uuid primary key default gen_random_uuid(),
  creado timestamptz not null default now(),
  actualizado timestamptz not null default now(),
  eliminado timestamptz,
  creado_por uuid,
  sincronizado timestamptz not null default now(),
  prospecto_id uuid,
  visita_id uuid,
  tipo text,
  ruta text,
  nota text,
  ancho int,
  alto int
);

do $$
declare
  t text;
begin
  foreach t in array array['tareas', 'fotos']
  loop
    execute format('drop trigger if exists al_escribir on public.%I', t);
    execute format('create trigger al_escribir before insert or update on public.%I for each row execute function privado.al_escribir()', t);
    execute format('create index if not exists %I on public.%I (sincronizado)', t || '_sincronizado', t);
    execute format('create index if not exists %I on public.%I (prospecto_id)', t || '_prospecto', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "solo el equipo" on public.%I', t);
    execute format('create policy "solo el equipo" on public.%I for all to authenticated using ((select privado.es_equipo())) with check ((select privado.es_equipo()))', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
  end loop;
end
$$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

alter policy "archivos: solo el equipo lee" on storage.objects
  using (bucket_id in ('grabaciones', 'comprobantes', 'fotos') and (select privado.es_equipo()));
alter policy "archivos: solo el equipo sube" on storage.objects
  with check (bucket_id in ('grabaciones', 'comprobantes', 'fotos') and (select privado.es_equipo()));
alter policy "archivos: solo el equipo reemplaza" on storage.objects
  using (bucket_id in ('grabaciones', 'comprobantes', 'fotos') and (select privado.es_equipo()))
  with check (bucket_id in ('grabaciones', 'comprobantes', 'fotos') and (select privado.es_equipo()));
alter policy "archivos: solo el equipo borra" on storage.objects
  using (bucket_id in ('grabaciones', 'comprobantes', 'fotos') and (select privado.es_equipo()));

-- 4. Quien no ha entrado no toca ninguna tabla --------------------------------------------------
-- Ya lo impedía RLS; así tampoco tiene el permiso.
revoke all on all tables in schema public from anon;

-- 5. Lo que el cliente abre con su enlace -------------------------------------------------------
-- Son las dos únicas puertas sin sesión: devuelven un solo documento, y solo si se conoce su id
-- (un uuid al azar que nada más viaja en el enlace que se le manda). No permiten listar ni escribir.
create or replace function public.recibo_ver(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', g.id,
    'pagado', coalesce(g.estado = 'confirmado', false),
    'fecha', g.fecha,
    'monto', g.monto,
    'moneda', coalesce(g.moneda, 'MXN'),
    'concepto', g.concepto,
    'metodo', g.metodo,
    'cubre_hasta', g.cubre_hasta,
    'recibio', g.registrado_por,
    'negocio', p.negocio,
    'contacto', p.contacto,
    'soma', (select a.valor from public.ajustes a where a.id = 'contacto' and a.eliminado is null)
  )
  from public.pagos g
  left join public.prospectos p on p.id = g.prospecto_id
  where g.id = p_id and g.eliminado is null
$$;

create or replace function public.propuesta_ver(p_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'id', q.id,
    'estado', q.estado,
    'titulo', q.titulo,
    'resumen', q.resumen,
    'modulos', q.modulos,
    'incluye', q.incluye,
    'demo_url', q.demo_url,
    'precio_contado', q.precio_contado,
    'precio_mensual', q.precio_mensual,
    'desc_6', q.desc_6,
    'desc_12', q.desc_12,
    'prueba_dias', q.prueba_dias,
    'mantenimiento', q.mantenimiento,
    'vigencia', q.vigencia,
    'modalidad', q.modalidad,
    'negocio', p.negocio,
    'nicho', p.nicho,
    'contacto', p.contacto,
    'soma', (select a.valor from public.ajustes a where a.id = 'contacto' and a.eliminado is null)
  )
  from public.propuestas q
  left join public.prospectos p on p.id = q.prospecto_id
  where q.id = p_id and q.eliminado is null and q.enviada is not null
$$;

revoke all on function public.recibo_ver(uuid) from public;
revoke all on function public.propuesta_ver(uuid) from public;
grant execute on function public.recibo_ver(uuid) to anon, authenticated;
grant execute on function public.propuesta_ver(uuid) to anon, authenticated;
