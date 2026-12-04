-- =====================================================================
-- Contacto nuevo «abierto» y solo con maestros vigentes · corrección
-- Migración DE CAMBIO: se aplica el día del congelamiento, justo después
-- de 20261124000000_resena_exige_solicitud.sql.
--
-- Por qué: 20261124 redefinió crear_o_reutilizar_contacto() a partir de la
-- versión de 20261114180000 y perdió la condición de vigencia que agregó
-- 20261123020000_vigencia_identidad.sql (identidad_vence_en > now()).
-- Como la función es SECURITY DEFINER, la política RLS de contactos no la
-- suple: un cliente podía contactar a un maestro con la identidad vencida.
--
-- Esta versión es la de 20261123020000 con un único cambio: el contacto
-- nuevo nace 'abierto' (como pide 20261124). Permisos y comentario se
-- conservan (create or replace no los modifica).
-- =====================================================================

create or replace function public.crear_o_reutilizar_contacto(p_maestro_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cliente_id uuid := auth.uid();
  v_contacto_id uuid;
  v_maestro_id uuid;
begin
  if v_cliente_id is null then
    raise exception using message = 'USUARIO_NO_AUTENTICADO', errcode = '28000';
  end if;

  if not exists (
    select 1
    from public.perfiles p
    where p.id = v_cliente_id
      and p.rol = 'cliente'::public.rol_usuario
  ) then
    raise exception using message = 'SOLO_CLIENTE', errcode = '42501';
  end if;

  select m.id
  into v_maestro_id
  from public.maestros m
  where m.id = p_maestro_id
    and m.estado_identidad = 'verificada'::public.estado_identidad
    and m.identidad_vence_en > now()
    and m.disponible = true
  for share;

  if v_maestro_id is null then
    raise exception using message = 'MAESTRO_NO_CONTACTABLE', errcode = 'P0001';
  end if;

  insert into public.contactos as contacto (cliente_id, maestro_id, estado)
  values (v_cliente_id, v_maestro_id, 'abierto'::public.estado_contacto)
  on conflict (cliente_id, maestro_id)
    where estado in (
      'abierto'::public.estado_contacto,
      'servicio_confirmado'::public.estado_contacto
    )
  do update set creado_en = contacto.creado_en
  returning contacto.id into v_contacto_id;

  return v_contacto_id;
end;
$$;
