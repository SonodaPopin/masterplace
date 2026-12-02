-- =====================================================================
-- MasterPlace · Reseñas de demostración (datos ficticios)
--
-- Para qué: sin reseñas, «Mejor evaluados» (CI-2, Laplace), el perfil con
-- estrellas y frases (#60) y las denuncias (#66) no se pueden mostrar ni
-- medir. Agrega 35 reseñas a 8 maestros verificados de seed.sql, escritas
-- por los clientes ficticios de seed.sql (nunca por cuentas reales).
--
-- Cuándo: después de seed.sql. En local, después de
-- `npx supabase@latest db reset`; en producción, en el SQL Editor (lo
-- aplica Joaquín). Se puede ejecutar varias veces: no duplica nada.
-- Para quitarlas: seed_resenas_borrar.sql.
--
-- Cada reseña tiene su contacto (cerrado) y su solicitud «realizada», como
-- si hubiera pasado por la app. Los id salen de md5 de un texto fijo: así
-- se reconocen, no se repiten y se pueden borrar sin tocar nada más.
-- Si falta un maestro o un cliente (por ejemplo, en otra base), esa reseña
-- se omite.
--
-- Casos (búsqueda de gasfitería en Concepción, PLAN_FINAL §3.1):
--   Carlos Rojas  12 reseñas · 4,75  (caso C)
--   Juan González  5 reseñas · 4,6   (caso B)
--   Luis Muñoz     1 reseña  · 5,0   (caso A: por distancia sale antes,
--                                      por Laplace queda después de B y C)
-- =====================================================================

begin;

create temp table demo_resenas (
  n            integer primary key,
  maestro_id   uuid not null,
  cliente_id   uuid not null,
  calificacion smallint not null check (calificacion between 1 and 5),
  dias         integer not null check (dias >= 2),  -- hace cuántos días se hizo el trabajo
  trabajo      text not null,
  comentario   text
) on commit drop;

-- Las frases de la primera línea son las del formulario de reseña (src/lib/resenas/etiquetas.ts).
insert into demo_resenas (n, maestro_id, cliente_id, calificacion, dias, trabajo, comentario) values
  -- Carlos Rojas Sepúlveda · gasfitería · caso C
  ( 1, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', '62289cda-24fc-516c-bab8-7c7e698d6117', 5, 58, 'Instalación de calefont',
       E'Fue muy puntual · Solución confiable · Explicó bien el trabajo\n\nDejó el calefont funcionando y me enseñó a revisar la llama piloto.'),
  ( 2, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', '3b73e358-7bd1-51f9-9970-20777e94e60b', 5, 53, 'Reparación de filtración en el baño',
       E'Solución muy rápida · Dejó todo limpio'),
  ( 3, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', 'd32a8324-0366-58fb-b32c-b95345f7423f', 5, 47, 'Cambio de llave del lavaplatos',
       'Muy buen trabajo, rápido y ordenado.'),
  ( 4, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', '362c030c-58b5-52a5-b3d1-abf1452889c3', 5, 44, 'Destape de cañería de la cocina',
       E'Fue muy puntual · Trato amable'),
  ( 5, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', '1b969207-a6b1-5571-af50-39cc7e2b3d97', 5, 40, 'Instalación de calefont',
       E'Solución confiable\n\nRecomendado, lo volvería a llamar.'),
  ( 6, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', '54a00d3c-5ee4-57ab-90a4-5f93fbf369cd', 5, 35, 'Reparación de filtración en el baño',
       null),
  ( 7, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', 'c5194ed9-ee87-53fc-86db-1b726d07d37b', 5, 31, 'Cambio de llave del lavaplatos',
       E'Explicó bien el trabajo'),
  ( 8, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', 'c80897e1-7e28-58e5-a012-1fca713e4d52', 4, 26, 'Destape de cañería de la cocina',
       E'Solución confiable · Tardó más de lo acordado\n\nQuedó bien, pero se demoró una hora más de lo que dijo.'),
  ( 9, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', 'eef890d5-7e19-55e4-b920-5f4cd6551c0c', 4, 20, 'Instalación de calefont',
       'Buen trabajo, aunque tuvo que volver por una pieza.'),
  (10, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', 'a49ca2ea-524e-5097-ac5d-b48ed5e81162', 5, 14, 'Reparación de filtración en el baño',
       E'Fue muy puntual · Solución muy rápida · Dejó todo limpio'),
  (11, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', '4f35198d-0b49-5edf-9b94-ef868af9de63', 4, 9, 'Cambio de llave del lavaplatos',
       E'Trato amable'),
  (12, 'f137c6e2-fcc8-5da3-8bdb-92484fb11eb9', 'c637ecf1-7653-502d-b40b-4e1d23ccb80f', 5, 4, 'Destape de cañería de la cocina',
       E'Solución muy rápida · Solución confiable\n\nLlegó el mismo día que lo contacté.'),

  -- Juan González Silva · gasfitería · caso B
  (13, 'fec28c66-5a0f-5044-9acc-98a495234c5f', 'd36b91cd-762a-5777-97d7-e74547ce2fe6', 5, 50, 'Cambio de llave del lavaplatos',
       E'Fue muy puntual · Trato amable'),
  (14, 'fec28c66-5a0f-5044-9acc-98a495234c5f', '1ba0057d-8314-5455-bc92-694941fc152a', 5, 37, 'Reparación de filtración en el baño',
       'Encontró la filtración altiro. Muy recomendable.'),
  (15, 'fec28c66-5a0f-5044-9acc-98a495234c5f', '858028f7-16a8-5ba6-924e-f20bb0a6c0fa', 4, 24, 'Instalación de calefont',
       E'Solución confiable · No dejó limpio'),
  (16, 'fec28c66-5a0f-5044-9acc-98a495234c5f', 'ed70eb88-3070-5ed7-bdfb-f7bd0b422e04', 4, 12, 'Destape de cañería de la cocina',
       null),
  (17, 'fec28c66-5a0f-5044-9acc-98a495234c5f', '8f202ebc-259f-5374-b13d-eaabf120a0ff', 5, 6, 'Cambio de llave del lavaplatos',
       E'Solución muy rápida · Explicó bien el trabajo'),

  -- Luis Muñoz Martínez · gasfitería · caso A
  (18, '792b054a-4038-5069-a3e4-79b899409527', 'b2a9c0ed-ed90-5517-98d9-0912e2d2196c', 5, 3, 'Reparación de filtración en el baño',
       E'Fue muy puntual · Dejó todo limpio'),

  -- Héctor Contreras Fuentes · carpintería
  (19, '9935e19e-330e-5681-88cc-8984286e331f', '62289cda-24fc-516c-bab8-7c7e698d6117', 5, 45, 'Arreglo de puertas de closet',
       E'Fue muy puntual · Solución confiable · Dejó todo limpio'),
  (20, '9935e19e-330e-5681-88cc-8984286e331f', 'd32a8324-0366-58fb-b32c-b95345f7423f', 4, 38, 'Instalación de repisas',
       'Las repisas quedaron firmes. Trajo sus propios tarugos.'),
  (21, '9935e19e-330e-5681-88cc-8984286e331f', 'c80897e1-7e28-58e5-a012-1fca713e4d52', 5, 29, 'Arreglo de puertas de closet',
       E'Explicó bien el trabajo'),
  (22, '9935e19e-330e-5681-88cc-8984286e331f', 'a49ca2ea-524e-5097-ac5d-b48ed5e81162', 4, 21, 'Instalación de repisas',
       E'Trato amable · Tardó más de lo acordado'),
  (23, '9935e19e-330e-5681-88cc-8984286e331f', 'c637ecf1-7653-502d-b40b-4e1d23ccb80f', 5, 13, 'Arreglo de puertas de closet',
       null),
  (24, '9935e19e-330e-5681-88cc-8984286e331f', '40f05b9d-9964-5a86-9816-6b774d2ff021', 4, 5, 'Instalación de repisas',
       'Buen trabajo, cobró lo acordado.'),

  -- Sergio Silva Hernández · carpintería
  (25, '80a4f536-941a-5114-b519-ab1aea531f01', '3b73e358-7bd1-51f9-9970-20777e94e60b', 4, 33, 'Instalación de repisas',
       E'Solución confiable'),
  (26, '80a4f536-941a-5114-b519-ab1aea531f01', '1b969207-a6b1-5571-af50-39cc7e2b3d97', 4, 18, 'Arreglo de puertas de closet',
       'Quedaron bien las puertas, ya no rozan.'),
  (27, '80a4f536-941a-5114-b519-ab1aea531f01', 'eef890d5-7e19-55e4-b920-5f4cd6551c0c', 4, 7, 'Instalación de repisas',
       E'Trato amable · Faltó explicar el trabajo'),

  -- Mario Rodríguez Espinoza · hojalatería
  (28, 'ebf98ee5-ea00-5744-8808-83d7c2b5903e', '362c030c-58b5-52a5-b3d1-abf1452889c3', 5, 27, 'Cambio de canaletas',
       E'Fue muy puntual · Solución confiable\n\nYa no se filtra el agua por el alero.'),
  (29, 'ebf98ee5-ea00-5744-8808-83d7c2b5903e', 'd36b91cd-762a-5777-97d7-e74547ce2fe6', 4, 10, 'Cambio de canaletas',
       null),

  -- Pedro Díaz Morales · albañilería · reseñas mixtas
  (30, 'c70f0b80-2924-539d-a56b-c22928bfbf0d', '54a00d3c-5ee4-57ab-90a4-5f93fbf369cd', 4, 42, 'Reparación de muro con grietas',
       E'Solución confiable · Llegó tarde'),
  (31, 'c70f0b80-2924-539d-a56b-c22928bfbf0d', '858028f7-16a8-5ba6-924e-f20bb0a6c0fa', 3, 30, 'Estuco de muralla exterior',
       E'Tardó más de lo acordado · No dejó limpio\n\nEl estuco quedó bien, pero dejó escombros en el patio.'),
  (32, 'c70f0b80-2924-539d-a56b-c22928bfbf0d', '8f202ebc-259f-5374-b13d-eaabf120a0ff', 4, 16, 'Reparación de muro con grietas',
       'Cumplió con lo que dijo.'),
  (33, 'c70f0b80-2924-539d-a56b-c22928bfbf0d', '9c7559c0-6856-53d7-ae6e-c456d5352034', 3, 8, 'Estuco de muralla exterior',
       E'Faltó explicar el trabajo'),

  -- Miguel Soto López · albañilería · la reseña 35 es ofensiva: sirve para mostrar una denuncia (#66)
  (34, '932f82f0-ee9a-5930-b8cd-557a78003994', 'c5194ed9-ee87-53fc-86db-1b726d07d37b', 2, 25, 'Reparación de muro con grietas',
       E'Llegó tarde · No solucionó el problema\n\nLa grieta volvió a aparecer a las dos semanas.'),
  (35, '932f82f0-ee9a-5930-b8cd-557a78003994', 'ed70eb88-3070-5ed7-bdfb-f7bd0b422e04', 2, 11, 'Estuco de muralla exterior',
       'Un flojo y un chanta, no sabe hacer nada. No lo contraten.');

-- Las reglas de las reseñas (deben venir de una solicitud realizada por quien inicia sesión) no se pueden cumplir
-- desde el SQL Editor. Se desactivan solo dentro de esta transacción y se reactivan al final. Si algo falla, el
-- rollback también las reactiva. Se nombran las dos versiones: la de la migración del 24-11 y la anterior.
do $$
declare
  v_trigger text;
begin
  foreach v_trigger in array array['resenas_requiere_solicitud_realizada', 'resenas_requiere_servicio_confirmado'] loop
    if exists (select 1 from pg_trigger where tgrelid = 'public.resenas'::regclass and tgname = v_trigger) then
      execute format('alter table public.resenas disable trigger %I', v_trigger);
    end if;
  end loop;
end;
$$;

-- Solo maestros y clientes que existen en esta base.
create temp table demo_validas on commit drop as
  select d.*,
         md5('masterplace-demo:contacto:' || d.n)::uuid  as contacto_id,
         md5('masterplace-demo:solicitud:' || d.n)::uuid as solicitud_id,
         md5('masterplace-demo:resena:' || d.n)::uuid    as resena_id,
         now() - make_interval(days => d.dias)           as realizada_en
    from demo_resenas d
   where exists (select 1 from public.maestros m where m.id = d.maestro_id)
     and exists (select 1 from public.perfiles p where p.id = d.cliente_id and p.rol = 'cliente');

-- Contacto cerrado: no choca con los contactos activos que ya tenga ese cliente con ese maestro.
insert into public.contactos (id, cliente_id, maestro_id, estado, creado_en, cerrado_en)
select contacto_id, cliente_id, maestro_id, 'cerrado',
       realizada_en - interval '3 days', realizada_en + interval '1 day'
  from demo_validas
on conflict (id) do nothing;

insert into public.solicitudes_servicio (
  id, contacto_id, cliente_id, maestro_id, descripcion, fecha_acordada, estado,
  creada_en, respondida_en, realizada_en, realizada_por
)
select solicitud_id, contacto_id, cliente_id, maestro_id, trabajo, realizada_en - interval '2 hours', 'realizada',
       realizada_en - interval '3 days', realizada_en - interval '2 days 20 hours', realizada_en, maestro_id
  from demo_validas
on conflict (id) do nothing;

insert into public.resenas (id, contacto_id, solicitud_id, calificacion, comentario, creada_en)
select resena_id, contacto_id, solicitud_id, calificacion, comentario, realizada_en + interval '5 hours'
  from demo_validas
on conflict (id) do nothing;

do $$
declare
  v_trigger text;
begin
  foreach v_trigger in array array['resenas_requiere_solicitud_realizada', 'resenas_requiere_servicio_confirmado'] loop
    if exists (select 1 from pg_trigger where tgrelid = 'public.resenas'::regclass and tgname = v_trigger) then
      execute format('alter table public.resenas enable trigger %I', v_trigger);
    end if;
  end loop;
end;
$$;

commit;

-- Resumen (el SQL Editor muestra el resultado de la última consulta): reseñas por maestro de la demostración.
with demo as (
  select md5('masterplace-demo:resena:' || n)::uuid as id from generate_series(1, 35) as n
)
select p.nombre                                               as maestro,
       count(*) filter (where r.id in (select id from demo))  as de_demostracion,
       count(*)                                               as total_visibles,
       round(avg(r.calificacion), 2)                          as promedio
  from public.resenas r
  join public.contactos c on c.id = r.contacto_id
  join public.perfiles p  on p.id = c.maestro_id
 where not r.oculta
   and c.maestro_id in (select c2.maestro_id from public.resenas r2
                          join public.contactos c2 on c2.id = r2.contacto_id
                         where r2.id in (select id from demo))
 group by p.nombre
 order by total_visibles desc;
