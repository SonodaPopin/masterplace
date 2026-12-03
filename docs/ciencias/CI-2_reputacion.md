# CI-2 · Reputación y ordenamiento por reseñas

Responsables: Hugo (propuesta inicial bayesiana en `CI-2_promedio_bayesiano.md`) y Pedro (revisión por Laplace).  
R3-C3 pide: disparador, alternativas, formulación y supuestos, resultados, decisión, limitación, influencia en el sistema y efecto verificado.

## i. Disparador

Observación de la profesora en la revisión de E3 respecto a la complejidad operativa de depender del promedio global de la plataforma ($C$) para ordenar los resultados de búsqueda, solicitando evaluar una alternativa más directa mediante suavizado de Laplace que evite consultas globales y casos sin valor global cuando la plataforma tiene pocas reseñas.

## ii. Alternativas

- **(a) Promedio bayesiano con promedio global $C$ (propuesta de E3):** suaviza la calificación del maestro hacia el promedio global de la plataforma con peso $m = 5$ (documentado en detalle en [`CI-2_promedio_bayesiano.md`](CI-2_promedio_bayesiano.md)).
- **(b) Suavizado de Laplace por estrellas:** aplica un prior fijo de $3$ estrellas con peso $m = 5$, equivalente a $(n \cdot r + 15) / (n + 5)$.
- **(c) Suavizado de Laplace binario:** transforma las reseñas a éxito/fracaso (positivas $\ge 4$ estrellas) y calcula $(\text{positivas} + 1) / (n + 2)$.

## iii. Formulación y supuestos

En todos los casos, $n$ representa las reseñas válidas del maestro (ligadas a un contacto con servicio confirmado y no ocultas por moderación, RB-2 y RB-7), $r$ su promedio bruto en escala de $1$ a $5$, y el puntaje suavizado se usa **únicamente para ordenar**, sin reemplazar la regla del Nivel 2 ($\ge 5$ reseñas y promedio bruto $\ge 4$, RB-3).

- **(a) Bayesiano con promedio global $C$:**
  $$B = \frac{n \cdot r + m \cdot C}{n + m} \quad (m = 5)$$
  Supone que existe un promedio global $C$ representativo de toda la plataforma. Si no hay reseñas en la plataforma ($C = \text{null}$), no se inventa un valor y se retorna `null`.
- **(b) Laplace por estrellas:**
  $$L_{\text{estrellas}} = \frac{n \cdot r + 15}{n + 5}$$
  Es algebraicamente idéntica a la alternativa **(a)** fijando un prior neutro fijo $C = 3$ y peso $m = 5$:
  $$\frac{n \cdot r + 5 \cdot 3}{n + 5} = \frac{n \cdot r + 15}{n + 5}$$
  Supone una expectativa previa neutral de $3,0$ estrellas equivalente a $5$ reseñas virtuales. Devuelve `null` solo cuando el maestro no tiene reseñas ($n = 0$).
- **(c) Laplace binaria:**
  $$L_{\text{bin}} = \frac{\text{positivas} + 1}{n + 2}$$
  Supone un modelo Bernoulli con prior uniforme $\text{Beta}(1, 1)$, donde cada reseña con calificación $\ge 4$ estrellas se considera positiva y pierde granularidad entre notas de $4$ y $5$ estrellas.

## iv. Resultados

Usando los mismos maestros sintéticos A, B y C evaluados en E3 (con $C = 4,3$ como referencia para la alternativa a):

| Maestro | $n$ | $r$ | (a) $C = 4,3$ | (b) Laplace | (c) binaria* |
|---|---:|---:|---:|---:|---:|
| A | 1 | 5,0 | 4,42 | 3,33 | 0,67 |
| B | 5 | 4,6 | 4,45 | 3,80 | 0,86 |
| C | 40 | 4,8 | 4,74 | 4,60 | 0,98 |

*\*Suponiendo que todas sus reseñas son de 4 o más estrellas.*

Los tres métodos preservan el ranking esperado **$\text{C} > \text{B} > \text{A}$**, evitando que una única reseña perfecta (A) supere a trayectorias más consolidadas (B y C).

## v. Decisión

Se adopta **(b) Laplace por estrellas**, porque:
1. No depende del promedio global $C$ de la plataforma (elimina una agregación global en cada búsqueda y evita el estado indefinido cuando no existen reseñas globales).
2. Responde directamente a la recomendación metodológica recibida en E3.
3. Mantiene el ordenamiento deseado ($\text{C} > \text{B} > \text{A}$).

La implementación activa pasa a `src/lib/reputacion/laplace.ts` (`puntajeLaplace` y `formatearPromedio`, verificada en `laplace.test.ts`), mientras que `src/lib/reputacion/promedioBayesiano.ts` y `CI-2_promedio_bayesiano.md` se conservan intactos como respaldo histórico y referencia comparativa.

## vi. Limitación

Al utilizar un prior fijo de $C = 3$ con peso $m = 5$, un maestro nuevo con una única reseña de $5,0$ estrellas obtiene un puntaje suavizado de `3,33`, cifra que puede resultar contraintuitiva si se exhibiera como nota al público. Por ello, **el puntaje de Laplace nunca se muestra en pantalla**: solo determina el orden de los resultados, mientras la interfaz muestra el promedio bruto real y la cantidad de reseñas (por ejemplo, `★ 4,6 · 12 reseñas` o `Sin reseñas`).

## vii. Influencia en el sistema

