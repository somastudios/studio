-- La plantilla de operación de cada negocio: sus mesas en el mapa, su equipo, su carta con
-- minutos y sus reglas (propina, cierre, reconocimientos). La forma está en
-- src/operacion/plantilla.js. La leen las demos y con ella arranca el sistema del cliente.
alter table public.prospectos add column if not exists operacion jsonb;
