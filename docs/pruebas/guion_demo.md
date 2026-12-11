# Guion de la demostración en vivo (E3, 3 minutos)

Responsable: Joaquín (conduce) y Pedro (narra). Ensayarlo al menos dos veces cronometrado.

## Preparación (antes de entrar a la sala)

- [ ] Pestaña 1: cuenta de cliente con la sesión iniciada. Pestaña 2: cuenta de maestro. Pestaña 3: administrador.
- [ ] Un maestro ficticio "pendiente" listo para aprobar, con una cédula marcada "DOCUMENTO FICTICIO SIN VALIDEZ".
- [ ] Comprobar que el proyecto Supabase no esté pausado y que la URL de Vercel cargue.
- [ ] Plan B listo (ver [Plan B](#plan-b-si-falla-internet-supabase-o-vercel)): Supabase local levantado y sesiones
  locales abiertas.

## Pasos

| # | Acción | Qué se dice | Requisito |
|---|---|---|---|
| 1 | Administrador abre el panel y aprueba al maestro pendiente | "La identidad la revisa una persona; al aprobar, la cédula se borra" | RF-2, RF-8 |
| 2 | Cliente busca "Gasfitería" en Hualpén con un punto manual | "Solo aparecen maestros verificados con cobertura en esa comuna, ordenados por distancia (CI-1)" | RF-3 |
| 3 | Cliente abre el perfil y pulsa Contactar | — | RF-4 |
| 4 | Cliente y maestro se escriben; el mensaje aparece sin recargar | "Un tercero no puede leer esta conversación; lo probamos en TNF-01" | RF-11 |
| 5 | Cliente confirma el servicio y deja una reseña | "Una reseña por contacto; el orden usa el promedio bayesiano (CI-2)" | RF-5 |

## Plan B (si falla internet, Supabase o Vercel)

Responsable: Joaquín (#89). La demo sigue en el computador de la defensa con el entorno local, que no depende de
internet ni de los servicios en la nube. Se cambia al plan B si en la comprobación previa la URL de Vercel no carga o
Supabase no responde, o si internet falla durante la demo.

### Preparación (el día anterior, con internet)

1. En el computador de la defensa: Node.js 22, Docker Desktop en funcionamiento y el repositorio en `premain` con
   `npm ci` hecho.
2. Levantar Supabase local y cargar las migraciones y la semilla. La primera vez descarga las imágenes de Docker, por
   eso se hace con internet:

   ```bash
   npx supabase@3.4.0 start
   npx supabase@3.4.0 db reset --local
   ```

3. Crear `.env.demo` (ignorado por git, igual que `.env.local`) con la clave pública que muestra
   `npx supabase@3.4.0 status -o env` (`PUBLISHABLE_KEY` o, si no aparece, `ANON_KEY`):

   ```dotenv
   VITE_SUPABASE_URL=http://127.0.0.1:54321
   VITE_SUPABASE_ANON_KEY=<clave pública local>
   ```

4. Dar el rol de administrador a una cuenta de la semilla, en Supabase Studio local (<http://127.0.0.1:54323>) →
   SQL Editor:

   ```sql
   update public.perfiles set rol = 'admin'
   where id = (select id from auth.users where email = 'cliente20@masterplace.test');
   ```

5. Iniciar sesión como uno de los tres maestros pendientes de la semilla y subir una cédula marcada «DOCUMENTO
   FICTICIO SIN VALIDEZ», para que el paso 1 tenga qué aprobar (la semilla no trae archivos de cédula). Las
   contraseñas de las cuentas de la semilla están en el encabezado de `supabase/seed.sql`.
6. Ensayar el guion completo en local con el wifi apagado. Sin internet el mapa no carga las teselas de
   OpenStreetMap; la lista de resultados y el resto del flujo funcionan.
7. Video de contingencia del flujo completo. Solo se usa si la profesora lo autoriza.

### El día de la defensa (antes de entrar)

```bash
npx supabase@3.4.0 start
npm run dev -- --mode demo
```

- No correr `db reset`: borraría la cédula subida en el paso 5.
- Abrir <http://localhost:5173> con una sesión por cuenta (cliente, maestro y administrador), cada una en un
  navegador o perfil distinto, porque la sesión se guarda por navegador. En el plan B el maestro va en el mismo
  computador: el celular no llega a `localhost`.
