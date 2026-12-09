# Mediciones de requisitos no funcionales

R3-C4 pide, para cada RNF crítico: valor objetivo, método de medición reproducible, valor obtenido y veredicto, e
interpretar las desviaciones.

| RNF | Objetivo (E1) | Prueba | Método y condiciones | Valor obtenido | Veredicto | Responsable |
|---|---|---|---|---|---|---|
| RNF-1 Seguridad | 100 % de accesos indebidos a documentos y conversaciones rechazados | TNF-01 | Intentos como visitante, tercero y rol indebido, por API y por URL de archivo | Interfaz: 2 de 2 intentos de lectura indebida bloqueados como cliente (documentos y conversaciones). API visitante: 2 consultas realizadas (documentos y mensajes), ambas devolvieron HTTP 200 con respuesta vacía ([]). API cliente, tercero y URL de archivo: pendientes | Parcialmente comprobado | Ignacio |
| RNF-2 Rendimiento | p95 de búsqueda ≤ 3 s y errores ≤ 1 % | TNF-02 | 50 usuarios virtuales durante 15 min, mezcla 60/20/20; registrar red, equipo y volumen de datos | Script de Node equivalente a k6 (`docs/pruebas/carga_tnf02.mjs`), 15-11 a las 23:11, desde un PC con Ryzen 5 7600 y 32 GB, en red doméstica, contra la API de producción (46 maestros verificados). 50 usuarios virtuales durante 15 min, con 1 a 3 s de pausa entre acciones; búsqueda (`buscar_maestros`) y perfil (maestro, reseñas y reputación) en proporción 60:20. El 20 % de chat no se incluyó porque necesita sesiones de cliente. Búsqueda: 15.476 peticiones, 0 errores, p50 163 ms, **p95 187 ms**, p99 227 ms, máximo 585 ms. Perfil: 5.134 operaciones, 0 errores, p95 215 ms, máximo 702 ms. Repetición con la función de Laplace (03-12), una persona sin concurrencia: p95 494 ms; detalle en «TNF-02 · Búsqueda con la función de Laplace» | Cumple (p95 187 ms frente a 3 s; 0 % de errores). Parcial respecto de la mezcla: sin el 20 % de chat | Hugo |
| RNF-6 Capacidad | 50 concurrentes sin caída ni pérdida de mensajes | TNF-02 | Contar los mensajes enviados y los persistidos al terminar | En la misma prueba, 50 usuarios concurrentes durante 15 min: 20.610 operaciones sin errores ni caída. La pérdida de mensajes no se midió bajo carga (necesita sesiones de cliente); en TC-04 los mensajes enviados quedaron guardados y llegaron por Realtime | Parcial: sin caída con 50 concurrentes; falta medir la persistencia de mensajes bajo carga | Hugo |
| RNF-4 Disponibilidad | ≥ 95 % de comprobaciones correctas en 7 días | TNF-04 | Monitor HTTP/S de UptimeRobot sobre https://masterplace.vercel.app cada 5 min, desde el 10-11 a las 21:12. Lectura del panel el 15-11 en la noche. Monitor cada 5 min desde el 10-11 (en E3 se informa el periodo parcial) | 100 % en los últimos 7 días y en los últimos 30 días; 0 incidentes; 0 min caído. Al leerlo: arriba sin interrupción hace 5 d 1 h 32 min (periodo medido ≈ 5 días, no 7) | Cumple en el periodo medido; parcial respecto de los 7 días completos, que se cumplen el 17-11 a las 21:12 | Joaquín |
| RNF-5 Mantenibilidad | Cobertura ≥ 70 % en módulos críticos; TypeScript sin errores | TNF-05 | `npm run test:coverage` y `npm run typecheck` en la CI. Ejecutado el 15-11 sobre `premain` (`70f07eb`), local, Vitest con v8, cobertura de `src/lib` | 96 pruebas aprobadas; TypeScript sin errores. Cobertura de líneas en módulos críticos: `haversine.ts` 100 %, `promedioBayesiano.ts` 70,4 %, `maestros/validacion.ts` 100 %, `auth/validacion.ts` 100 %, `moderacion.ts` 100 %, `busqueda/resultados.ts` 100 %. Global de `src/lib`: 74,2 % de líneas y 89,5 % de ramas | Cumple (`promedioBayesiano.ts` justo sobre el 70 %). Sin pruebas: `buscarMaestros.ts`, `oficios.ts`, `ProveedorSesion.tsx` y `contexto.ts`, que dependen de Supabase o de React | Hugo |
| RNF-7 Accesibilidad | Teclado, foco, etiquetas, contraste ≥ 4,5:1 y lista equivalente al mapa | TNF-06 | Revisión manual y Lighthouse en registro y búsqueda. Ejecutado el 13-11 con axe-core 4.10.2 (el motor de las auditorías de accesibilidad de Lighthouse), reglas WCAG 2 A/AA y buenas prácticas, más revisión con teclado (ver detalle abajo) | 0 infracciones automáticas en 4 páginas (incluido contraste); 2 defectos manuales encontrados y corregidos | Cumple, con límites: falta Lighthouse completo y probar en navegador los pasos 2 y 3 del registro de maestro | Gabriel |
| RNF-3 Usabilidad | Registro de maestro ≤ 3 pasos y ≤ 5 min; SUS ≥ 75 | TNF-03 | Prueba remota guiada dentro de la app, 14 y 15-11, 7 participantes (3 maestros y 4 clientes); SUS estándar de 10 ítems; tiempo entre «Comenzar» y «Terminé» (`plan_validacion.md`, sección 9) | Registro en 3 pasos (por diseño). Tiempo de T1: 5:28 (P2); P5, 0:47, no representativo; P3 no terminó. SUS promedio 88,9 (70–100): maestros 77,5 y clientes 97,5 | SUS: cumple. Tiempo ≤ 5 min: no se cumple (único dato válido: 5:28) | Gabriel |

