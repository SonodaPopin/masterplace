-- =====================================================================
-- MasterPlace · Quitar las reseñas de demostración de seed_resenas.sql
--
-- Borra solo lo que creó ese archivo: los contactos con id de
-- demostración. Sus solicitudes y reseñas (y las denuncias de esas
-- reseñas) se borran en cascada. No toca ninguna otra fila.
-- =====================================================================

delete from public.contactos
 where id in (select md5('masterplace-demo:contacto:' || n)::uuid from generate_series(1, 35) as n);
