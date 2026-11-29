-- ───────────────────────── Conector «Soma CRM» ─────────────────────────
-- Claude puede trabajar en el CRM a través de un conector (supabase/functions/mcp). La dirección
-- del conector lleva una llave larga. Aquí solo se guarda su huella (SHA-256), igual que el
-- código de equipo: quien lea la base no puede reconstruir la llave.

create or replace function public.llave_conector_valida(p_llave text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from privado.config
    where clave = 'llave_conector' and valor = encode(extensions.digest(p_llave, 'sha256'), 'hex')
  )
$$;

revoke all on function public.llave_conector_valida(text) from public, anon, authenticated;
grant execute on function public.llave_conector_valida(text) to service_role;

-- Cualquier integrante del equipo puede generar la llave. Se muestra una sola vez; generar
-- otra anula la anterior.
create or replace function public.generar_llave_conector()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v text;
begin
  if not privado.es_equipo() then
    raise exception 'solo el equipo puede conectar a Claude';
  end if;
  v := 'soma_' || encode(extensions.gen_random_bytes(24), 'hex');
  insert into privado.config (clave, valor)
  values ('llave_conector', encode(extensions.digest(v, 'sha256'), 'hex'))
  on conflict (clave) do update set valor = excluded.valor;
  return v;
end
$$;

create or replace function public.anular_llave_conector()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not privado.es_equipo() then
    raise exception 'solo el equipo puede desconectar a Claude';
  end if;
  delete from privado.config where clave = 'llave_conector';
end
$$;

create or replace function public.hay_llave_conector()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select privado.es_equipo() and exists (select 1 from privado.config where clave = 'llave_conector')
$$;

revoke all on function public.generar_llave_conector() from public, anon;
revoke all on function public.anular_llave_conector() from public, anon;
revoke all on function public.hay_llave_conector() from public, anon;
grant execute on function public.generar_llave_conector() to authenticated;
grant execute on function public.anular_llave_conector() to authenticated;
grant execute on function public.hay_llave_conector() to authenticated;
