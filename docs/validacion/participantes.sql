-- MasterPlace · Crear los enlaces de la validación con usuarios (plan_validacion.md, sección 3).
-- Requiere la migración 20261114000000_validacion_usuarios.sql. Ejecutar en el SQL Editor de Supabase.
--
-- Primera validación (E3, 14 y 15-11): P1 a P5 maestros, P6 a P10 clientes (plan_validacion.md, sección 2).
-- Segunda validación (E4, 09-12): P11 a P15 maestros, P16 a P20 clientes. Códigos nuevos para no mezclar las rondas:
-- los enlaces de E3 ya están respondidos. Los maestros de E4 se registran con su RUT y su cédula reales.
-- P90 a P97: enlaces del equipo para probar de punta a punta (uno por integrante: cada enlace guarda su avance y
-- usa su propio correo de prueba, así que no se comparte). P90 y P92–P94 maestro; P91 y P95–P97 cliente.
-- NO se cuentan en el análisis (resultados.sql excluye desde P90).
-- Idempotente: si un código ya existe, conserva su enlace.

insert into public.validacion_participantes (token, codigo, perfil)
select encode(extensions.gen_random_bytes(12), 'hex'), c.codigo, c.perfil
  from (values
    ('P1', 'maestro'), ('P2', 'maestro'), ('P3', 'maestro'), ('P4', 'maestro'), ('P5', 'maestro'),
    ('P6', 'cliente'), ('P7', 'cliente'), ('P8', 'cliente'), ('P9', 'cliente'), ('P10', 'cliente'),
    ('P11', 'maestro'), ('P12', 'maestro'), ('P13', 'maestro'), ('P14', 'maestro'), ('P15', 'maestro'),
    ('P16', 'cliente'), ('P17', 'cliente'), ('P18', 'cliente'), ('P19', 'cliente'), ('P20', 'cliente'),
    ('P90', 'maestro'), ('P91', 'cliente'),
    ('P92', 'maestro'), ('P93', 'maestro'), ('P94', 'maestro'),
    ('P95', 'cliente'), ('P96', 'cliente'), ('P97', 'cliente')
  ) as c(codigo, perfil)
on conflict (codigo) do nothing;

-- Enlaces para enviar por WhatsApp (uno por persona). En E4 se envían solo P11 a P20.
select codigo,
       perfil,
       'https://masterplace.vercel.app/prueba/' || token as enlace,
       lower(codigo) || '@prueba.masterplace.cl' as correo_de_prueba
  from public.validacion_participantes
 order by length(codigo), codigo;

-- Limpieza después de que el equipo pruebe (antes de enviar los enlaces reales):
-- 1. Respuestas de los enlaces del equipo (P90 en adelante):
-- delete from public.validacion_respuestas
--  where token in (select token from public.validacion_participantes where substring(codigo from 2)::int >= 90);
-- 2. Cuentas que el equipo creó con sus correos de prueba (borra en cascada perfil, maestro, cédula y contactos):
-- delete from auth.users where email ~ '^p9[0-9]@prueba\.masterplace\.cl$';
--    Ojo: si un maestro subió su cédula, el archivo queda en el bucket «cedulas»; bórrelo desde Storage.
--
-- Cierre de la segunda validación (E4), después de exportar los resultados. Lo promete el consentimiento del maestro:
-- se borran sus respuestas, su cuenta de prueba, su RUT y su cédula.
-- 3. Fotos de cédula que sigan en Storage (las no aprobadas): bucket «cedulas», carpetas de las cuentas de abajo.
-- 4. Cuentas de los participantes de E4. `auditoria.actor_id` y `mensajes.emisor_id` referencian `perfiles` sin
--    «on delete», así que antes se suelta la auditoría y se borran sus contactos (en cascada: mensajes, solicitudes y
--    reseñas). Después, borrar la cuenta borra en cascada perfil, maestro, RUT (maestros_privado) y cédula.
-- update public.auditoria set actor_id = null
--  where actor_id in (select id from auth.users where email ~ '^p(1[1-9]|20)@prueba\.masterplace\.cl$');
-- delete from public.contactos
--  where cliente_id in (select id from auth.users where email ~ '^p(1[1-9]|20)@prueba\.masterplace\.cl$')
--     or maestro_id in (select id from auth.users where email ~ '^p(1[1-9]|20)@prueba\.masterplace\.cl$');
-- delete from auth.users where email ~ '^p(1[1-9]|20)@prueba\.masterplace\.cl$';
-- 5. Respuestas de E4 (antes, exportar el análisis):
-- delete from public.validacion_respuestas
--  where token in (select token from public.validacion_participantes where substring(codigo from 2)::int between 11 and 20);
