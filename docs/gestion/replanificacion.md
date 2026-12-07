# Replanificación post E3

Insumo de R3-C6 (10 %): *"costo estimado versus ejecutado, riesgos materializados y plan de las semanas restantes"*.
Responsable: Diego, con los costos de Joaquín (`costos.md`) y las horas de todos (`registro_horas.md`).

> Actualizado el 5-12 (corte de la evidencia del repositorio; congelamiento el 9-12). Las secciones conservan lo
> registrado al 15-11 y agregan lo ocurrido desde E3; las partes nuevas llevan su fecha. Los PR y los issues se citan
> como `#n`. Pendiente: costos actualizados y fechas de E4 y E5. Lo marcado `[confirmar]` es una inferencia a partir
> del repositorio y debe confirmarlo su responsable.

## 1. Qué cambió respecto del plan de E1

| Aspecto | Plan de E1 | Real | Causa |
|---|---|---|---|
| Inicio de la implementación | 12-10 (Iteración 1: cuentas y verificación) | 09-11 | La arquitectura (ALT-2) recién se eligió en E2, después de la fecha de inicio que suponía la Gantt de E1 |
| Fecha de E3 | Entre el 23-11 y el 06-12 | 17-11 (adelantada) | Calendario del curso |
| Tiempo para el flujo Must | 4 semanas | 8 días | Las dos causas anteriores (riesgo R-09, materializado) |
| Base de esfuerzo | 300 h-persona (5 h/semana) | 2.400 h-persona (40 h/semana) | Observación O1 de E2 |
| Forma de coordinar el trabajo (desde el 20-11) | En E3, trabajo en cadena: cada uno esperaba a que el anterior fusionara | Contratos por funcionalidad: migración aditiva y servicio TypeScript primero, el resto en paralelo | La profesora calificó la cadena de E3 como trabajo «retroactivo» (`COMO_TRABAJAMOS.md` §1; plan final #59) |
| Congelamiento (migraciones de cambio y `premain` → `main`) | Viernes 27-11 | 9-12 (planificado; #88 abierto): +12 días | `[confirmar causa]` |

### 1.1 Fechas del plan final frente a las reales (al 5-12)

| Entrega | Plan | Real | Diferencia | Evidencia |
|---|---|---|---|---|
| Contrato de denuncias (Diego) | lun 23-11 | 22-11 | −1 día | #78, PR #113 (2 h) |
| Contrato de la solicitud de servicio (Ignacio) | dom 22-11 | 24-11 | +2 días | #72, PR #115 (2 h; 3 días en revisión) |
| Contrato de RUT y vigencia de la cédula (Joaquín) | dom 22-11 | 23-11 | +1 día | #85, PR #117 |
| Contrato y validación de RUT (Hugo) | dom 22-11 | 23-11 | +1 día | #81, PR #119 |
| Contrato de búsqueda con reputación (Pedro) | dom 22-11 | 27-11 | +5 días | #68 y #70, PR #126 |
| La reseña exige una solicitud realizada, migración de cambio (Ignacio) | mar 24-11, para aplicar el vie 27-11 | PR fusionado el 27-11; aplicación en producción al congelamiento | +3 días en la fusión | #73 (abierto), PR #123 (4 h; 3 días en revisión) |
| Pruebas de las reglas de la solicitud en la base (Ignacio) | mié 25-11 | 4-12 | +9 días | #74, PR #144 (3 h) |
| Congelamiento: migraciones de cambio y `premain` → `main` (Joaquín) | vie 27-11 | 9-12 (planificado) | +12 días | #88 (abierto), #139 |
| Riesgos y replanificación (Ignacio) | vie 27-11 | En curso al 5-12 | — | #75 (abierto) |

Los 5 contratos se entregaron con un atraso medio de 1,6 días (de −1 a +5). Los atrasos grandes están en lo que
dependía de una revisión (#123, 3 días en revisión) o de otra fusión (#74, +9 días), no en los contratos.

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
integrante). Las 4 h de Gabriel del 8-11 (preparación del repositorio, `registro_horas.md`) quedan fuera de S6 y no
están en estos totales; si se cuentan, el ejecutado de S6 sube a 86,3 h.

### 2.2 Semanas 7 a 9 (16-11 al 5-12, horas declaradas en PRs fusionados) y acumulado S6–S9

*Nota de contabilización:* las horas de S7–S9 provienen de la línea `Horas:` declarada en los PRs fusionados con cierre de issues. El PR #134 (7 h, Pedro) cierra simultáneamente `#69` y `#130`, por lo que sus 7 h se cuentan **una sola vez** en el total del integrante y del equipo para evitar doble contabilización. PRs sin etiqueta `Horas:` o sin cierre de issue explícito aún deben confirmarse contra `registro_horas.md`.

| Integrante | Registrado S6 | PRs S7–S9 (16-11 al 5-12) | **Total S6–S9** | Estimado S6–S9 (4 sem.) | Diferencia acumulada | Detalle de PRs con horas declaradas (S7–S9) |
|---|---|---|---|---|---|---|
| Diego (`diegoOgh`) | 9 h | **2,5 h** | **11,5 h** | 160 h | −148,5 h | PR #113 (`#78`: 2 h), PR #114 (`#77`: 0,5 h) |
| Gabriel (`G6B0`) | 29 h | **37,0 h** | **66,0 h** | 160 h | −94,0 h | PR #120 (`#61`: 2 h), PR #127 (`#64`: 5 h), PR #128 (`#62`: 5 h), PR #132 (`#63`: 10 h), PR #133 (`#60`: 10 h), PR #135 (`#66`: 2 h), PR #138 (`#137`: 1 h), PR #143 (`#65`: 2 h) |
| Hugo (`MalyZyndra`) | 10 h | **0,0 h** *(sin `Horas:` en PR)* | **10,0 h** | 160 h | −150,0 h | PR #119 (`#81`) fusionado sin línea `Horas:` declarada `[confirmar en registro_horas.md]` |
| Ignacio (`igbarria1314`) | 11,3 h | **9,0 h** | **20,3 h** | 160 h | −139,7 h | PR #115 (`#72`: 2 h), PR #123 (`#73`: 4 h), PR #144 (`#74`: 3 h) |
| Joaquín (`SonodaPopin`) | 15 h | **2,0 h** | **17,0 h** | 160 h | −143,0 h | PR #124 (`#86`: 2 h); PR #117 (`#85`) sin línea `Horas:` `[confirmar en registro_horas.md]` |
| Pedro (`ChileProtogen`) | 8 h | **9,0 h** | **17,0 h** | 160 h | −143,0 h | PR #134 (`#69` y `#130`: 7 h), PR #140 (`#71`: 2 h); PR #126 (`#68`, `#70`) sin línea `Horas:` `[confirmar]` |
| **Total equipo** | **82,3 h** | **59,5 h** | **141,8 h** | **960 h** | **−818,2 h** | **16 PRs únicos con horas declaradas (17 issues asociados)** |

*(Cálculo por integrante en S7–S9: Diego 2,5 h + Gabriel 37,0 h + Hugo 0 h + Ignacio 9,0 h + Joaquín 2,0 h + Pedro 9,0 h = **59,5 h**; sumadas a las **82,3 h** de S6 alcanzan **141,8 h** acumuladas hasta el 5-12.)*

*Corrección del 7-12:* la versión anterior mostraba a Gabriel con 35,0 h en S7–S9 y 64,0 h acumuladas; la suma de sus
8 PR es 37,0 h (66,0 h acumuladas). Los totales del equipo (59,5 h y 141,8 h) ya usaban 37,0 h y no cambian.

Valor a $5.000 por hora (acumulado S6–S9):
* **Estimado (4 semanas × 240 h):** $4.800.000 (960 h).
* **Ejecutado registrado (S6 + PRs S7–S9):** **$709.000** (141,8 h; desglosado en $411.500 en S6 y $297.500 en S7–S9).

**Lectura:** el plan se hace con jornada completa, 40 h semanales por persona (240 h de equipo), tal como pidió
la profesora en la observación O1 de E2: es el esfuerzo que exige un proyecto real de este tamaño. Lo registrado
acumulado entre S6 y S9 (141,8 h) queda por debajo de las 960 h teóricas porque: (1) la implementación empezó el 9-11
(R-09); (2) no incluye reuniones, gestión ni estudio sin entregable; y (3) varios PRs fusionados en S7–S9 (como
`#117`, `#119` y `#126`) omitieron el campo `Horas:` en su descripción. **Efecto en el plan:** E4 y E5 mantienen la
base de 240 h de equipo por semana, y cada integrante debe completar antes del congelamiento del 9-12 las horas de
los PRs sin etiqueta y tareas no asociadas a PR en `registro_horas.md`.

**Estado de `registro_horas.md`:** al 5-12 solo contiene la semana 6; la fila de S7 del resumen semanal está vacía y
no hay filas de S8 ni S9. Las cifras de S7–S9 de esta sección salen de los PR, no de ese archivo, así que hasta que
cada integrante agregue sus filas las dos fuentes no coinciden.

## 3. Riesgos materializados

### Hasta el 15-11

| Riesgo | Qué pasó | Acción aplicada | Efecto |
|---|---|---|---|
| R-09 Calendario | E3 adelantada sin código iniciado | Plan de 8 días con orden de recorte (`PLAN_E3.md`) | Integración 2 incompleta el 13-11 (Iteración 3 de la bitácora) |
| R-01 Técnica | Dependencias en cadena: RLS → registro → moderación → búsqueda → chat | Respaldos para no bloquear: búsqueda sin PostGIS y verificación con función en la base | RF-3 funcionó con el respaldo hasta el 15-11; ese día se aplicaron en producción las migraciones pendientes y la búsqueda usa PostGIS (R-11) |
| R-03 Validación | Un maestro invitado (P1) no respondió y faltaba uno para llegar a 3 | Se envió un enlace suplente (P5) | 7 respuestas completas (3 maestros y 4 clientes): se cumplen ambos mínimos, con P5 fuera de plazo (se informa como límite) |
| R-06 Equipo | Al 15-11, 4 de 6 integrantes no habían registrado sus horas | Se estimaron desde los commits y cada integrante las confirmó el 16-11; desde ahora se registran en cada PR | Ejecutado de S6 medido: 82,3 h ($411.500) |

### Desde E3 (17-11) hasta el 5-12

| Riesgo | Qué pasó | Acción aplicada | Efecto |
|---|---|---|---|
| R-01 Técnica | El trabajo en cadena entre integrantes, señalado como «retroactivo» en E3 | Contratos por funcionalidad desde el 20-11: migración aditiva y servicio TypeScript primero | 5 contratos entre el 22 y el 27-11 (de −1 a +5 días); las pantallas se construyeron sobre ellos (#127: 5 h, #135: 2 h y #143: 2 h) |
| R-05 Ética e inclusión | H-03: «verificada» se leía como «se filtró su información» | Ayuda en los sellos y estado de los mensajes (#61, PR #120, 27-11, 2 h) | Falta comprobarlo en la segunda validación (#67) |
| R-06 Equipo / Registro | Desigualdad en la carga fusionada (37,0 h en PRs de Gabriel frente a 0–9 h declaradas en PRs del resto) y omisión de `Horas:` en algunos PRs | Contabilización de los 16 PRs con horas declaradas (59,5 h en S7–S9; 141,8 h acumuladas) y revisión de issues abiertos | Quedan por regularizar en `registro_horas.md` las horas de PRs sin etiqueta (`#117`, `#119`, `#126`) y cerrar los issues pendientes antes del 9-12 |
| R-09 Calendario | El congelamiento pasó del 27-11 al 9-12 `[confirmar causa]` | Plan final con instrucciones por integrante (#59, 20-11) | El plan de las semanas restantes se extiende hasta el 9-12 |
| R-11 Despliegue | Cada migración nueva repite el riesgo de quedar sin aplicar en producción | Registro de migraciones aplicadas en producción (#86, PR #124, 26-11, 2 h); las aditivas se aplican el día de la fusión y las de cambio, al congelamiento | Al 5-12 quedan por aplicar dos migraciones de cambio: #123 (4 h) y #138 (1 h) (#88 abierto) |
| R-12 Despliegue | `crear_o_reutilizar_contacto` perdía la vigencia de 90 días de la cédula (#137) después de la migración de reseñas (#123) `[confirmar causa]` | Corregida en #138 (3-12, 1 h) | Un PR de cambio adicional que se aplica al congelamiento, después de #123; regla nueva: partir de la definición vigente en `premain` antes de reemplazar una función |
| R-13 Calendario | El PR de la migración de reseñas (#123, 4 h) tardó 3 días en revisarse y las pruebas de las reglas dependían de él | Seguimiento de la revisión hasta su aprobación (fusionado el 27-11) | La migración quedó en `premain` el 27-11; las pruebas de las reglas se fusionaron el 4-12 (#144, 3 h; +9 días; no todo el atraso se debe a la revisión). En total, 7 de 28 PR tardaron 3 o 4 días, y 4 de ellos (#127, #128, #132 y #135) después de la acción |
| R-14 Datos | La semilla dejaba a los 18 maestros con rol `cliente` y a las 38 cuentas sin teléfono ni comuna | `on conflict (id) do update` en la sección de perfiles de `seed.sql` (#122) | Cuentas correctas tras `db reset`; #122 sigue abierto `[confirmar]` |

Vigilados sin materializarse al 5-12: R-02, R-04, R-07, R-08, R-10 y R-15 (ver `riesgos.md`). R-15 se materializa si
#82 y #83 no avanzan antes del congelamiento.

## 4. Qué se compromete y qué queda fuera

Criterio: primero lo que exige la evaluación y lo que protege datos personales (RLS, borrado de la cédula); después
los Must que faltan; los Should solo si sobra tiempo según las horas reales registradas.

### 4.1 Compromiso al 15-11

| Hito | Se compromete | Queda fuera y por qué |
|---|---|---|
| E3 (17-11) | Los 7 Must de E3 (en `premain` al 15-11): registro → verificación → búsqueda → contacto → chat → reseña; TNF-01; validación (7 respuestas); TC-01 a TC-05 aprobados; CI-1 (error máximo 0,194 %) y CI-2 | No se recortó nada del flujo. Queda fuera corregir los hallazgos de la validación (H-01 guía de T1, H-03 sellos, H-04 mensaje sin enviar): pasan a E4 |
| E4 ([fecha]) | Corregir los hallazgos de la validación (H-01 a H-04); RF-6 (Nivel 2 por reseñas); RF-12 y RF-8 (denuncias y su moderación); RF-9 (editar perfil) | RF-13 (notificaciones), por ser el Should de menor valor para la confianza |
| E5 ([fecha]) | RF-7 (certificado, Nivel 3); RF-13; mejoras de la validación; medición de disponibilidad completa (RNF-4) | Pagos y cualquier servicio con costo sobre $30.000 al mes (riesgo R-08) |

### 4.2 Estado al 5-12

**Compromisos del 15-11 frente a lo hecho**

| Compromiso | Estado al 5-12 | Evidencia |
|---|---|---|
| Hallazgos de la validación H-01 a H-04 | Entró (H-01, H-03 y H-04); H-02 `[confirmar si corresponde a #60]` | #61 (PR #120, 27-11, 2 h), #62 (PR #128, 1-12, 5 h), #60 (PR #133, 3-12, 10 h) |
| RF-12 y RF-8 (denuncias y su moderación) | Entró | #78 (PR #113, 22-11, 2 h) y #66 (PR #135, 5-12, 2 h) |
| RF-6 (Nivel 2 por reseñas) | Entró en parte: reputación en la búsqueda, con puntaje de Laplace y orden «Mejor evaluados» `[confirmar si cubre RF-6]` | #68, #69, #70, #130 y #65 (PR #126; PR #134: 7 h; PR #143: 2 h) |
| RF-9 (editar perfil) | Sin PR ni issue en el repositorio al 5-12: se recortaría `[confirmar]` | — |
| RF-7 (certificado, Nivel 3) | Sin PR ni issue al 5-12: estaba previsto para E5, aún sin iniciar `[confirmar]` | — |
| RF-13 (notificaciones) | Sin PR ni issue al 5-12: queda fuera, como estaba previsto si faltaba tiempo `[confirmar]` | — |
| Mejoras de la validación | En curso: invitaciones (#79) y segunda validación (#67) abiertas | #67, #79 |
| Medición de disponibilidad completa (RNF-4) | Sin issue propio al 5-12 `[confirmar]` | — |

**Entró y no estaba en el plan del 15-11 (plan final, #59)**

| Entregable | Fechas reales | Evidencia |
|---|---|---|
| Solicitud de servicio y reseña que la exige | Contrato 24-11; regla de cambio 27-11; tarjeta en el chat 1-12; contacto abierto y solo con maestros vigentes 3-12; pruebas en la base 4-12 | #72 (PR #115: 2 h), #73 (PR #123: 4 h), #64 (PR #127: 5 h), #137 (PR #138: 1 h), #74 (PR #144: 3 h) |
| RUT válido y vigencia de 90 días de la cédula | Validación de RUT y vigencia 23-11; registro con RUT 1-12; número de documento tapado antes de subir 5-12 | #81 (PR #119), #85 (PR #117), #62 (PR #128: 5 h), #63 (PR #132: 10 h) |
| Reputación con puntaje de Laplace y su efecto verificado (CI-2) | 27-11 al 4-12 | #68 a #71, #130 (PR #126; PR #134: 7 h; PR #140: 2 h; PR #141; PR #143: 2 h); reseñas de demostración en la semilla (PR #136, 2-12) |
| Seguridad y proceso | Seguridad del repositorio público y Dependabot con umbral de cobertura 21-11; registro de migraciones aplicadas en producción 26-11 | #84, #87 y #86 (PR #124: 2 h); bitácora E3 #77 (PR #114: 0,5 h) |

**Recortado o fuera del compromiso al 5-12**

| Elemento | Plan del 15-11 | Situación | Por decidir |
|---|---|---|---|
| RF-9 (editar perfil) | E4 | Sin PR ni issue; el plan final (#59) priorizó solicitudes, identidad y reputación | Recortado `[confirmar]`: informarlo como fuera de E4 con su causa |
| RF-6 completo (Nivel 2 por reseñas) | E4 | Solo la reputación en la búsqueda | Confirmar si el Nivel 2 como nivel visible quedó fuera |
| RF-13 (notificaciones) | Fuera de E4 y previsto para E5 | Sin PR ni issue | Mantener fuera si no sobra tiempo |
| RF-7 (certificado, Nivel 3) | E5 | Sin iniciar; la fecha de E5 aún no está definida | Aún no es un recorte: decidir cuando se fije E5 |
| RNF-4 (disponibilidad completa) | E5 | Sin issue propio; hay monitor activo (R-07) | Crear el issue o declararlo fuera |

**En curso al 5-12 (issues abiertos)**

| Tarea | Responsable | Issue |
|---|---|---|
| Segunda validación con usuarios e invitaciones | Gabriel y Diego | #67, #79 |
| Iteraciones 6, 7 y 8 con efecto verificado | Diego | #80 |
| Tablero, seguimiento diario y acta | Diego | #76 |
| Pruebas extremo a extremo (Playwright) y de abuso TA-01 a TA-12 | Hugo | #82, #83 |
| Congelamiento y plan B de la demo | Joaquín | #88, #89 |
| Borrador del informe (E4) y ensayos de la defensa (E5) | Todos | #90, #91 |
| La reseña exige una solicitud realizada (regla fusionada en #123, 4 h; cerrar al aplicarla) | Ignacio | #73 |
| Riesgos y replanificación | Ignacio | #75 |
| Semilla corregida | Ignacio | #122 |

### 4.3 Para el congelamiento del 9-12

1. Aplicar en producción las migraciones de cambio #123 y, después, #138, y comprobar con `pg_proc` (R-11, R-12).
2. Fusionar `premain` → `main` y cerrar #88 y #73.
3. Fusionar la corrección de la semilla y cerrar #122 (R-14).
4. Avanzar #82 y #83; si no hay avance, R-15 pasa a Materializado.
5. Completar `registro_horas.md` con S7–S9 y las horas de #117, #119 y #126 (sección 2.2).
6. Completar la columna «Plan» de §1.1 y las fechas de E4 y E5, y actualizar `costos.md`.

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

**Real al 5-12 y lo que queda hasta el congelamiento** (cada bloque marca una semana con PR fusionados de ese tema)

```
Semana                   S6 9-15 nov   S7 16-22 nov  S8 23-29 nov  S9 30 nov-6 dic   S10 7-13 dic
E3 (17-11)               ████████      █
Contratos                              █             ████
Correcciones H-01..H-04                              ██            ████
Solicitudes (RB-2 nueva)                             ████          ██████
Reputación y búsqueda                                ██            ██████
Identidad: RUT y cédula                              ██            ████
Denuncias                              █                           ████
Pendiente al 5-12                                                                    ████████ ◆ congelamiento 9-12
```

[Ajustar las semanas de E4 y E5 cuando se confirmen sus fechas, y los bloques según las horas reales por semana.]