-- 006 · Lo que escribe el propio servidor siempre cuenta.
-- `al_escribir` ignora un cambio más viejo que lo guardado: así un teléfono que estuvo sin señal no
-- pisa lo nuevo. Pero esa hora la pone cada dispositivo, y uno con el reloj adelantado dejaba la fila
-- «en el futuro»: el pago que confirmaba Stripe, o lo que movía Claude, se ignoraba sin avisar.

create or replace function privado.al_escribir()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.actualizado < old.actualizado then
    if current_user <> 'service_role' then
      return null;
    end if;
    new.actualizado := old.actualizado + interval '1 millisecond';
  end if;
  new.sincronizado := clock_timestamp();
  return new;
end
$$;