## Interpretación de desviaciones

- [Si un valor no se cumple: causa probable, qué se decidió y si genera una iteración en la bitácora.]

## TNF-06 · Detalle de la revisión de accesibilidad (13-11-2026)

**Páginas:** búsqueda (`/`, con 9 resultados en el mapa y la lista), registro de cliente, registro de maestro (paso 1)
e ingreso. Servidor local (`npm run dev`) contra el Supabase del proyecto, rama `gabriel/a11y-validacion`.

**Automático (axe-core 4.10.2, WCAG 2 A/AA y buenas prácticas):** 0 infracciones en las 4 páginas; en la búsqueda,
42 reglas aprobadas, contraste incluido.

**Manual:**

| Comprobación | Resultado |
|---|---|
| Etiquetas en todos los campos y filtros | Cumple |
| Errores del formulario: `aria-invalid`, mensaje asociado y foco en el primer error | Cumple (registro de cliente enviado vacío: 4 campos marcados, foco en «nombre») |
| Foco visible y enlace «Saltar al contenido» | Cumple |
| Lista equivalente al mapa, con la misma numeración | Cumple (RNF-7) |
| Marcadores del mapa alcanzables con Tab y con nombre («1. Nombre, a 800 m») | Cumple (10 de 10) |
| Cambiar un filtro no mueve el foco | Cumple |
| **D-A11Y-1** Título de la pestaña distinto por página (WCAG 2.4.2) | Fallaba: todas decían lo mismo. **Corregido** |
| **D-A11Y-2** Al cambiar de página, el foco pasa al contenido nuevo | Fallaba: el foco caía al `body` y el lector de pantalla no anunciaba la página. **Corregido**: el foco va al `h1` |

**Límites:**
- No se ejecutó Lighthouse completo, solo su motor de accesibilidad.
- Los pasos 2 y 3 del registro de maestro (oficio, comunas, punto y cédula) requieren una sesión de maestro; se
  revisaron en el código (etiquetas, `aria-describedby`, foco en el primer error), no en el navegador.
