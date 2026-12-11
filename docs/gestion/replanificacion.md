# Replanificación post E3

Insumo de R3-C6 (10 %): *"costo estimado versus ejecutado, riesgos materializados y plan de las semanas restantes"*.
Responsable: Diego, con los costos de Joaquín (`costos.md`) y las horas de todos (`registro_horas.md`).

> Actualizado el 7-12 (corte de la evidencia del repositorio al 7-12, incluyendo `#142` y `#147`; congelamiento el 9-12). Las horas de §2.2 se actualizaron al 10-12, con los PR fusionados hasta esa fecha (incluido #158, plan B de la demo).
> Las secciones conservan lo registrado al 15-11 y agregan lo ocurrido desde E3; las partes nuevas llevan su fecha.
> Los PR y los issues se citan como `#n`. Pendiente: costos actualizados y fechas de E4 y E5.

## 1. Qué cambió respecto del plan de E1

| Aspecto | Plan de E1 | Real | Causa |
|---|---|---|---|
| Inicio de la implementación | 12-10 (Iteración 1: cuentas y verificación) | 09-11 | La arquitectura (ALT-2) recién se eligió en E2, después de la fecha de inicio que suponía la Gantt de E1 |
| Fecha de E3 | Entre el 23-11 y el 06-12 | 17-11 (adelantada) | Calendario del curso |
| Tiempo para el flujo Must | 4 semanas | 8 días | Las dos causas anteriores (riesgo R-09, materializado) |
| Base de esfuerzo | 300 h-persona (5 h/semana) | 2.400 h-persona (40 h/semana) | Observación O1 de E2 |
| Forma de coordinar el trabajo (desde el 20-11) | En E3, trabajo en cadena: cada uno esperaba a que el anterior fusionara | Contratos por funcionalidad: migración aditiva y servicio TypeScript primero, el resto en paralelo | La profesora calificó la cadena de E3 como trabajo «retroactivo» (`COMO_TRABAJAMOS.md` §1; plan final #59) |
| Congelamiento (migraciones de cambio y `premain` → `main`) | Viernes 27-11 | 9-12 (planificado; #88 abierto) | Acuerdo del equipo (documentado en #139) |

### 1.1 Fechas del plan final frente a las reales (al 7-12)

| Entrega | Plan | Real | Diferencia | Evidencia |
|---|---|---|---|---|
| Contrato de denuncias (Diego) | lun 23-11 | 22-11 | −1 día | #78, PR #113 (2 h) |
| Contrato de la solicitud de servicio (Ignacio) | dom 22-11 | 24-11 | +2 días | #72, PR #115 (2 h; 3 días en revisión) |
| Contrato de RUT y vigencia de la cédula (Joaquín) | dom 22-11 | 23-11 | +1 día | #85, PR #117 (5 h) |
| Contrato y validación de RUT (Hugo) | dom 22-11 | 23-11 | +1 día | #81, PR #119 (3 h) |
| Contrato de búsqueda con reputación (Pedro) | dom 22-11 | 27-11 | +5 días | #68 y #70, PR #126 (4 h) |
| La reseña exige una solicitud realizada, migración de cambio (Ignacio) | mar 24-11, para aplicar el vie 27-11 | PR fusionado el 27-11; aplicación en producción al congelamiento | +3 días en la fusión | #73 (abierto), PR #123 (4 h; 3 días en revisión) |
| Pruebas de las reglas de la solicitud en la base (Ignacio) | mié 25-11 | 4-12 | +9 días | #74, PR #144 (3,5 h) |
| Riesgos y replanificación (Ignacio) | vie 27-11 | 7-12 | +10 días | #75 (PR #149: 5 h; `riesgos.md`, `replanificacion.md`) |

Faltan las fechas del plan de las tareas funcionales de Gabriel y de las demás tareas de Pedro, Hugo, Joaquín y
Diego (están en sus archivos de tareas): completar la columna «Plan» con ellas antes de entregar.

## 2. Horas estimadas versus registradas

Base corregida tras E2: 6 personas × 40 h × 10 semanas = 2.400 h-persona, o sea 240 h por semana para el equipo
y 40 h por persona.

### 2.1 Semana 6 (9 al 15-11, corte E3)

| Integrante | Estimado S6 | Registrado S6 | Diferencia | Principal tarea |
|---|---|---|---|---|
| Diego | 40 h | 9 h | −31 h | Bitácora, panel de moderación, replanificación |
| Gabriel | 40 h | 29 h | −11 h | Registro, búsqueda y validación |
| Hugo | 40 h | 10 h | −30 h | Pruebas y CI-2 |
| Ignacio | 40 h | 11,3 h | −28,7 h | Esquema, RLS y semilla |
| Joaquín | 40 h | 15 h | −25 h | Supabase, Vercel y chat |
| Pedro | 40 h | 8 h | −32 h | Búsqueda PostGIS y CI-1 |
| **Total S6** | **240 h** | **82,3 h** | **−157,7 h** | |

Valor a $5.000 por hora: estimado $1.200.000 por semana; ejecutado en S6 $411.500 (82,3 h, confirmadas por cada
integrante).

### 2.2 Semanas 7 a 9 (16-11 al 5-12) y corte al 10-12

Al revisar todos los PR fusionados a `premain` entre el 17-11 y el 5-12 (incluidos aquellos con formatos distintos a `Horas: N`, como `#117` «5 horas», `#119` «Domingo 22: 1, Lunes 23: 2» y `#144` «3:30»), el total registrado de **S7–S9** es de **77,0 h** ($385.000), lo que lleva el acumulado **S6–S9** a **159,3 h** ($796.500; diferencia de **−800,7 h** respecto a las 960 h estimadas en 4 semanas).

Al mover el corte al **10-12**, se incorporan en S10: `#142` (Diego: 1,5 h), `#147` (Hugo: 12,0 h) y los PR fusionados del 7 al 10-12: `#149` (Ignacio: 5,0 h; cierra `#75`, cuyas 2 h ya se contaban al 7-12), `#150` (Diego: 0,25 h), `#152` (Hugo: 5,0 h), `#153` (Gabriel: 2,0 h), `#155`, `#156`, `#157` y `#158` (Joaquín: 0,5 + 4 + 0,5 + 5 h; `#158` es el plan B de la demo y cierra `#89`). `#154` se cerró sin fusionar (lo reemplazó `#156`) y no se cuenta. El acumulado llega a **195,1 h** (**$975.500** ejecutados frente a $6.000.000 estimados en 5 semanas; diferencia de **−1.004,9 h**).

| Integrante | S6 | S7–S9 | **Total S6–S9** | Dif. vs 160 h (S6–S9) | S10 *(al 10-12)* | **Total S6–S10** | PR con horas declaradas (S7–S10) |
|---|---|---|---|---|---|---|---|
| Diego (`diegoOgh`) | 9,0 h | 3,0 h | **12,0 h** | −148,0 h | 1,8 h | **13,8 h** | `#113` (2), `#114` (0,5), `#129` (0,5), `#142` (1,5), `#150` (0,25) |
| Gabriel (`G6B0`) | 29,0 h | 40,5 h | **69,5 h** | −90,5 h | 2,0 h | **71,5 h** | `#105` (0,3), `#111` (0,2), `#120` (2), `#127` (5), `#128` (5), `#132` (10), `#133` (10), `#135` (2), `#136` (2), `#138` (1), `#140` (0,5), `#141` (0,5), `#143` (2), `#153` (2) |
| Hugo (`MalyZyndra`) | 10,0 h | 3,0 h | **13,0 h** | −147,0 h | 17,0 h | **30,0 h** | `#119` (3), `#147` (12), `#152` (5) |
| Ignacio (`igbarria1314`) | 11,3 h | 9,5 h | **20,8 h** | −139,2 h | 5,0 h | **25,8 h** | `#115` (2), `#123` (4), `#144` (3,5), `#149` (5; cierra `#75`) |
| Joaquín (`SonodaPopin`) | 15,0 h | 8,0 h | **23,0 h** | −137,0 h | 10,0 h | **33,0 h** | `#117` (5), `#124` (2), `#139` (1), `#155` (0,5), `#156` (4), `#157` (0,5) |
| Pedro (`ChileProtogen`) | 8,0 h | 13,0 h | **21,0 h** | −139,0 h | 0,0 h | **21,0 h** | `#126` (4), `#134` (7), `#140` (2) |
| **Total equipo** | **82,3 h** | **77,0 h** | **159,3 h** | **−800,7 h** | **35,8 h** | **195,1 h** | **Todos los integrantes registraron horas en S7–S10** |

Valor a $5.000 por hora:
* **S6–S9 (corte 5-12):** estimado $4.800.000 (960 h); ejecutado **$796.500** (159,3 h = $411.500 en S6 + $385.000 en S7–S9).
* **S6–S10 (corte 10-12):** estimado $6.000.000 (1.200 h); ejecutado **$975.500** (195,1 h).

**Lectura:** el plan se hace con jornada completa, 40 h semanales por persona (240 h de equipo), tal como pidió
la profesora en la observación O1 de E2: es el esfuerzo que exige un proyecto real de este tamaño. Lo registrado
en S6–S9 (159,3 h) representa cerca del 16,6 % de las 960 h planificadas para las 4 semanas de desarrollo (y ~11 %
de las 720 h teóricas de S7–S9), debido a que el registro contabiliza solo trabajo con entregable en PR (sin reuniones,
gestión ni estudio) y a la carga académica paralela. Al congelamiento (10-12), las 195,1 h equivalen al 16.3 % de las
1.200 h de S6–S10, y todos los integrantes cuentan con horas declaradas.

## 3. Riesgos materializados

### Hasta el 15-11

| Riesgo | Qué pasó | Acción aplicada | Efecto |
|---|---|---|---|
| R-09 Calendario | E3 adelantada sin código iniciado | Plan de 8 días con orden de recorte (`PLAN_E3.md`) | Integración 2 incompleta el 13-11 (Iteración 3 de la bitácora) |
| R-01 Técnica | Dependencias en cadena: RLS → registro → moderación → búsqueda → chat | Respaldos para no bloquear: búsqueda sin PostGIS y verificación con función en la base | RF-3 funcionó con el respaldo hasta el 15-11; ese día se aplicaron en producción las migraciones pendientes y la búsqueda usa PostGIS (R-11) |
| R-03 Validación | Un maestro invitado (P1) no respondió y faltaba uno para llegar a 3 | Se envió un enlace suplente (P5) | 7 respuestas completas (3 maestros y 4 clientes): se cumplen ambos mínimos, con P5 fuera de plazo (se informa como límite) |
| R-06 Equipo | Al 15-11, 4 de 6 integrantes no habían registrado sus horas | Se estimaron desde los commits y cada integrante las confirmó el 16-11; desde ahora se registran en cada PR | Ejecutado de S6 medido: 82,3 h ($411.500) |

### Desde E3 (17-11) hasta el 7-12

| Riesgo | Qué pasó | Acción aplicada | Efecto |
|---|---|---|---|
| R-01 Técnica | El trabajo en cadena entre integrantes, señalado como «retroactivo» en E3 | Contratos por funcionalidad desde el 20-11: migración aditiva y servicio TypeScript primero | 5 contratos entre el 22 y el 27-11 (de −1 a +5 días); las pantallas se construyeron sobre ellos (#127: 5 h, #135: 2 h y #143: 2 h) |
| R-05 Ética e inclusión | H-03: «verificada» se leía como «se filtró su información» | Ayuda en los sellos y estado de los mensajes (#61, PR #120, 27-11, 2 h) | Falta comprobarlo en la segunda validación (#67) |
| R-06 Equipo / Registro | Concentración de horas en Gabriel (53 % de las horas declaradas en S7–S9: 40,5 de 77,0 h) | Consolidación completa de PRs (159,3 h en S6–S9; 174,8 h al 7-12 con `#142`, `#147` y `#75`) | Todos los integrantes registran avance y horas declaradas en S7–S10 |
| R-09 Calendario | El congelamiento pasó del 27-11 al 9-12 por acuerdo del equipo (documentado en #139) | Plan final con instrucciones por integrante (#59, 20-11) | El plan de las semanas restantes se extiende hasta el 9-12 |
| R-11 Despliegue | Cada migración nueva repite el riesgo de quedar sin aplicar en producción | Registro de migraciones aplicadas en producción (#86, PR #124, 26-11, 2 h); las aditivas de reputación (`20261125000000` y `20261201000000`) ya fueron aplicadas y comprobadas el 2-12 (#139) | Al 7-12 lo único pendiente de aplicar son las dos migraciones de cambio (`#123` y `#138`) el 9-12 (#88 abierto) |
| R-12 Despliegue | La migración `20261124000000` (#123) reescribió `crear_o_reutilizar_contacto` partiendo de `20261114180000` y perdió la condición `identidad_vence_en > now()` agregada en paralelo por `20261123020000_vigencia_identidad.sql` (#117, Joaquín) | Corregida en #138 (3-12, 1 h) | Un PR de cambio adicional que se aplica al congelamiento; regla nueva: partir de la definición vigente en `premain` antes de reemplazar una función |
| R-13 Calendario | El PR de la migración de reseñas (#123, 4 h) tardó 3 días en revisarse y las pruebas de las reglas dependían de él | Seguimiento de la revisión hasta su aprobación (fusionado el 27-11) | La migración quedó en `premain` el 27-11; las pruebas de las reglas se fusionaron el 4-12 (#144, 3,5 h; +9 días; no todo el atraso se debe a la revisión). En total, 7 de 28 PR tardaron 3 o 4 días |
| R-14 Datos | La semilla dejaba a los 18 maestros con rol `cliente` y a las 38 cuentas sin teléfono ni comuna | `on conflict (id) do update` ya fusionado en `supabase/seed.sql` (línea 191) desde #123 (commit `65b4b74`, 27-11) | Cuentas correctas tras `db reset`; solo falta cerrar el issue #122 |
| R-15 Calidad | Riesgo de llegar al congelamiento sin pruebas E2E ni pruebas de abuso | Hugo fusionó #147 el 7-12 (5 pruebas E2E con Playwright y job E2E en la CI, 12 h; #82 cerrado) | Mitigado en parte (7-12): E2E listo; siguen pendientes las pruebas de abuso TA-01 a TA-12 (#83) |

## 4. Qué se compromete y qué queda fuera

Criterio: primero lo que exige la evaluación y lo que protege datos personales (RLS, borrado de la cédula); después
los Must que faltan; los Should solo si sobra tiempo según las horas reales registradas.

### 4.1 Compromiso al 15-11

| Hito | Se compromete | Queda fuera y por qué |
|---|---|---|
| E3 (17-11) | Los 7 Must de E3 (en `premain` al 15-11): registro → verificación → búsqueda → contacto → chat → reseña; TNF-01; validación (7 respuestas); TC-01 a TC-05 aprobados; CI-1 (error máximo 0,194 %) y CI-2 | No se recortó nada del flujo. Queda fuera corregir los hallazgos de la validación (H-01 guía de T1, H-03 sellos, H-04 mensaje sin enviar): pasan a E4 |
| E4 ([fecha]) | Corregir los hallazgos de la validación (H-01 a H-04); RF-6 (Nivel 2 por reseñas); RF-12 y RF-8 (denuncias y su moderación); RF-9 (editar perfil) | RF-13 (notificaciones), por ser el Should de menor valor para la confianza |
| E5 ([fecha]) | RF-7 (certificado, Nivel 3); RF-13; mejoras de la validación; medición de disponibilidad completa (RNF-4) | Pagos y cualquier servicio con costo sobre $30.000 al mes (riesgo R-08) |

### 4.2 Estado al 7-12

**Compromisos del 15-11 frente a lo hecho**

| Compromiso | Estado al 7-12 | Evidencia |
|---|---|---|
| Hallazgos de la validación H-01 a H-04 | Entraron H-01, H-03 y H-04; **H-02** («vincular la cuenta al enlace» de `plan_validacion.md`) no entró y queda para la segunda validación | #61 (PR #120, 27-11, 2 h), #62 (PR #128, 1-12, 5 h), #60 (PR #133, 3-12, 10 h); H-02 pasa a #67 y #79 |
| RF-12 y RF-8 (denuncias y su moderación) | Entró | #78 (PR #113, 22-11, 2 h) y #66 (PR #135, 5-12, 2 h) |
| RF-6 (Nivel 2 por reseñas) | **Entró en parte; el sello de Nivel 2 queda fuera.** La columna `maestros.nivel_reputacion` existe desde el esquema inicial pero ninguna función la actualiza (siempre queda en `false`); entró la reputación en la búsqueda (Laplace y «Mejor evaluados») | #68, #69, #70, #130 y #65 (PR #126: 4 h; PR #134: 7 h; PR #143: 2 h) |
| RF-9 (editar perfil) | Sin PR ni issue en el repositorio al 7-12: queda recortado | — |
| RF-7 (certificado, Nivel 3) | Sin PR ni issue al 7-12: queda recortado | — |
| RF-13 (notificaciones) | Sin PR ni issue al 7-12: queda fuera, como estaba previsto si faltaba tiempo | — |
| Mejoras de la validación | En curso: invitaciones (#79) y segunda validación (#67) abiertas | #67, #79 |
| Medición de disponibilidad completa (RNF-4) | Sin issue propio al 7-12 (monitoreo activo desde E3, sin actualización adicional en repo) | — |

**Entró y no estaba en el plan del 15-11 (plan final, #59)**

| Entregable | Fechas reales | Evidencia |
|---|---|---|
| Solicitud de servicio y reseña que la exige | Contrato 24-11; regla de cambio 27-11; tarjeta en el chat 1-12; contacto abierto y solo con maestros vigentes 3-12; pruebas en la base 4-12 | #72 (PR #115: 2 h), #73 (PR #123: 4 h), #64 (PR #127: 5 h), #137 (PR #138: 1 h), #74 (PR #144: 3,5 h) |
| RUT válido y vigencia de 90 días de la cédula | Validación de RUT y vigencia 23-11; registro con RUT 1-12; número de documento tapado antes de subir 5-12 | #81 (PR #119: 3 h), #85 (PR #117: 5 h), #62 (PR #128: 5 h), #63 (PR #132: 10 h) |
| Reputación con puntaje de Laplace y su efecto verificado (CI-2) | 27-11 al 4-12 | #68 a #71, #130 (PR #126: 4 h; PR #134: 7 h; PR #140: 2,5 h; PR #141: 0,5 h; PR #143: 2 h); reseñas de demostración en la semilla (PR #136, 2-12, 2 h) |
| Pruebas extremo a extremo (Playwright) en CI | 7-12 | #82 (PR #147: 12 h; 5 pruebas E2E y job E2E en CI) |
| Seguridad, proceso y gestión | Seguridad del repositorio público y Dependabot 21-11; registro de migraciones aplicadas en producción 26-11 y 4-12; iteraciones 6–8 y riesgos/replanificación 7-12 | #84, #87, #105 (0,3 h), #111 (0,2 h), #86 (PR #124: 2 h), PR #139 (1 h), bitácora E3 #77 (PR #114: 0,5 h), acta PR #129 (0,5 h), #80 (PR #142: 1,5 h), #75 (PR #149: 5 h) |

**En curso al 7-12 (issues abiertos)**

| Tarea | Responsable | Issue |
|---|---|---|
| Segunda validación con usuarios e invitaciones | Gabriel y Diego | #67, #79 |
| Tablero, seguimiento diario y acta | Diego | #76 |
| Pruebas de abuso TA-01 a TA-12 y seguridad pendiente de E3 | Hugo | #83 |
| Congelamiento y plan B de la demo | Joaquín | #88, #89 |
| Borrador del informe (E4) y ensayos de la defensa (E5) | Todos | #90, #91 |
| La reseña exige una solicitud realizada (regla fusionada en #123, 4 h; cerrar al aplicarla) | Ignacio | #73 |
| Semilla corregida (corrección ya fusionada en `supabase/seed.sql` vía #123; falta cerrar issue) | Ignacio | #122 |

*(Nota: `#82` y `#80` ya fueron cerrados con PR `#147` y PR `#142` el 7-12, y `#75` se cierra con el PR de esta actualización mediante `Closes #75`).*

## 5. Gantt hasta E5

**Plan al 15-11**

```
Semana        S6 09-15 nov  S7 16-22 nov  S8 23-29 nov  S9 30 nov-6 dic  S10 [ ]
E3            ████████      █ (17)
Correcciones                ████
RF-6 · RF-9                 ████████      ████
RF-12 · RF-8                              ████████      ████
E4                                                      █ ([fecha])
RF-7 · RF-13                                            ████████         ████
E5                                                                       █ ([fecha])
```

**Real al 7-12 y lo que queda hasta el congelamiento** (cada bloque marca una semana con PR fusionados de ese tema)

```
Semana                   S6 9-15 nov   S7 16-22 nov  S8 23-29 nov  S9 30 nov-6 dic   S10 7-13 dic
E3 (17-11)               ████████      █
Contratos                              █             ████
Correcciones H-01,H-03,H-04                          ██            ████
Solicitudes (RB-2 nueva)                             ████          ██████
Reputación y búsqueda                                ██            ██████
Identidad: RUT y cédula                              ██            ████
Denuncias                              █                           ████
Pruebas E2E (Playwright)                                                             ████ (7-12)
Gestión (riesgos/replan.)                                                            ██ (7-12) ◆ congelamiento 9-12
```
