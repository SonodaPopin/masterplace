-- =====================================================================
-- Pruebas de las reglas de solicitudes de servicio y reseñas (tarea 3)
--
-- Uso: Studio local (http://127.0.0.1:54323) > SQL Editor > pegar TODO y
-- ejecutar (sin seleccionar solo una parte).
-- Requiere las migraciones 20261122000000 (solicitudes) y 20261124000000
-- (reseñas exigen solicitud) aplicadas: npx.cmd supabase db reset.
--
-- Todo ocurre dentro de un único bloque DO y termina SIEMPRE con una
-- excepción «RESULTADO: ...» que deshace todo (el DELETE inicial incluido):
--   RESULTADO: OK     -> todas las reglas se cumplen
--   RESULTADO: FALLO  -> lista cada caso que no se cumple
--
-- Casos mínimos de la tarea:
--   · tercero no ve ni modifica una solicitud ajena
--   · el maestro no crea solicitudes; el cliente no las acepta
--   · no se marca realizada antes de 2 h ni si no fue aceptada
--   · no se cancela después de la fecha
--   · reseña: sin solicitud, con solicitud ajena, dos veces y pasados
--     30 días -> rechazadas
-- Más: el admin ve todo pero no modifica ni actúa por otros (la prueba
-- convierte temporalmente a un cliente en admin y se deshace), validaciones
-- de creación, límites exactos, flujo completo con las funciones reales,
-- permisos sin sesión y rastro de auditoría.
-- Los límites exactos son deterministas porque now() no cambia dentro de
-- una transacción.
-- =====================================================================
do $$
declare
  v_cliente uuid;   -- cliente que no es maestro
  v_otro    uuid;   -- otro cliente (tercero)
  v_m       uuid;   -- maestro verificado y disponible
  v_x       uuid;   -- otro maestro (tercero)
  v_admin   uuid;   -- cliente que se convierte temporalmente en admin
  v_es_admin boolean;
  v_c1      uuid;   -- contacto cliente - maestro
  v_c2      uuid;   -- contacto cliente - otro maestro (cerrado)
  v_c3      uuid;   -- contacto otro cliente - maestro
  v_ids     jsonb;  -- clave -> id de cada solicitud de prueba
  v_flujo   uuid;
  v_sql     text;
  v_cant    int;
  v_estado  text;
  v_acc     text;
  v_n       int  := 0;
  v_fallos  text := '';
  r         record;
  k         text;
  v         text;
begin
  -- 0. Comprobación previa: migraciones aplicadas
  if to_regclass('public.solicitudes_servicio') is null then
    raise exception 'RESULTADO: FALLO, falta la migración 20261122000000_solicitudes_servicio.sql (tarea 1): no existe la tabla solicitudes_servicio. Revisa que tu rama tenga el archivo y corre npx.cmd supabase db reset. No se hizo ninguna prueba.';
  end if;
  if not exists (select 1 from pg_trigger
                  where tgname = 'resenas_requiere_solicitud_realizada' and not tgisinternal) then
    raise exception 'RESULTADO: FALLO, falta la migración 20261124000000_resena_exige_solicitud.sql (tarea 2): no existe el trigger de reseñas. Revisa que tu rama tenga el archivo y corre npx.cmd supabase db reset. No se hizo ninguna prueba.';
  end if;

  -- 1. Datos de la semilla: un cliente que no sea maestro, otro cliente y dos maestros
  select p.id into v_cliente from public.perfiles p
   where p.rol = 'cliente' and not exists (select 1 from public.maestros m where m.id = p.id)
   order by p.id limit 1;
  select p.id into v_otro from public.perfiles p
   where p.rol = 'cliente' and not exists (select 1 from public.maestros m where m.id = p.id)
     and p.id <> v_cliente
   order by p.id limit 1;
  select m.id into v_m from public.maestros m
   where m.estado_identidad = 'verificada' and m.disponible
   order by m.id limit 1;
  select m.id into v_x from public.maestros m
   where m.estado_identidad = 'verificada' and m.disponible and m.id <> v_m
   order by m.id limit 1;

  select p.id into v_admin from public.perfiles p
   where p.rol = 'cliente' and not exists (select 1 from public.maestros m where m.id = p.id)
     and p.id not in (v_cliente, v_otro)
   order by p.id limit 1;

  if v_cliente is null or v_otro is null or v_m is null or v_x is null or v_admin is null then
    raise exception 'RESULTADO: FALLO, no hay datos de prueba válidos: cliente=%, otro=%, maestro=%, otro maestro=%, futuro admin=% (se necesitan 3 clientes que no sean maestros y 2 maestros)',
      v_cliente, v_otro, v_m, v_x, v_admin;
  end if;

  -- Partimos sin contactos entre estas parejas (se deshace al final)
  delete from public.contactos
   where (cliente_id = v_cliente and maestro_id in (v_m, v_x))
      or (cliente_id = v_otro and maestro_id = v_m);

  -- 2. Contactos con la función real: nacen «abierto»
  reset role;
  perform set_config('request.jwt.claim.sub', v_cliente::text, true);
  set local role authenticated;
  begin
    v_c1 := public.crear_o_reutilizar_contacto(v_m);
    v_c2 := public.crear_o_reutilizar_contacto(v_x);
  exception when others then
    raise exception 'RESULTADO: FALLO, no se pudo crear el contacto del cliente: %', sqlerrm;
  end;
  reset role;
  perform set_config('request.jwt.claim.sub', v_otro::text, true);
  set local role authenticated;
  begin
    v_c3 := public.crear_o_reutilizar_contacto(v_m);
  exception when others then
    raise exception 'RESULTADO: FALLO, no se pudo crear el contacto del otro cliente: %', sqlerrm;
  end;
  reset role;
  update public.contactos set estado = 'cerrado', cerrado_en = now() where id = v_c2;

  -- 3. Solicitudes de prueba en cada estado (se insertan directo, como dueño de la base)
  with f (clave, contacto, cli, mae, estado, fecha, realizada) as (values
    ('sP',    v_c1, v_cliente, v_m, 'pendiente', now() + interval '1 day',  null::timestamptz),
    ('sP2',   v_c1, v_cliente, v_m, 'pendiente', now() + interval '1 day',  null),
    ('sP3',   v_c1, v_cliente, v_m, 'pendiente', now() + interval '1 day',  null),
    ('sP4',   v_c1, v_cliente, v_m, 'pendiente', now() + interval '2 days', null),
    ('sPpas', v_c1, v_cliente, v_m, 'pendiente', now() - interval '1 hour', null),
    ('sA',    v_c1, v_cliente, v_m, 'aceptada',  now() + interval '1 day',  null),
    ('sAp',   v_c1, v_cliente, v_m, 'aceptada',  now() - interval '1 hour', null),
    ('sB1',   v_c1, v_cliente, v_m, 'aceptada',  now() - interval '2 hours', null),
    ('sB2',   v_c1, v_cliente, v_m, 'aceptada',  now() - interval '1 hour 59 minutes 59 seconds', null),
    ('sB3',   v_c1, v_cliente, v_m, 'aceptada',  now() - interval '3 hours', null),
    ('sC1',   v_c1, v_cliente, v_m, 'aceptada',  now(),                     null),
    ('sC2',   v_c1, v_cliente, v_m, 'aceptada',  now() + interval '1 second', null),
    ('sRech', v_c1, v_cliente, v_m, 'rechazada', now() + interval '1 day',  null),
    ('sCan',  v_c1, v_cliente, v_m, 'cancelada', now() + interval '1 day',  null),
    ('sRe',   v_c1, v_cliente, v_m, 'realizada', now() - interval '5 hours', now() - interval '1 hour'),
    ('sRe2',  v_c1, v_cliente, v_m, 'realizada', now() - interval '5 hours', now() - interval '2 hours'),
    ('sOld',  v_c1, v_cliente, v_m, 'realizada', now() - interval '40 days', now() - interval '31 days'),
    ('sOld1', v_c1, v_cliente, v_m, 'realizada', now() - interval '40 days', now() - interval '30 days 1 second'),
    ('sEdge', v_c1, v_cliente, v_m, 'realizada', now() - interval '40 days', now() - interval '30 days'),
    ('sRe3',  v_c3, v_otro,    v_m, 'realizada', now() - interval '5 hours', now() - interval '1 hour'),
    ('sX2',   v_c2, v_cliente, v_x, 'realizada', now() - interval '5 hours', now() - interval '1 hour')
  ), ins as (
    insert into public.solicitudes_servicio
      (contacto_id, cliente_id, maestro_id, descripcion, fecha_acordada,
       estado, respondida_en, realizada_en, realizada_por)
    select contacto, cli, mae, 'Fixture ' || clave, fecha,
           estado::public.estado_solicitud,
           case when estado <> 'pendiente' then now() end,
           realizada,
           case when realizada is not null then cli end
      from f
    returning id, descripcion
  )
  select jsonb_object_agg(substr(descripcion, 9), id) into v_ids from ins;

  v_ids := v_ids || jsonb_build_object(
    'c1', v_c1, 'c2', v_c2, 'c3', v_c3, 'uc', v_cliente, 'um', v_m);

  -- 3b. Un admin de prueba: la semilla no trae ninguno, así que se convierte
  --     temporalmente a un cliente en admin (se deshace al final).
  begin
    update public.perfiles set rol = 'admin' where id = v_admin;
  exception when others then
    raise exception 'RESULTADO: FALLO, no se pudo crear el admin de prueba: %', sqlerrm;
  end;
  reset role;
  perform set_config('request.jwt.claim.sub', v_admin::text, true);
  set local role authenticated;
  v_n := v_n + 1;
  begin
    v_es_admin := public.es_admin();
  exception when others then
    raise exception 'RESULTADO: FALLO, es_admin() falló al evaluar al admin de prueba: %', sqlerrm;
  end;
  reset role;
  if v_es_admin is not true then
    raise exception 'RESULTADO: FALLO, es_admin() no reconoce al admin de prueba (perfiles.rol = admin). Revisa cómo se define el admin; no se hicieron más pruebas.';
  end if;

  -- 4. Flujo completo con las funciones reales
  reset role;
  perform set_config('request.jwt.claim.sub', v_cliente::text, true);
  set local role authenticated;
  v_n := v_n + 1;
  begin
    v_flujo := public.crear_solicitud(v_c1, 'Flujo completo de prueba', now() - interval '3 hours');
  exception when others then
    raise exception 'RESULTADO: FALLO, el flujo completo no pudo crear la solicitud: %', sqlerrm;
  end;

  reset role;
  perform set_config('request.jwt.claim.sub', v_m::text, true);
  set local role authenticated;
  v_n := v_n + 1;
  begin
    perform public.responder_solicitud(v_flujo, true);
  exception when others then
    raise exception 'RESULTADO: FALLO, el maestro no pudo aceptar en el flujo completo: %', sqlerrm;
  end;

  reset role;
  perform set_config('request.jwt.claim.sub', v_cliente::text, true);
  set local role authenticated;
  v_n := v_n + 1;
  begin
    perform public.marcar_realizada(v_flujo);
  exception when others then
    raise exception 'RESULTADO: FALLO, el cliente no pudo marcar realizada en el flujo completo: %', sqlerrm;
  end;

  v_ids := v_ids || jsonb_build_object('sFlujo', v_flujo);

  -- 5. Casos: (nombre, quién, tipo, consulta, error esperado)
  --    quién: c cliente · m maestro · o otro cliente · x otro maestro · d admin · a sin sesión
  --    tipo : ok (debe funcionar) · err (debe fallar con ese error) ·
  --           vacio (0 filas) · filas (al menos 1 fila)
  --    Los {sXX} y {cX} se reemplazan por los ids de prueba.
  for r in
    select * from (values
      -- Un tercero no ve ni modifica una solicitud ajena
      ('tercero (cliente) no ve la solicitud', 'o', 'vacio', $q$select 1 from public.solicitudes_servicio where id = {sP}$q$, null),
      ('tercero (maestro) no ve la solicitud', 'x', 'vacio', $q$select 1 from public.solicitudes_servicio where id = {sP}$q$, null),
      ('el cliente ve su solicitud',           'c', 'filas', $q$select 1 from public.solicitudes_servicio where id = {sP}$q$, null),
      ('el maestro ve su solicitud',           'm', 'filas', $q$select 1 from public.solicitudes_servicio where id = {sP}$q$, null),
      ('tercero no actualiza directo',         'o', 'err',   $q$update public.solicitudes_servicio set estado = 'realizada' where id = {sP}$q$, 'permission denied%'),
      ('tercero no borra directo',             'o', 'err',   $q$delete from public.solicitudes_servicio where id = {sP}$q$, 'permission denied%'),
      ('tercero no inserta directo',           'o', 'err',   $q$insert into public.solicitudes_servicio (contacto_id, cliente_id, maestro_id, descripcion, fecha_acordada) values ({c1}, {uc}, {um}, 'x', now())$q$, 'permission denied%'),
      ('el cliente no escribe directo',        'c', 'err',   $q$update public.solicitudes_servicio set estado = 'realizada' where id = {sP}$q$, 'permission denied%'),
      ('el maestro no escribe directo',        'm', 'err',   $q$update public.solicitudes_servicio set estado = 'realizada' where id = {sP}$q$, 'permission denied%'),
      ('tercero (cliente) no responde',        'o', 'err',   $q$select public.responder_solicitud({sP}, true)$q$, 'SOLO_MAESTRO'),
      ('tercero (maestro) no responde',        'x', 'err',   $q$select public.responder_solicitud({sP}, true)$q$, 'SOLO_MAESTRO'),
      ('tercero (cliente) no cancela',         'o', 'err',   $q$select public.cancelar_solicitud({sP})$q$, 'SOLO_CLIENTE'),
      ('tercero (maestro) no cancela',         'x', 'err',   $q$select public.cancelar_solicitud({sP})$q$, 'SOLO_CLIENTE'),
      ('tercero (cliente) no marca realizada', 'o', 'err',   $q$select public.marcar_realizada({sA})$q$, 'NO_PARTICIPANTE'),
      ('tercero (maestro) no marca realizada', 'x', 'err',   $q$select public.marcar_realizada({sA})$q$, 'NO_PARTICIPANTE'),

      -- El maestro no crea; el cliente no acepta
      ('el maestro no crea solicitudes',       'm', 'err',   $q$select public.crear_solicitud({c1}, 'x', now())$q$, 'SOLO_CLIENTE'),
      ('un tercero no crea en contacto ajeno', 'o', 'err',   $q$select public.crear_solicitud({c1}, 'x', now())$q$, 'SOLO_CLIENTE'),
      ('el cliente no acepta',                 'c', 'err',   $q$select public.responder_solicitud({sP}, true)$q$, 'SOLO_MAESTRO'),
      ('el cliente no rechaza',                'c', 'err',   $q$select public.responder_solicitud({sP}, false, 'no')$q$, 'SOLO_MAESTRO'),
      ('el maestro no cancela',                'm', 'err',   $q$select public.cancelar_solicitud({sP})$q$, 'SOLO_CLIENTE'),

      -- Validaciones al crear
      ('descripción vacía',                    'c', 'err',   $q$select public.crear_solicitud({c1}, '   ', now())$q$, 'DESCRIPCION_INVALIDA'),
      ('descripción de 501 caracteres',        'c', 'err',   $q$select public.crear_solicitud({c1}, repeat('a', 501), now())$q$, 'DESCRIPCION_INVALIDA'),
      ('fecha a más de 60 días',               'c', 'err',   $q$select public.crear_solicitud({c1}, 'x', now() + interval '61 days')$q$, 'FECHA_INVALIDA'),
      ('fecha a más de 7 días atrás',          'c', 'err',   $q$select public.crear_solicitud({c1}, 'x', now() - interval '8 days')$q$, 'FECHA_INVALIDA'),
      ('contacto cerrado',                     'c', 'err',   $q$select public.crear_solicitud({c2}, 'x', now())$q$, 'CONTACTO_CERRADO'),
      ('contacto inexistente',                 'c', 'err',   $q$select public.crear_solicitud('00000000-0000-0000-0000-000000000000', 'x', now())$q$, 'SOLO_CLIENTE'),

      -- Responder
      ('motivo de rechazo de 301 caracteres',  'm', 'err',   $q$select public.responder_solicitud({sP3}, false, repeat('m', 301))$q$, 'MOTIVO_INVALIDO'),
      ('el maestro acepta',                    'm', 'ok',    $q$select public.responder_solicitud({sP2}, true)$q$, null),
      ('el maestro rechaza con motivo',        'm', 'ok',    $q$select public.responder_solicitud({sP3}, false, 'No tengo agenda')$q$, null),
      ('no se responde dos veces',             'm', 'err',   $q$select public.responder_solicitud({sP2}, false, 'no')$q$, 'ESTADO_INVALIDO'),
      ('no se responde una ya aceptada',       'm', 'err',   $q$select public.responder_solicitud({sA}, true)$q$, 'ESTADO_INVALIDO'),

      -- Marcar realizada: solo aceptada y desde 2 h después de la fecha
      ('no se marca realizada si está pendiente',  'c', 'err', $q$select public.marcar_realizada({sP})$q$, 'ESTADO_INVALIDO'),
      ('no se marca realizada si fue rechazada',   'c', 'err', $q$select public.marcar_realizada({sRech})$q$, 'ESTADO_INVALIDO'),
      ('no se marca realizada si fue cancelada',   'c', 'err', $q$select public.marcar_realizada({sCan})$q$, 'ESTADO_INVALIDO'),
      ('antes de las 2 h (pasó 1 h)',              'c', 'err', $q$select public.marcar_realizada({sAp})$q$, 'AUN_NO'),
      ('1 segundo antes de las 2 h',               'c', 'err', $q$select public.marcar_realizada({sB2})$q$, 'AUN_NO'),
      ('aceptada con fecha futura',                'c', 'err', $q$select public.marcar_realizada({sA})$q$, 'AUN_NO'),
      ('justo a las 2 h el cliente puede',         'c', 'ok',  $q$select public.marcar_realizada({sB1})$q$, null),
      ('el maestro también puede marcarla',        'm', 'ok',  $q$select public.marcar_realizada({sB3})$q$, null),
      ('no se marca realizada dos veces',          'c', 'err', $q$select public.marcar_realizada({sB1})$q$, 'ESTADO_INVALIDO'),

      -- Cancelar: solo antes de la fecha acordada
      ('no se cancela una aceptada con fecha pasada',  'c', 'err', $q$select public.cancelar_solicitud({sAp})$q$, 'FUERA_DE_PLAZO'),
      ('no se cancela una pendiente con fecha pasada', 'c', 'err', $q$select public.cancelar_solicitud({sPpas})$q$, 'FUERA_DE_PLAZO'),
      ('justo en la fecha ya no se cancela',           'c', 'err', $q$select public.cancelar_solicitud({sC1})$q$, 'FUERA_DE_PLAZO'),
      ('1 segundo antes de la fecha sí se cancela',    'c', 'ok',  $q$select public.cancelar_solicitud({sC2})$q$, null),
      ('una pendiente futura se cancela',              'c', 'ok',  $q$select public.cancelar_solicitud({sP4})$q$, null),
      ('no se cancela dos veces',                      'c', 'err', $q$select public.cancelar_solicitud({sC2})$q$, 'ESTADO_INVALIDO'),
      ('no se cancela una realizada',                  'c', 'err', $q$select public.cancelar_solicitud({sRe})$q$, 'ESTADO_INVALIDO'),
      ('no se cancela una rechazada',                  'c', 'err', $q$select public.cancelar_solicitud({sRech})$q$, 'ESTADO_INVALIDO'),

      -- Reseñas
      ('reseña sin solicitud',                         'c', 'err', $q$insert into public.resenas (contacto_id, calificacion) values ({c1}, 5)$q$, 'RESENA_SIN_SOLICITUD'),
      ('reseña con solicitud pendiente',               'c', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sP}, 5)$q$, 'RESENA_SOLICITUD_NO_REALIZADA'),
      ('reseña con solicitud aceptada',                'c', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sA}, 5)$q$, 'RESENA_SOLICITUD_NO_REALIZADA'),
      ('reseña con solicitud ajena (otro cliente)',    'c', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c3}, {sRe3}, 5)$q$, 'RESENA_SOLICITUD_INVALIDA'),
      ('reseña de su contacto con solicitud ajena',    'c', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sRe3}, 5)$q$, 'RESENA_SOLICITUD_INVALIDA'),
      ('reseña con solicitud de otro contacto propio', 'c', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sX2}, 5)$q$, 'RESENA_SOLICITUD_INVALIDA'),
      ('el maestro no reseña',                         'm', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sRe}, 5)$q$, 'RESENA_SOLO_CLIENTE'),
      ('un tercero no reseña',                         'o', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sRe}, 5)$q$, 'RESENA_SOLICITUD_INVALIDA'),
      ('reseña pasados 31 días',                       'c', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sOld}, 5)$q$, 'RESENA_FUERA_DE_PLAZO'),
      ('reseña a 30 días y 1 segundo',                 'c', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sOld1}, 5)$q$, 'RESENA_FUERA_DE_PLAZO'),
      ('reseña justo a los 30 días',                   'c', 'ok',  $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sEdge}, 3)$q$, null),
      ('reseña con solicitud realizada',               'c', 'ok',  $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sRe}, 5)$q$, null),
      ('segunda reseña de la misma solicitud',         'c', 'err', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sRe}, 5)$q$, 'duplicate key value violates unique constraint%'),
      ('otra solicitud del mismo contacto admite reseña', 'c', 'ok', $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sRe2}, 4)$q$, null),
      ('reseña del flujo completo',                    'c', 'ok',  $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sFlujo}, 5)$q$, null),

      -- Admin: ve todo pero no modifica ni actúa por otros
      ('admin ve una solicitud ajena',                   'd', 'filas', $q$select 1 from public.solicitudes_servicio where id = {sP}$q$, null),
      ('admin no actualiza directo',                     'd', 'err',   $q$update public.solicitudes_servicio set estado = 'realizada' where id = {sP}$q$, 'permission denied%'),
      ('admin no borra directo',                         'd', 'err',   $q$delete from public.solicitudes_servicio where id = {sP}$q$, 'permission denied%'),
      ('admin no inserta directo',                       'd', 'err',   $q$insert into public.solicitudes_servicio (contacto_id, cliente_id, maestro_id, descripcion, fecha_acordada) values ({c1}, {uc}, {um}, 'x', now())$q$, 'permission denied%'),
      ('admin no crea solicitudes en un contacto ajeno', 'd', 'err',   $q$select public.crear_solicitud({c1}, 'x', now())$q$, 'SOLO_CLIENTE'),
      ('admin no responde una solicitud ajena',          'd', 'err',   $q$select public.responder_solicitud({sP}, true)$q$, 'SOLO_MAESTRO'),
      ('admin no cancela una solicitud ajena',           'd', 'err',   $q$select public.cancelar_solicitud({sP})$q$, 'SOLO_CLIENTE'),
      ('admin no marca realizada una solicitud ajena',   'd', 'err',   $q$select public.marcar_realizada({sA})$q$, 'NO_PARTICIPANTE'),
      ('admin no reseña en nombre del cliente',          'd', 'err',   $q$insert into public.resenas (contacto_id, solicitud_id, calificacion) values ({c1}, {sRe}, 5)$q$, 'RESENA_SOLO_CLIENTE'),
      ('admin ve las reseñas',                           'd', 'filas', $q$select 1 from public.resenas where contacto_id = {c1}$q$, null),
      ('un cliente no es admin',                         'c', 'vacio', $q$select 1 where public.es_admin()$q$, null),
      ('un maestro no es admin',                         'm', 'vacio', $q$select 1 where public.es_admin()$q$, null),

      -- Sin sesión
      ('sin sesión no crea',                           'a', 'err', $q$select public.crear_solicitud({c1}, 'x', now())$q$, 'permission denied%'),
      ('sin sesión no responde',                       'a', 'err', $q$select public.responder_solicitud({sP}, true)$q$, 'permission denied%'),
      ('sin sesión no lee',                            'a', 'err', $q$select 1 from public.solicitudes_servicio$q$, 'permission denied%')
    ) as t (nombre, actor, tipo, consulta, esperado)
  loop
    v_sql := r.consulta;
    for k, v in select key, value from jsonb_each_text(v_ids) loop
      v_sql := replace(v_sql, '{' || k || '}', quote_literal(v));
    end loop;

    reset role;
    perform set_config(
      'request.jwt.claim.sub',
      coalesce((case r.actor when 'c' then v_cliente when 'm' then v_m
                             when 'o' then v_otro    when 'x' then v_x
                             when 'd' then v_admin end)::text, ''),
      true
    );
    if r.actor = 'a' then
      set local role anon;
    else
      set local role authenticated;
    end if;

    v_n := v_n + 1;
    begin
      if r.tipo in ('vacio', 'filas') then
        execute 'select count(*) from (' || v_sql || ') q' into v_cant;
        if r.tipo = 'vacio' and v_cant <> 0 then
          v_fallos := v_fallos || E'\n- ' || r.nombre || ': debía ver 0 filas y vio ' || v_cant;
        elsif r.tipo = 'filas' and v_cant = 0 then
          v_fallos := v_fallos || E'\n- ' || r.nombre || ': debía ver la solicitud y no la vio';
        end if;
      else
        execute v_sql;
        if r.tipo = 'err' then
          v_fallos := v_fallos || E'\n- ' || r.nombre || ': no dio error (se esperaba ' || r.esperado || ')';
        end if;
      end if;
    exception when others then
      if r.tipo <> 'err' or sqlerrm not like r.esperado then
        v_fallos := v_fallos || E'\n- ' || r.nombre || ': ' || sqlerrm;
      end if;
    end;
  end loop;

  -- 6. Estado final y auditoría (como dueño de la base)
  reset role;

  v_n := v_n + 1;
  select estado::text into v_estado from public.solicitudes_servicio where id = (v_ids ->> 'sP')::uuid;
  if v_estado is distinct from 'pendiente' then
    v_fallos := v_fallos || E'\n- una solicitud pendiente cambió de estado por intentos ajenos: ' || coalesce(v_estado, 'no existe');
  end if;

  v_n := v_n + 1;
  select estado::text into v_estado from public.solicitudes_servicio where id = (v_ids ->> 'sA')::uuid;
  if v_estado is distinct from 'aceptada' then
    v_fallos := v_fallos || E'\n- una solicitud aceptada cambió de estado por intentos ajenos: ' || coalesce(v_estado, 'no existe');
  end if;

  v_n := v_n + 1;
  select count(*) into v_cant from public.auditoria where objeto = (v_ids ->> 'sP');
  if v_cant <> 0 then
    v_fallos := v_fallos || E'\n- los intentos rechazados dejaron ' || v_cant || ' fila(s) en auditoría';
  end if;

  v_n := v_n + 1;
  select string_agg(accion, ', ' order by accion) into v_acc
    from public.auditoria where objeto = v_flujo::text;
  if v_acc is distinct from 'solicitud_aceptada, solicitud_creada, solicitud_realizada' then
    v_fallos := v_fallos || E'\n- auditoría del flujo completo: ' || coalesce(v_acc, 'sin filas');
  end if;

  v_n := v_n + 1;
  if exists (select 1 from public.auditoria where objeto ilike '%Flujo completo%') then
    v_fallos := v_fallos || E'\n- la auditoría guardó el texto de la descripción';
  end if;

  v_n := v_n + 1;
  select count(*) into v_cant from public.resenas where contacto_id = v_c1;
  if v_cant <> 4 then
    v_fallos := v_fallos || E'\n- el contacto debía acumular 4 reseñas (una por solicitud) y tiene ' || v_cant;
  end if;

  raise exception '%', 'RESULTADO: '
    || case when v_fallos = ''
            then 'OK, todas las reglas se cumplen'
            else 'FALLO, hay reglas que no se cumplen:' || v_fallos end
    || E'\n(' || v_n || ' comprobaciones; se deshace todo)';
end
$$;
--Recordar modificar el docs/pruebas/registro_pruebas.md