- El punto de búsqueda se mueve con el ratón o el dedo; con teclado, la alternativa es elegir la comuna o usar la
  ubicación.
- No se probó con un lector de pantalla real (NVDA o VoiceOver).

## E4 · Actualización de mediciones (02-12-2026) — Histórica

> Medición intermedia, reemplazada por la del 05-12-2026.

Responsable: Hugo.
Rama: `hugo/pruebas-e2e`.
Commit base: `569734b`, con cambios E2E posteriores pendientes de commit.

| RNF | Objetivo | Prueba | Método y condiciones | Valor obtenido | Veredicto |
|---|---|---|---|---|---|
| RNF-5 Mantenibilidad | Cobertura ≥ 70 % en módulos críticos; TypeScript sin errores | TNF-05 | Vitest con v8 sobre `src/lib`, lint y typecheck | 200 pruebas aprobadas en 19 archivos; cobertura global de líneas 79,01 %; lint y TypeScript sin errores | Cumple para los módulos críticos identificados en E3 y los umbrales globales configurados |
| RNF-6 Capacidad | 50 concurrentes sin caída ni pérdida de mensajes | TNF-02 / E2E-03 | Dos sesiones independientes de Playwright contra Supabase local | Mensaje enviado, confirmado y recibido por Realtime; sin duplicación observada en el receptor | Evidencia funcional adicional. Sigue pendiente la medición de mensajes bajo carga de 50 usuarios |
| RNF-7 Accesibilidad | Teclado, foco, etiquetas, contraste y alternativa de lista al mapa | E2E-04 | Chromium con viewport de 375 × 812 px | Alternancia entre lista y mapa correcta; resultados conservados | Parcial: no sustituye la revisión completa de accesibilidad |
| RNF-8 Compatibilidad | Navegadores Chrome, Firefox y Edge; adaptación desde 360 px | E2E-04 | Emulación móvil de Chromium a 375 × 812 px | Búsqueda funcional y sin desbordamiento horizontal | Parcial: falta comprobar 360 px y los demás navegadores |

### TNF-05 · Cobertura global

| Métrica | Umbral configurado | Valor obtenido | Veredicto |
|---|---:|---:|---|
| Sentencias | 70 % | 79,15 % | Cumple |
| Ramas | 70 % | 77,15 % | Cumple |
| Funciones | 65 % | 76,41 % | Cumple |
| Líneas | 70 % | 79,01 % | Cumple |

### Cobertura de módulos críticos

| Archivo | Cobertura de líneas | Veredicto respecto al 70 % |
|---|---:|---|
| `geo/haversine.ts` | 100 % | Cumple |
| `reputacion/promedioBayesiano.ts` | 71,42 % | Cumple |
| `maestros/validacion.ts` | 97,43 % | Cumple |
| `auth/validacion.ts` | 97,36 % | Cumple |
| `moderacion/moderacion.ts` | 100 % | Cumple |
| `busqueda/resultados.ts` | 100 % | Cumple |
| `rut/rut.ts` | 100 % | Cumple |
| `maestros/rutMaestro.ts` | 100 % | Cumple |
| `solicitudes/reglas.ts` | 100 % | Cumple |
| `solicitudes/presentacion.ts` | 100 % | Cumple |

Se conservan los módulos críticos identificados en E3 y se añaden los archivos de validación de RUT y reglas de solicitudes incorporados en E4.

### Verificaciones técnicas adicionales

| Comando | Resultado |
|---|---|
| `npm run lint` | Sin errores |
| `npm run typecheck` | Sin errores |
| `npm run test:coverage` | 200 de 200 pruebas aprobadas |
| `npm run build` | Compilación correcta |
| `npm run e2e` | 5 de 5 pruebas aprobadas |
| `npm audit` | 1 vulnerabilidad crítica en `cross-spawn@7.0.6` |

