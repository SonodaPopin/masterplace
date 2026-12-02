-- estadisticas_resenas solo cuenta maestros visibles al público (#130) · aditiva
-- Es security definer y la puede ejecutar anon, así que se salta RLS: repite aquí la condición de la política
-- maestros_select_publico (verificada y con la identidad vigente).
-- Requiere 20261125000000_buscar_maestros_reputacion.sql. Aplicarla DESPUÉS de esa: si se aplica antes, la del 25
-- vuelve a crear la función sin este filtro.

create or replace function public.estadisticas_resenas()
returns table (
  maestro_id uuid,
  cantidad   integer,
  promedio   double precision
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.maestro_id,
    count(*)::integer                     as cantidad,
    avg(r.calificacion)::double precision as promedio
  from public.resenas r
  join public.contactos c on c.id = r.contacto_id
  join public.maestros m on m.id = c.maestro_id
  where not r.oculta
    and m.estado_identidad = 'verificada'
    and m.identidad_vence_en > now()
  group by c.maestro_id;
$$;

revoke all on function public.estadisticas_resenas() from public;
grant execute on function public.estadisticas_resenas() to anon, authenticated;
