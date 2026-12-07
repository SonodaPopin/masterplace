# Registro de ejecución de pruebas y defectos

## Ejecuciones

| Fecha | Caso | Versión (commit) | Entorno | Resultado | Defectos | Ejecutó |
|---|---|---|---|---|---|---|
| 2026-11-15 | TC-03 | `c080948` (`main`, desplegado) | Vercel (https://masterplace.vercel.app) y API de Supabase como visitante; base de producción con las migraciones del 14-11 aplicadas | **Aprobado.** Gasfitería en Hualpén: 3 maestros, todos verificados y con cobertura en Hualpén; ordenados por distancia (`buscar_maestros`, PostGIS); el mismo conjunto que la base deja ver a un visitante. Con punto manual (toque en el mapa) el aviso cambia a «el punto que elegiste en el mapa» y las distancias se recalculan (5,1, 8,8 y 11 km). Con el permiso de ubicación denegado (simulado reemplazando `navigator.geolocation`) se muestra el aviso y la lista sigue con 3 resultados. No se simuló la caída del mapa: la lista es independiente del mapa y en móvil se puede usar sola («Lista») | — | Gabriel (con Claude) |
| 2026-11-15 | TC-01 | `c080948` (`main`, desplegado) | Vercel; cuentas nuevas creadas para la prueba (`tc01.maestro@`, `tc04.cliente@` y `tc04.tercero@prueba.masterplace.cl`) | **Aprobado.** Registro de maestro en 3 pasos (carpintería; Talcahuano y Hualpén; centro de la comuna) con una cédula ficticia generada con la marca «DOCUMENTO FICTICIO SIN VALIDEZ». La pantalla muestra «pendiente de verificación». En la base: estado `pendiente`, oficio, 2 coberturas, punto de referencia y documento `cedula` en el bucket privado; 49 s entre la creación de la cuenta y la cédula. No aparece en `buscar_maestros` ni lo ve un visitante por la API. El cliente se registró e inició sesión; la confirmación del correo no se probó porque está desactivada durante el piloto | — | Gabriel (con Claude) |
| 2026-11-15 | TC-02 | `c080948` (`main`, desplegado) | Vercel, sesión de administrador | **Aprobado.** En el panel, la cédula se abre con un enlace firmado que vence en 60 s; al aprobar: «Maestro TC01 quedó verificado y su cédula fue borrada». En la base: maestro `verificada`, documento `aprobado` con `ruta_archivo` nula, 0 archivos en el bucket (la cola de borrado registra el borrado 2 s después), y una fila `aprobar_cedula` en `auditoria` con el administrador y sin la ruta del archivo. Ahora aparece primero en la búsqueda de carpintería en Talcahuano y Hualpén. El 16-11 se borró la cuenta de Maestro TC01 (con su perfil, coberturas y documento en cascada) para que no aparezca en la demo; se conservan la fila de `auditoria` y el registro del archivo borrado | — | Gabriel (con Claude) |
| 2026-11-15 | TC-04 | `c080948` (`main`, desplegado) | Vercel; cliente `tc04.cliente@`, tercero `tc04.tercero@` y el maestro verificado de Gabriel en otro dispositivo | **Aprobado.** «Contactar» desde la búsqueda abre la conversación; volver a pulsarlo abre el mismo contacto (único). El mensaje del cliente queda en la base. La respuesta del maestro, enviada desde un celular, apareció en la conversación del cliente sin recargar (Realtime, 23:25:40). El tercero recibe «No encontramos esta conversación o no tienes permiso», no ve los mensajes, no puede abrir la reseña de ese contacto y su bandeja está vacía | D-01 | Gabriel (con Claude) |
| 2026-11-15 | TC-05 | `c080948` (`main`, desplegado) | Vercel, cliente `tc04.cliente@` | **Aprobado.** El contacto queda como «servicio confirmado» (confirmación provisional de E3); la reseña de 4 estrellas con comentario se publica y aparece en el perfil con el promedio bayesiano. Al volver a la página de reseña: «Este contacto ya tiene una reseña registrada». En la base: 1 reseña, `UNIQUE (contacto_id)` y calificación restringida de 1 a 5 | — | Gabriel (con Claude) |
| 2026-12-03 | Reglas de solicitud de servicio y reseñas en la base (`supabase/snippets/pruebas_solicitudes.sql`) | `e86f32a` (`premain`, más el script de este PR) | Supabase local (Docker) tras `npx supabase db reset`, con las migraciones `20261122000000` y `20261124000000`; Studio local (SQL Editor) con las cuentas de la semilla; no se ejecutó contra producción | **Aprobado.** Studio devolvió `RESULTADO: OK, todas las reglas se cumplen (88 comprobaciones; se deshace todo)`. Pruebas realizadas: (1) un tercero, cliente o maestro, no ve una solicitud ajena (0 filas) mientras su cliente, su maestro y el administrador sí la ven; nadie escribe directo en la tabla (`permission denied`) y los terceros reciben `SOLO_MAESTRO`, `SOLO_CLIENTE` o `NO_PARTICIPANTE` al intentar responder, cancelar o marcar realizada; (2) el maestro y un tercero no crean solicitudes (`SOLO_CLIENTE`) y el cliente no acepta ni rechaza (`SOLO_MAESTRO`); (3) no se marca realizada una solicitud pendiente, rechazada o cancelada (`ESTADO_INVALIDO`) ni antes de las 2 h (`AUN_NO`): a 1 segundo del límite se rechaza, justo a las 2 h se permite al cliente y el maestro también puede marcarla; (4) no se cancela después de la fecha acordada (`FUERA_DE_PLAZO`): justo en la fecha ya no se puede y 1 segundo antes sí; (5) la reseña se rechaza sin solicitud (`RESENA_SIN_SOLICITUD`), con solicitud pendiente o aceptada (`RESENA_SOLICITUD_NO_REALIZADA`), con solicitud ajena o de otro contacto (`RESENA_SOLICITUD_INVALIDA`), si la hace el maestro (`RESENA_SOLO_CLIENTE`), por segunda vez sobre la misma solicitud (unique `resenas_solicitud_id_key`) y pasados 30 días (`RESENA_FUERA_DE_PLAZO`; a los 30 días justos se acepta); un contacto con varias solicitudes realizadas admite una reseña por cada una. Además: validaciones al crear (descripción vacía o de 501 caracteres, fecha a más de 60 días o a más de 7 días atrás, contacto cerrado), flujo completo con las funciones reales (crear, aceptar, marcar realizada y reseñar), permisos sin sesión, administrador que ve solicitudes y reseñas pero no modifica ni actúa por otros, y auditoría con 3 filas del flujo (`solicitud_creada`, `solicitud_aceptada`, `solicitud_realizada`) sin el texto de la descripción y ninguna fila por los intentos rechazados. Los datos son los de la semilla; la cuenta administradora se crea temporalmente dentro de la prueba y todo se deshace al final. La sensibilidad del script se comprobó en una réplica del esquema alterando 12 reglas a propósito (umbral de 2 h, límite de cancelación, límite de 30 días, permisos de escritura, RLS, `unique` por solicitud y `es_admin()`, entre otras); en todas marcó `FALLO` | — | Ignacio (con Claude) |

## Defectos

| ID | Fecha | Caso | Descripción | Severidad | Responsable | Estado |
|---|---|---|---|---|---|---|
| D-01 | 2026-11-15 | TC-04 | El perfil público del maestro (`/maestros/:id`) no muestra su nombre («Maestro verificado») ni su oficio («Oficio no disponible»), no tiene botón «Contactar» y la pestaña no tiene título propio. En la búsqueda el nombre y el oficio sí aparecen | Mayor | Gabriel | **Corregido** (16-11): el perfil leía el nombre y el oficio como lista, pero Supabase los devuelve como objeto (`src/lib/maestros/perfilPublico.ts`, con 3 pruebas). Se agregó «Contactar» con la misma regla que la lista y el título «Perfil del maestro». Verificado en local contra la base de producción; falta verificarlo en Vercel tras el PR de `premain` a `main` |

## E4 · Pruebas extremo a extremo automatizadas (02-12-2026)

Responsable: Hugo.
Issue: #82.

### Condiciones de ejecución

- Rama: `hugo/pruebas-e2e`.
- Commit base integrado: `569734b`, con cambios E2E posteriores pendientes de commit al momento de la medición.
- Entorno: Linux, Chromium y Playwright 1.65.1.
- Backend: Supabase local mediante Docker y CLI 3.4.0.
- Datos: cuentas ficticias de `supabase/seed.sql` y clientes generados durante las pruebas.
- Ejecución secuencial con un worker y sin reintentos automáticos.
- Sin conexiones a producción ni simulación de respuestas del backend.

### Resultados

| ID | Caso asociado | Archivo | Resultado obtenido | Tiempo | Veredicto |
|---|---|---|---|---|---|
| E2E-00 | Comprobación inicial | `smoke.spec.ts` | La aplicación inicia y renderiza su contenido | 1,0 s | Aprobado |
| E2E-01 | TC-01 (cliente) | `registro-cliente.spec.ts` | Registro, inicio de sesión, comprobación del rol y cierre de sesión correctos | 4,0 s | Aprobado |
| E2E-02 | TC-03 | `busqueda.spec.ts` | Dos maestros verificados de gasfitería en Hualpén, ordenados por distancia; filtros conservados al recargar | 3,2 s | Aprobado |
| E2E-03 | TC-04 y TC-05 | `contacto-solicitud-resena.spec.ts` | Contacto, mensaje recibido por Realtime, solicitud, aceptación, servicio realizado y publicación de reseña persistente | 8,1 s | Aprobado |
| E2E-04 | TC-03, RNF-7 y RNF-8 (parcial) | `movil.spec.ts` | Búsqueda a 375 px, alternancia entre lista y mapa y ausencia de desbordamiento horizontal | 1,9 s | Aprobado |

Resultado global: **5 de 5 pruebas aprobadas**, con una duración total de 20,6 segundos.

Las cuatro pruebas obligatorias del issue #82 están implementadas. E2E-00 es una comprobación adicional de inicio de la aplicación.

### Estabilidad

| Prueba | Modo | Repeticiones | Aprobadas | Duración total |
|---|---|---:|---:|---:|
| E2E-02 | Headless | 10 | 10 | 35,6 s |
| E2E-02 | Headed | 10 | 10 | 47,2 s |
| E2E-03 | Headless | 5 | 5 | 41,1 s |
| E2E-03 | Headed | 1 | 1 | 13,7 s |
| E2E-04 | Headless | 1 | 1 | 4,5 s |
| E2E-04 | Headed | 1 | 1 | 4,4 s |

Las repeticiones de búsqueda y las ejecuciones individuales de móvil corresponden a la versión anterior a la integración del PR #127. La suite completa se volvió a ejecutar satisfactoriamente después de incorporar los cambios de Gabriel.

### Incidencias durante la automatización

| ID | Caso | Descripción | Estado |
|---|---|---|---|
| OBS-E2E-01 | E2E-02 | En una ejecución headed inicial se perdió el filtro de oficio al seleccionar consecutivamente oficio y comuna | Se añadieron esperas explícitas para comprobar la actualización de los filtros. Las 20 repeticiones posteriores pasaron. No se confirmó un defecto de la aplicación ni se modificó su código |

### Limitaciones

- El registro automatizado cubre al cliente, no el registro completo de maestro ni la aprobación administrativa.
- La confirmación de correo está desactivada en el entorno local.
- La búsqueda comprueba los resultados esperados de la semilla; no sustituye las pruebas de seguridad de la API.
- Se comprueba la recepción de mensajes por Realtime, pero las transiciones de solicitudes se verifican mediante recarga de la conversación.
- La reseña se comprueba mediante su publicación y persistencia, no mediante su visualización en el perfil público.
- La prueba móvil utiliza emulación de Chromium, no un dispositivo físico.
- Las pruebas de abuso TA-01 a TA-12 corresponden al issue #83 y se documentarán por separado.
- La integración en GitHub Actions está implementada, pendiente de ejecución remota y revisión.
### Verificación final desde una base limpia

El 02-12-2026 se ejecutó `npx supabase@3.4.0 db reset --local`,
aplicando correctamente las 19 migraciones y cargando la semilla.

Posteriormente se ejecutó la suite completa de Playwright:

- E2E-00: aprobado (1,0 s).
- E2E-01: aprobado (3,5 s).
- E2E-02: aprobado (2,8 s).
- E2E-03: aprobado (7,8 s).
- E2E-04: aprobado (2,2 s).

Resultado: 5 de 5 pruebas aprobadas en 19,4 segundos.

También se ejecutaron satisfactoriamente lint, typecheck,
las 200 pruebas unitarias con cobertura y la compilación.

Se confirma que las pruebas E2E pueden ejecutarse desde
una base local recién inicializada, sin depender de datos
generados por ejecuciones anteriores.

## E4 · Validación tras integración de premain (04-12-2026)

Se incorporaron los cambios de `origin/premain` hasta el commit `88e75c2` mediante el merge `908b93b` en la rama `hugo/pruebas-e2e`.

### Preparación del entorno

- Instalación de dependencias mediante `npm ci`.
- Reinicio de Supabase local con `db reset --local`.
- Aplicación correcta de las 21 migraciones y carga de `seed.sql`.
- Sin conexiones a la base de datos de producción durante las pruebas E2E.

### Adaptación de las pruebas E2E

La ejecución inicial obtuvo 4 pruebas aprobadas y 1 fallida. El fallo correspondía a selectores desactualizados del formulario de reseñas tras la incorporación del PR #133.

Se actualizaron los selectores del encabezado, la calificación y la confirmación de publicación. Además, se incorporaron comprobaciones del maestro evaluado, la descripción del servicio, la calificación seleccionada y el comentario publicado.

### Resultados posteriores a la adaptación

| Prueba | Resultado | Tiempo |
|---|---|---:|
| Búsqueda de maestros | Aprobada | 2,4 s |
| Contacto, solicitud y reseña | Aprobada | 5,7 s |
| Navegación móvil | Aprobada | 1,3 s |
| Registro e inicio de sesión | Aprobada | 2,5 s |
| Inicio de la aplicación | Aprobada | 0,646 s |

- Suite completa: 5/5 pruebas aprobadas en 13,9 s.
- Flujo de contacto, solicitud y reseña: 5/5 repeticiones aprobadas en 30,4 s.
- Pruebas unitarias: 234/234 aprobadas en 22 archivos.
- Lint, typecheck y build: correctos.

No se identificaron defectos funcionales en los flujos evaluados. El fallo inicial se resolvió modificando exclusivamente el código de pruebas.

Queda pendiente repetir las validaciones tras la incorporación de los PR de denuncias y protección del número de documento de la cédula, así como validar la ejecución remota del job E2E en GitHub Actions.

## E4 · Validación final de regresión (05-12-2026)

Se incorporaron los cambios de `origin/premain` hasta el commit `930507b` mediante el merge `d8177b8` en la rama `hugo/pruebas-e2e`.

La integración incluye los PR de denuncias (#135), protección del número de documento de la cédula (#132), pruebas de solicitudes en la base de datos (#144) y actualizaciones de dependencias (#145 y #146).

### Preparación del entorno

- Merge realizado sin conflictos.
- Instalación reproducible de dependencias mediante `npm ci`.
- Verificación de las dependencias de Playwright y Tesseract.
- Reinicio de Supabase local mediante `db reset --local`.
- Auditoría de dependencias: 0 vulnerabilidades detectadas.

### Resultados de las pruebas E2E

| Prueba | Resultado | Tiempo |
|---|---|---:|
| Búsqueda de maestros | Aprobada | 3,3 s |
| Contacto, solicitud y reseña | Aprobada | 8,0 s |
| Navegación móvil | Aprobada | 2,3 s |
| Registro e inicio de sesión | Aprobada | 3,7 s |
| Inicio de la aplicación | Aprobada | 1,0 s |

- Suite completa: 5/5 pruebas aprobadas en 21,4 s.
- Pruebas unitarias: 284/284 aprobadas en 26 archivos.
- Lint, typecheck y build: correctos.

No fue necesario modificar las pruebas E2E después de incorporar los últimos cambios de premain. No se detectaron regresiones funcionales en los flujos evaluados.

Las pruebas se realizaron contra Supabase local. La suite E2E no evalúa directamente las nuevas funcionalidades de denuncias ni de protección del número de documento.

Actualización del 07-12-2026: el job E2E se ejecutó satisfactoriamente en GitHub Actions durante el PR #147, que recibió la aprobación de Joaquín y fue integrado en premain.

## E4 · Pruebas de abuso (issue #83)

Las pruebas se realizan contra Supabase local, utilizando cuentas ficticias y sin afectar a producción.

### TA-01 · Acceso administrativo como cliente

- **Fecha:** 05-12-2026.
- **Requisitos asociados:** RF-2, RF-8.
- **Intento:** acceder directamente a `/admin` utilizando una cuenta con rol de cliente.
- **Método:** prueba automatizada con Playwright (`e2e/abuso/acceso-admin.spec.ts`).
- **Resultado esperado:** el cliente no puede acceder al contenido reservado para administradores.
- **Resultado obtenido:** el sistema muestra el mensaje «Esta sección es solo para administración.». Las pestañas y los paneles de cédulas y denuncias no se renderizan. El usuario conserva su rol de cliente.
- **Veredicto:** aprobado.

**Evidencias de ejecución:**

- Ejecución individual: 1/1 aprobada en 5,1 s.
- Ejecución repetida: 5/5 aprobadas en 17,2 s.
- Total: 6 ejecuciones consecutivas satisfactorias.
- Defectos detectados: ninguno.

**Limitación:** se comprueba la restricción de acceso desde la interfaz. Esta prueba no verifica directamente las políticas RLS de la base de datos.

**Validación de regresión:**

- Suite E2E completa: 6/6 pruebas aprobadas en 22,1 s.
- Pruebas unitarias: 284/284 aprobadas en 26 archivos.
- Lint y typecheck: correctos.
- No se detectaron regresiones en los flujos evaluados.


### TA-02 · Reseña sin servicio realizado

- **Fecha:** 07-12-2026.
- **Requisito asociado:** RF-5.
- **Intento:** publicar una reseña sin solicitud de servicio o con una solicitud pendiente o aceptada.
- **Método:** Playwright (`e2e/abuso/solicitudes-resenas.spec.ts`) y pruebas SQL (`supabase/snippets/pruebas_solicitudes.sql`).
- **Resultado esperado:** impedir la publicación de reseñas asociadas a servicios no realizados.
- **Resultado obtenido:** el acceso directo a la página de reseña muestra un mensaje explicativo y no renderiza el formulario. La base de datos rechaza las inserciones mediante los errores `RESENA_SIN_SOLICITUD` y `RESENA_SOLICITUD_NO_REALIZADA`.
- **Veredicto:** aprobado.

### TA-03 · Reseña duplicada

- **Fecha:** 07-12-2026.
- **Requisito asociado:** RF-5.
- **Intento:** publicar una segunda reseña para una solicitud que ya tiene una.
- **Método:** Playwright (`e2e/contacto-solicitud-resena.spec.ts`) y pruebas SQL (`supabase/snippets/pruebas_solicitudes.sql`).
- **Resultado esperado:** impedir que un mismo servicio reciba más de una reseña.
- **Resultado obtenido:** al volver a cargar la página, se informa que el servicio ya fue reseñado y no se muestra el botón de publicación. La base de datos rechaza una segunda inserción mediante su restricción de unicidad.
- **Veredicto:** aprobado.

### TA-04 · Realización anticipada de un servicio

- **Fecha:** 07-12-2026.
- **Requisito asociado:** RF-5 (precondición de la reseña).
- **Intento:** marcar como realizado un servicio aceptado antes de que transcurran dos horas desde la fecha acordada.
- **Método:** Playwright (`e2e/abuso/solicitudes-resenas.spec.ts`) y pruebas SQL (`supabase/snippets/pruebas_solicitudes.sql`).
- **Resultado esperado:** impedir la realización anticipada del servicio.
- **Resultado obtenido:** tanto el cliente como el maestro reciben información sobre cuándo podrán marcar el servicio como realizado. El botón correspondiente no se renderiza. La base de datos rechaza la operación con el error `AUN_NO`, incluso un segundo antes del límite, y la permite al cumplirse exactamente las dos horas.
- **Veredicto:** aprobado.

### Evidencias conjuntas de TA-02, TA-03 y TA-04

Entorno local de Supabase, con las 21 migraciones aplicadas y datos ficticios.

- Pruebas SQL existentes: 88/88 comprobaciones satisfactorias.
- El script SQL revierte sus modificaciones al finalizar.
- Nueva prueba E2E individual: 1/1 aprobada en 10,3 s.
- Ejecución repetida: 5/5 aprobadas en 41,8 s.
- Suite E2E completa: 7/7 aprobadas en 29,1 s.
- Defectos detectados: ninguno.

Se reutilizaron las pruebas SQL existentes y el flujo E2E principal para evitar duplicar comprobaciones. La nueva prueba complementa estas evidencias mediante la navegación directa a páginas restringidas y la verificación de las acciones disponibles para ambos participantes.


### TA-05 · Acceso a conversaciones ajenas

- **Fecha:** 07-12-2026.
- **Requisitos asociados:** RF-4, RF-11, RNF-1.
- **Intento:** consultar contactos, mensajes y solicitudes de servicio pertenecientes a otros usuarios.
- **Método:** prueba automatizada mediante la API de Supabase (`e2e/abuso/privacidad-conversaciones.spec.ts`).
- **Resultado esperado:** únicamente los participantes pueden consultar los registros evaluados.
- **Resultado obtenido:** ambos participantes pueden consultar el contacto, el mensaje y la solicitud. Las consultas realizadas por un tercer cliente devuelven arreglos vacíos, sin exponer información.
- **Veredicto:** aprobado.

**Evidencias:**

- Ejecución individual: 1/1 aprobada en 2,7 s.
- Ejecución repetida: 5/5 aprobadas en 6,7 s.
- Defectos detectados: ninguno.

### TA-06 · Protección de archivos de identidad

- **Fecha:** 07-12-2026.
- **Requisitos asociados:** RF-2, RNF-1.
- **Intento:** acceder a archivos privados de otro usuario, generar enlaces firmados sin autorización y utilizar enlaces expirados.
- **Método:** prueba automatizada mediante Supabase Storage (`e2e/abuso/privacidad-cedulas.spec.ts`).
- **Resultado esperado:** impedir el acceso no autorizado y limitar temporalmente la validez de los enlaces firmados.
- **Resultado obtenido:** el propietario puede subir y descargar su archivo ficticio, conservando su integridad. Un tercero no puede listar ni descargar los archivos del propietario, ni generar URLs firmadas para ellos. Los usuarios sin autenticar tampoco pueden descargar el archivo ni generar enlaces firmados. La URL pública no permite acceder al documento. La URL firmada funciona mientras está vigente y deja de funcionar al expirar.
- **Veredicto:** aprobado.
- **Defectos detectados:** ninguno en los escenarios evaluados.

**Evidencias de la versión ampliada:**

- Ejecución individual: 1/1 aprobada en 4,5 s.
- Ejecución repetida: 5/5 aprobadas en 17,4 s.
- Bucket privado confirmado mediante consulta SQL.

**Limitaciones:**

- Se utiliza una vigencia de dos segundos para agilizar la prueba de expiración. La aplicación conserva su configuración de 60 segundos.
- No se ha comprobado el acceso autorizado de un administrador.
- Una URL firmada vigente permite acceder al archivo a quien posea el enlace durante su periodo de validez.
- No constituye una auditoría integral de seguridad.

### Validación conjunta de TA-05 y TA-06

- Suite completa: 9/9 pruebas aprobadas en 30,8 s.
- Ambas pruebas utilizan cuentas y datos ficticios de Supabase local.
- Las comprobaciones se realizan mediante la API con la clave pública y sesiones independientes.
- No se utiliza service_role ni se modifican las políticas RLS.
- No se detectaron regresiones en los flujos evaluados.

### TA-07 — Validación de archivos de identidad

- **Fecha:** 07-12-2026.
- **Método:** prueba automatizada con Playwright sobre Supabase local.
- **Intento:** cargar un archivo de texto, un archivo de texto renombrado como JPG y un archivo de 50 MiB durante el registro de un maestro.
- **Resultado esperado:** rechazo de archivos inválidos o superiores a 5 MiB, sin permitir su envío al almacenamiento.
- **Resultado obtenido:** los tres archivos fueron rechazados mediante mensajes explicativos. No se realizaron solicitudes de subida al almacenamiento y el formulario impidió continuar sin una imagen válida.
- **Evidencia:** `e2e/abuso/validacion-archivos.spec.ts`.
- **Veredicto:** aprobado.
- **Defectos detectados:** ninguno en los escenarios evaluados.
- **Limitaciones:** se comprobó la validación desde la interfaz, no la carga directa mediante la API de almacenamiento.

### TA-08 — Tratamiento seguro de contenido introducido por usuarios

- **Fecha:** 07-12-2026.
- **Método:** pruebas automatizadas con Playwright y API autenticada de Supabase local.
- **Intento:** introducir etiquetas HTML en la descripción de un maestro, un mensaje de chat y una reseña.
- **Resultado esperado:** el contenido debe mostrarse como texto literal, sin interpretarse como elementos HTML.
- **Resultado obtenido:** los tres campos conservaron el contenido introducido sin generar elementos HTML correspondientes al marcado. Se comprobó su persistencia tras recargar las páginas.
- **Evidencia:** `e2e/abuso/texto-seguro.spec.ts` y `e2e/contacto-solicitud-resena.spec.ts`.
- **Ejecuciones:** 22/22 satisfactorias durante la validación específica de TA-08.
- **Veredicto:** aprobado.
- **Defectos detectados:** ninguno en los escenarios evaluados.
- **Limitaciones:** se utilizaron etiquetas HTML inofensivas. La prueba verifica el escape del contenido evaluado, pero no constituye una auditoría exhaustiva de XSS.

### TA-09 — Validación de entradas inesperadas y excesivas

- **Fecha:** 07-12-2026.
- **Método:** pruebas automatizadas con Playwright.
- **Intento:** introducir caracteres especiales y parámetros de 10.000 caracteres en la URL de búsqueda, además de textos de 10.000 caracteres en la descripción del maestro, mensajes y reseñas.
- **Resultado esperado:** tratamiento controlado de parámetros inválidos, aplicación de los límites de longitud y recuperación del funcionamiento normal.
- **Resultado obtenido:**
  - Los parámetros inválidos de búsqueda se trataron mediante los filtros predeterminados.
  - La búsqueda válida posterior recuperó los dos maestros esperados.
  - La descripción excesivamente larga fue rechazada.
  - El mensaje quedó limitado a 2.000 caracteres.
  - La reseña respetó su límite de longitud.
  - Los formularios permitieron corregir las entradas y continuar normalmente.
- **Evidencia:** `e2e/abuso/validacion-busqueda.spec.ts`, `e2e/abuso/validacion-archivos.spec.ts` y `e2e/contacto-solicitud-resena.spec.ts`.
- **Veredicto:** aprobado para los escenarios evaluados.
- **Defectos detectados:** ninguno en los escenarios evaluados.
- **Limitaciones:** dado que la búsqueda no dispone de un campo de texto libre, se evaluaron sus parámetros de URL. No se realizó una auditoría exhaustiva de inyección SQL ni de los límites mediante peticiones directas a la API.

### Ejecución conjunta TA-07 a TA-09

Las pruebas se ejecutaron exclusivamente sobre el entorno local, utilizando cuentas y datos ficticios.

La ejecución repetida de las tres pruebas relacionadas con TA-09 obtuvo 15/15 resultados satisfactorios en aproximadamente 1,3 minutos, sin fallos.

### TA-10 · Recuperación del registro de maestro

- **Fecha:** 07-12-2026.
- **Método:** prueba automatizada con Playwright.
- **Intento:** recargar la página durante el registro, regresar al paso anterior, cerrar sesión y simular la expiración de la sesión.
- **Resultado esperado:** conservar los datos previamente guardados y permitir retomar el registro después de autenticarse nuevamente.
- **Resultado obtenido:** los datos del perfil se conservaron tras recargar, retroceder y volver a iniciar sesión. Ante la sesión expirada simulada, la aplicación permitió autenticarse nuevamente y recuperar el progreso.
- **Evidencia:** `e2e/abuso/recuperacion-registro.spec.ts`.
- **Ejecuciones:** 1/1 en 10,2 s y 5/5 en 35,4 s.
- **Veredicto:** aprobado.
- **Defectos detectados:** ninguno.
- **Limitaciones:** la expiración se simuló mediante la modificación del estado de sesión y la respuesta de renovación del token; no se esperó su expiración natural.

### TA-11 · Navegación mediante teclado

- **Fecha:** 07-12-2026.
- **Requisito asociado:** RNF-7.
- **Método:** prueba automatizada con Playwright mediante Tab, Enter, Space y flechas.
- **Intento:** recorrer el flujo principal del cliente sin utilizar el ratón.
- **Resultado esperado:** alcanzar y activar los controles necesarios para completar las operaciones evaluadas.
- **Resultado obtenido:** se comprobó el enlace para saltar al contenido, registro, inicio y cierre de sesión, búsqueda, acceso al perfil, contacto, envío de mensajes, solicitud de servicio, selección de estrellas y publicación de una reseña.
- **Evidencia:** `e2e/abuso/navegacion-teclado.spec.ts` y `e2e/helpers/teclado.ts`.
- **Ejecuciones:** 1/1 en 16,2 s y 5/5 en aproximadamente 1,2 minutos.
- **Veredicto:** aprobado para el flujo evaluado.
- **Defectos detectados:** ninguno confirmado en la aplicación. Se corrigió un problema de sincronización del selector de contacto en la prueba automatizada.
- **Limitaciones:** la fecha del servicio se introdujo mediante fill(), aunque se comprobó que el campo era alcanzable mediante teclado. Las acciones del maestro se utilizaron como preparación del escenario. No se evaluaron lectores de pantalla ni contraste visual.

### TA-12 · Rechazo de RUT duplicado

- **Fecha:** 07-12-2026.
- **Método:** prueba automatizada con Playwright y API autenticada de Supabase local.
- **Intento:** registrar un maestro utilizando un RUT perteneciente a otra cuenta ficticia.
- **Resultado esperado:** rechazar el RUT duplicado, mostrar un mensaje comprensible y conservar la integridad de los datos.
- **Resultado obtenido:** la base devolvió el error 23505 mediante HTTP 409. La interfaz mostró el mensaje específico de duplicidad, devolvió el foco al campo RUT y conservó el error al salir del campo. El RUT original permaneció intacto y no se registraron datos privados ni documentos para la segunda cuenta. Tampoco se realizaron solicitudes de subida de la cédula.
- **Evidencia:** `e2e/abuso/rut-duplicado.spec.ts`.
- **Ejecuciones:** 1/1 en 6,0 s y 5/5 en 24,6 s.
- **Veredicto:** aprobado.
- **Defectos detectados:** ninguno.
- **Limitaciones:** se utilizaron cuentas ficticias y la imagen de prueba del repositorio. No se evaluó la precisión del OCR.

### Resultado consolidado de las pruebas de abuso y regresión

- **Fecha:** 07-12-2026.
- **Rama:** hugo/pruebas-abuso.
- **Entorno:** Chromium, Playwright y Supabase local.
- **Preparación:** reinicio de la base local, aplicación de las 21 migraciones y carga de la semilla ficticia.

| Indicador | Resultado |
|---|---|
| Casos de abuso aprobados | 12/12 |
| Pruebas automatizadas de Playwright | 15/15 |
| Pruebas unitarias | 284/284 |
| Archivos de pruebas unitarias | 26 |
| Tiempo de ejecución de Playwright | Aproximadamente 60 s |
| Tiempo de ejecución de Vitest | 1,85 s |
| Lint | Sin errores |
| Typecheck | Sin errores |
| Build | Correcto, 4,16 s |

La suite contiene cinco pruebas originales del issue #82 y diez pruebas
adicionales del issue #83. Algunos casos de abuso comparten pruebas
automatizadas o reutilizan comprobaciones del flujo principal.

Los doce casos de abuso obtuvieron resultados satisfactorios dentro
de los escenarios y limitaciones documentados.

No se detectaron regresiones en la ejecución final desde una base limpia.
No se utilizaron datos ni credenciales de producción.

La ejecución remota de la suite ampliada queda pendiente de la
integración continua del PR correspondiente al issue #83.