### Interpretación y limitaciones

- La cobertura global corresponde a las pruebas unitarias de Vitest sobre `src/lib`. No incluye cobertura adicional de Playwright.
- Existen archivos sin cobertura unitaria, especialmente los relacionados con Supabase y el contexto de autenticación.
- Las pruebas E2E complementan las unitarias al comprobar flujos completos con navegador y backend real.
- No se realizó una nueva medición de carga TNF-02. Se mantienen los resultados y limitaciones de E3.
- La compilación presenta una advertencia por un archivo JavaScript de 632,27 kB, superior al umbral de 500 kB de Vite.
- `npm audit` detectó una vulnerabilidad crítica de inyección de comandos en Windows en `cross-spawn`, dependencia transitiva de desarrollo de ESLint. La actualización propuesta es 7.1.2. Su corrección queda pendiente de coordinación con el equipo.
- La ejecución de las pruebas E2E en GitHub Actions está pendiente de validación remota.

## TNF-02 · Búsqueda con la función de Laplace (03-12-2026)

Complementa la prueba de carga TNF-02, no la reemplaza: mide a **una persona buscando, sin concurrencia**. Búsqueda sin oficio en Concepción: `buscar_maestros(null, 8101, -36.8269, -73.0498, p_orden)`.

| Medición | Dónde y cómo | `reputacion` | `distancia` |
|---|---|---|---|
| Respuesta de la API (`POST /rest/v1/rpc/buscar_maestros`, rol `anon`) | Producción, desde un PC del equipo en red doméstica. 21 llamadas seguidas por orden; se descarta la primera (conexión en frío). 20 resultados | Mediana 257 ms, **p95 494 ms**, máximo 787 ms; 0 errores | Mediana 236 ms, p95 286 ms, máximo 293 ms; 0 errores |
| Tiempo de la función en PostgreSQL (`EXPLAIN (ANALYZE, BUFFERS)`) | Producción, SQL Editor. Ejecuciones en caliente: 5 (`reputacion`, tras una en frío de 93 ms) y 6 (`distancia`). 20 filas | Mediana 48,2 ms (48,0 a 49,6); planificación 0,09 ms; `shared hit=1803` | Mediana 48,8 ms (48,3 a 49,5); planificación 0,09 ms; `shared hit=1803` |
| Tiempo de la función en PostgreSQL (`EXPLAIN (ANALYZE, BUFFERS)`) | Supabase local con `seed_resenas.sql`. 1 ejecución. 9 filas | 1,0 ms (`actual time=0.992`); planificación 0,05 ms; `shared hit=117` | — |

- **Ordenar por reputación no agrega tiempo medible:** la función calcula las estadísticas de reseñas en los dos órdenes (48,2 frente a 48,8 ms en producción).
- **La mayor parte del tiempo de respuesta es red y API:** unos 250 ms de respuesta frente a unos 50 ms dentro de la base. La base de producción lee más datos que la local (1803 frente a 117 bloques), porque tiene más maestros, coberturas y reseñas.
- **Veredicto:** con una persona, el p95 (494 ms) queda muy bajo los 3 s de RNF-2. El veredicto con 50 usuarios concurrentes sigue siendo el de TNF-02 (15-11, función anterior); no se repitió la carga para no exigir la base de producción antes de la demo. Estos tiempos no son comparables con los de TNF-02: otro momento, otra red y sin concurrencia.

## E4 · Actualización de cobertura y regresión (04-12-2026) — Histórica

> Medición intermedia, reemplazada por la del 05-12-2026.

Validación realizada después de incorporar `premain` hasta el commit `88e75c2`.