- **Base de datos (`buscar_maestros`):** incorpora el parámetro `p_orden` (`'distancia'` por defecto o `'reputacion'`) y calcula `puntaje_laplace` en PostgreSQL mediante `estadisticas_resenas()`, ordenando por puntaje descendente, dejando al final a los maestros sin reseñas (`null`) y desempatando por distancia ascendente.
- **Frontend / respaldo (`buscarMaestros.ts` y `resultados.ts`):** habilita el filtro/orden «Mejor evaluados» (`orden: 'reputacion'`) con el mismo criterio de ordenamiento y presentación formateada.

## viii. Efecto verificado

Búsqueda sin filtro de oficio en Concepción (comuna `8101`, punto `-36.8269, -73.0498`), con `buscar_maestros` en los dos órdenes: `p_orden = 'distancia'` y `p_orden = 'reputacion'` («Mejor evaluados»).

### Producción (03-12-2026)

Ejecutada en la base de producción por la API pública (rol `anon`, solo lectura), con las reseñas de demostración de `supabase/seed_resenas.sql` ya cargadas. Devuelve 20 maestros: 9 de la semilla y 11 cuentas creadas por el equipo y por participantes de la validación. Esas 11 se muestran sin nombre.

| Mejor evaluados | Por distancia | Maestro | Distancia | Reseñas | Promedio | Laplace |
|---:|---:|---|---:|---:|---:|---:|
| 1 | 10 | Carlos Rojas Sepúlveda | 5,69 km | 12 | 4,75 | 4,2353 |
| 2 | 4 | Héctor Contreras Fuentes | 1,03 km | 6 | 4,50 | 3,8182 |
| 3 | 3 | Juan González Silva | 0,87 km | 6 | 4,17 | 3,6364 |
| 4 | 15 | Sergio Silva Hernández | 10,57 km | 3 | 4,00 | 3,3750 |
| 5 | 7 | Cuenta fuera de la semilla A | 3,03 km | 1 | 5,00 | 3,3333 |
| 6 | 20 | Luis Muñoz Martínez | 11,10 km | 1 | 5,00 | 3,3333 |
| 7 | 6 | Cuenta fuera de la semilla B | 3,03 km | 1 | 3,00 | 3,0000 |
| 8 a 20 | 1, 2, 5, 8, 9, 11 a 14 y 16 a 19 | 13 maestros sin reseñas | — | 0 | — | — |

- **Maestros que cambiaron de posición:** `19` de `20`. Solo Juan González mantiene el puesto `3`.
- **Por qué ocurrió este cambio:**
  - Los `7` maestros con reseñas pasan a los primeros lugares, ordenados por puntaje de Laplace descendente. Los `13` sin reseñas (`null`) quedan al final, entre sí por distancia ascendente.
  - **Carlos Rojas** sube del `10` al `1`: con `12` reseñas y promedio `4,75` tiene el puntaje más alto, aunque está a `5,69 km`.
  - **Héctor Contreras** (`6` reseñas, `4,50`) supera a **Juan González**, que está más cerca. En producción, Juan tiene una reseña real previa de `2` estrellas además de sus `5` de demostración (`6` reseñas, `4,17`).
  - **Empate:** la cuenta A y **Luis Muñoz** tienen el mismo puntaje (`1` reseña de `5,0`, `3,3333`). El desempate por distancia de la sección vii pone primero a la cuenta A (`3,03 km`) y después a Luis (`11,10 km`).
  - Una única reseña de `5,0` (`3,33`) queda bajo **Sergio Silva**, con `3` reseñas y promedio `4,0` (`3,375`). Es el efecto buscado con el suavizado (caso A de la sección iv).
- **Límite:** las reseñas son de demostración y varias cuentas son de prueba. El resultado verifica el comportamiento del ordenamiento, no la reputación real de los maestros.

### Base local (referencia)

Con Supabase local (`npx supabase@latest db reset` y después `seed_resenas.sql`, sin cuentas fuera de la semilla), la misma búsqueda devuelve `9` maestros:

- **Maestros que cambiaron de posición:** `9` de `9` cambiaron de posición (`0` mantuvieron el mismo puesto).
- **Por qué ocurrió este cambio:**
  - Los `5` maestros con reseñas válidas quedan en los primeros `5` lugares ordenados por puntaje de Laplace descendente: **Carlos Rojas Sepúlveda** pasa de la posición `5` a la `1` (`+4`, `5,69 km`, `12` reseñas, promedio `4,75`, Laplace `4,2353`); **Héctor Contreras Fuentes** sube de `3` a `2` (`+1`, `1,03 km`, `6` reseñas, promedio `4,50`, Laplace `3,8182`) por encima de **Juan González Silva**, que baja de `2` a `3` (`-1`, `0,87 km`, `5` reseñas, promedio `4,60`, Laplace `3,8000`).
  - **Sergio Silva Hernández** (`10,57 km`, `3` reseñas, promedio `4,00`, Laplace `3,3750`) sube de `8` a `4` (`+4`) y **Luis Muñoz Martínez** (`11,10 km`, `1` reseña de `5,00`, Laplace `3,3333`) sube de `9` a `5` (`+4`), superando a maestros más cercanos pero sin reseñas.
  - Los `4` maestros sin reseñas (**Víctor López Valenzuela** de `1` a `6`, **Raúl Martínez Torres** de `4` a `7`, **Patricio Morales Flores** de `6` a `8` y **Claudio Fuentes Castillo** de `7` a `9`) pasan al final del ranking conservando entre sí el orden por distancia ascendente (`0,81 km`, `4,67 km`, `5,72 km` y `10,02 km`).