| Indicador | Medición 02-12-2026 | Medición 04-12-2026 |
|---|---:|---:|
| Pruebas unitarias aprobadas | 200 | 234 |
| Archivos de pruebas | 19 | 22 |
| Cobertura de sentencias | 79,15 % | 82,90 % |
| Cobertura de ramas | 77,15 % | 80,47 % |
| Cobertura de funciones | 76,41 % | 83,58 % |
| Cobertura de líneas | 79,01 % | 82,51 % |
| Pruebas E2E aprobadas | 5/5 | 5/5 |

**RNF-5:** se mantienen superados los umbrales de cobertura configurados. Lint, typecheck y compilación de producción finalizan correctamente.

Las pruebas de regresión E2E confirman la compatibilidad de los flujos evaluados con las 21 migraciones actuales y los cambios de interfaz incorporados.

Se mantienen las limitaciones de las mediciones anteriores:

- RNF-6: pendiente comprobar la persistencia de mensajes bajo carga concurrente.
- RNF-7: las pruebas E2E no constituyen una evaluación completa de accesibilidad.
- RNF-8: la prueba móvil utiliza emulación de Chromium a 375 px.
- Persiste la advertencia de Vite por el tamaño del bundle principal (643,56 kB).
- Persiste la vulnerabilidad crítica de una dependencia de desarrollo detectada mediante npm.

Esta medición es intermedia y deberá actualizarse tras integrar los PR pendientes.

## E4 · Medición final de cobertura y regresión (05-12-2026)

Validación realizada tras incorporar premain hasta el commit `930507b`.

| Indicador | 02-12-2026 | 04-12-2026 | 05-12-2026 |
|---|---:|---:|---:|
| Pruebas unitarias aprobadas | 200 | 234 | 284 |
| Archivos de pruebas | 19 | 22 | 26 |
| Cobertura de sentencias | 79,15 % | 82,90 % | 86,25 % |
| Cobertura de ramas | 77,15 % | 80,47 % | 82,44 % |
| Cobertura de funciones | 76,41 % | 83,58 % | 87,28 % |
| Cobertura de líneas | 79,01 % | 82,51 % | 85,91 % |
| Pruebas E2E aprobadas | 5/5 | 5/5 | 5/5 |

**RNF-5:** aprobado respecto a los umbrales de cobertura configurados y las comprobaciones de lint, typecheck y compilación.

Las cinco pruebas E2E finalizaron correctamente sin requerir modificaciones tras incorporar los últimos cambios de premain.

La vulnerabilidad crítica de cross-spawn registrada en mediciones anteriores fue resuelta mediante el PR #145. La ejecución de `npm audit` no detectó vulnerabilidades.

### Limitaciones y observaciones

- RNF-6: pendiente comprobar la persistencia de mensajes bajo carga concurrente.
- RNF-7: las pruebas E2E no constituyen una evaluación completa de accesibilidad.
- RNF-8: la prueba móvil utiliza emulación de Chromium a 375 px.
- Persiste la advertencia de Vite por el tamaño del bundle principal (677,50 kB).
- npm informa que la versión instalada de ESLint ya no recibe soporte.
- Actualización del 07-12-2026: el job E2E se ejecutó satisfactoriamente en GitHub Actions durante el PR #147 y recibió la aprobación de Joaquín.


### E4 · Ampliación de TNF-01 (07-12-2026)

Se amplían las comprobaciones de seguridad pendientes de E3 mediante pruebas automatizadas contra Supabase local.

| Comprobación | Evidencia | Resultado |
|---|---|---|
| Lectura de contactos ajenos | TA-05 | Aprobado |
| Lectura de mensajes ajenos | TA-05 | Aprobado |
| Lectura de solicitudes ajenas | TA-05 | Aprobado |
| Privacidad del listado de cédulas | TA-06 | Aprobado |
| Descarga autorizada por propietario | TA-06 | Aprobado |
| Expiración de URL firmada | TA-06 | Aprobado |
| Descarga directa por terceros | TA-06 | Aprobado |
| Generación de URL firmada por terceros | TA-06 | Aprobado |
| Descarga sin autenticación | TA-06 | Aprobado |
| Generación de URL firmada sin autenticación | TA-06 | Aprobado |
| Acceso mediante URL pública | TA-06 | Aprobado |

Las pruebas utilizan sesiones autenticadas independientes y la clave pública de Supabase, por lo que las políticas RLS permanecen activas.

Resultado: TA-05 obtuvo 7 ejecuciones satisfactorias, incluyendo la suite conjunta. TA-06 obtuvo 7 ejecuciones satisfactorias en su versión inicial y 6 adicionales en su versión ampliada.

Veredicto: ampliación satisfactoria de las evidencias de TNF-01, con las limitaciones documentadas en TA-06. No constituye una auditoría integral de seguridad.

## E4 · Ampliación de RNF-7: navegación mediante teclado (07-12-2026)

| Indicador | Resultado |
|---|---|
| Enlace para saltar al contenido | Aprobado |
| Registro e inicio de sesión | Aprobado |
| Búsqueda y acceso al perfil | Aprobado |
| Contacto y envío de mensajes | Aprobado |
| Navegación por el formulario de solicitud | Aprobado |
| Selección de estrellas mediante teclado | Aprobado |
| Publicación de reseña | Aprobado |
| Ejecuciones satisfactorias de TA-11 | 6/6 |

**Método:** Playwright sobre Chromium y Supabase local, utilizando Tab,
Enter, Space y flechas para interactuar con los controles evaluados.

**Evidencia:** e2e/abuso/navegacion-teclado.spec.ts.

**Veredicto:** cumplimiento parcial de RNF-7, con evidencia satisfactoria
de navegación mediante teclado en el flujo principal del cliente.

**Limitaciones:** la fecha del servicio se introdujo mediante fill(),
aunque se comprobó que el campo era alcanzable mediante teclado.
Las acciones del maestro se utilizaron como preparación del escenario.
No se realizó una evaluación completa de contraste, lectores de pantalla
ni accesibilidad de todas las páginas.

## E4 · Validación consolidada del issue #83 (07-12-2026)

Esta validación actualiza los resultados de regresión del 05-12-2026
tras incorporar las pruebas de abuso TA-01 a TA-12.

| Indicador | 05-12-2026 | 07-12-2026 |
|---|---:|---:|
| Pruebas unitarias aprobadas | 284 | 284 |
| Archivos de pruebas unitarias | 26 | 26 |
| Cobertura de sentencias | 86,25 % | 86,25 % |
| Cobertura de ramas | 82,44 % | 82,44 % |
| Cobertura de funciones | 87,28 % | 87,28 % |
| Cobertura de líneas | 85,91 % | 85,91 % |
| Pruebas Playwright aprobadas | 5/5 | 15/15 |
| Casos de abuso aprobados | No evaluados en esta medición | 12/12 |

### Veredicto por requisito

| Requisito | Resultado |
|---|---|
| RNF-1 | Evidencias de seguridad ampliadas mediante TA-01 a TA-09 y TA-12, dentro de los escenarios aplicables |
| RNF-5 | Aprobado respecto a cobertura, lint, typecheck y compilación |
| RNF-6 | Evidencia parcial; pendiente comprobar persistencia de mensajes bajo carga concurrente |
| RNF-7 | Evidencia parcial ampliada mediante TA-11 |
| RNF-8 | Evidencia parcial mediante Chromium y emulación móvil a 375 px |

### Observaciones

- La cobertura unitaria se mantiene sin disminuciones.
- Las pruebas Playwright complementan la cobertura unitaria, pero no
  se contabilizan dentro de sus porcentajes.
- Se mantiene la advertencia de Vite por el bundle de 677,50 kB.
- No se realizó una nueva prueba de carga TNF-02.
- Las pruebas de abuso no constituyen una auditoría integral de seguridad.
- La navegación por teclado no constituye una evaluación integral de accesibilidad.
- La suite ampliada fue validada localmente; su ejecución remota queda
  pendiente del PR del issue #83.
