# Mesociclos (`/api/mesocycles`)

Planes de entrenamiento por bloques de 4 a 8 semanas. **Todas las rutas de este módulo requieren Bearer token.** Solo puede haber un mesociclo activo por usuario.

Las semanas se generan con reglas predefinidas: en las semanas de acumulación (todas menos la última) las series por grupo muscular aumentan y el esfuerzo (RIR/RPE) sube semana a semana; la última semana es de descarga.

### `POST /api/mesocycles`

**Autenticación:** Requiere Bearer token

Crea un mesociclo que empieza en el momento de la llamada. Si el mesociclo anterior ya terminó pero seguía figurando como vigente, se cierra y se crea el nuevo.

**Body (opcional):**

```json
{ "weeks": 6 }
```

| Campo | Tipo | Requerido | Descripción |
|---|---|---|---|
| weeks | number | no | Entero entre 4 y 8. Default `6` |

**Respuesta exitosa (201):** el objeto mesociclo (ver más abajo).

**Errores posibles:**

| Código | Motivo |
|---|---|
| 400 `VALIDATION_ERROR` | `weeks` no es un entero entre 4 y 8 |
| 401 `UNAUTHORIZED` | Falta o es inválido el access token |
| 409 `CONFLICT` | Ya existe un mesociclo en curso |

### `GET /api/mesocycles/current`

**Autenticación:** Requiere Bearer token

Devuelve el mesociclo vigente del usuario, o `null` si no tiene ninguno. Si el plan ya terminó pero todavía no se creó otro, se devuelve con `status: "completed"` para poder mostrar el cierre.

**Respuesta exitosa (200):** el objeto mesociclo, o `null`.

**Errores posibles:**

| Código | Motivo |
|---|---|
| 401 `UNAUTHORIZED` | Falta o es inválido el access token |

### `POST /api/mesocycles/:mesocycleId/cancel`

**Autenticación:** Requiere Bearer token

Abandona el mesociclo. Idempotente: si ya no estaba en curso, devuelve el mesociclo tal cual.

**Respuesta exitosa (200):** el objeto mesociclo con `status: "cancelled"`.

**Errores posibles:**

| Código | Motivo |
|---|---|
| 401 `UNAUTHORIZED` | Falta o es inválido el access token |
| 403 `FORBIDDEN` | El mesociclo pertenece a otro usuario |
| 404 `NOT_FOUND` | No existe un mesociclo con ese id |

### `GET /api/mesocycles/:mesocycleId/progress`

**Autenticación:** Requiere Bearer token

Progreso real del usuario dentro del mesociclo, semana por semana: series completadas contra el objetivo de cada grupo muscular, rendimiento por peso y repeticiones y, cuando el mesociclo terminó, un resumen final. Todo se calcula en el momento a partir de las sesiones **finalizadas**; no se guarda nada aparte.

**Respuesta exitosa (200):** (el ejemplo muestra una sola semana, para abreviar)

```json
{
  "mesocycleId": "clz2meso0000abc123",
  "status": "active",
  "currentWeekNumber": 1,
  "weeks": [
    {
      "weekNumber": 1,
      "phase": "accumulation",
      "startsAt": "2026-12-01T10:00:00.000Z",
      "endsAt": "2026-12-08T10:00:00.000Z",
      "targetSetsPerGroup": 10,
      "totalSets": 38,
      "completionPercent": 63.3,
      "untouchedGroups": ["legs"],
      "groups": [
        { "group": "chest", "sets": 10, "target": 10, "sessions": 2, "performance": "no_reference" },
        { "group": "back", "sets": 8, "target": 10, "sessions": 2, "performance": "no_reference" },
        { "group": "legs", "sets": 0, "target": 10, "sessions": 0, "performance": "none" },
        { "group": "shoulders", "sets": 6, "target": 10, "sessions": 1, "performance": "no_reference" },
        { "group": "arms", "sets": 10, "target": 10, "sessions": 2, "performance": "no_reference" },
        { "group": "core", "sets": 4, "target": 10, "sessions": 1, "performance": "no_reference" }
      ],
      "exercises": [
        {
          "exerciseId": "cly3x9f8h0000abc123",
          "name": "Press de banca con barra",
          "group": "chest",
          "metric": "estimated_1rm",
          "value": 80,
          "previousValue": null,
          "changePercent": null,
          "status": "no_reference"
        }
      ]
    }
  ],
  "summary": null
}
```

**Notas de campos:**

- `weeks` trae una entrada por cada semana ya comenzada (todas si el mesociclo terminó). Cada semana es un bloque de 7 días desde `startedAt`, igual que `currentWeekNumber`. Una serie pertenece a la semana en que **empezó su sesión**, y solo cuentan las sesiones finalizadas que empezaron dentro del plan.
- Al entrar en una semana nueva el conteo arranca en 0, y las semanas anteriores se conservan: cada una se calcula siempre con su propia ventana de fechas.
- `groups` trae siempre los 6 grupos, en el mismo orden que el balance muscular. `sets` cuenta las series del grupo (solo el músculo principal; Mobility no cuenta), `target` es el objetivo de esa semana (`setsPerGroup`) y `sessions` es en cuántas sesiones se trabajó el grupo.
- `completionPercent` es la suma de `min(sets, target)` de los 6 grupos sobre `target × 6`, en porcentaje: el exceso de un grupo no compensa a otro.
- `untouchedGroups` lista los grupos con 0 series en la semana.
- `exercises` trae la mejor marca de cada ejercicio en la semana. `metric` es `estimated_1rm` (peso × (1 + repeticiones / 30), fórmula de Epley) en los ejercicios con peso, `reps` si no tienen peso y `duration` (segundos) en los de tiempo. Los ejercicios `assisted_bodyweight` no se evalúan. `previousValue` y `changePercent` comparan con la última semana anterior en que apareció el ejercicio con la misma métrica.
- `status` es `up` (más de +2,5%), `down` (menos de −2,5%), `maintained` (entre ambos), `no_reference` (no hay una semana anterior comparable), `deload` (semana de descarga: no se evalúa como baja) o `none` (grupo sin series). El de un grupo es el promedio de los cambios de sus ejercicios.
- `summary` es `null`, salvo que el mesociclo tenga `status: "completed"`. Entonces trae: `totalSets`, `plannedSets`, `adherencePercent` (series completadas, con tope por grupo y semana, sobre las planificadas), `groupsWorked`, `groupsUntouched`, `improved`, `maintained` y `declined` (ejercicios que se evaluaron comparando la primera y la última semana de acumulación en que aparecieron), `evolution` (esos mismos ejercicios, de mayor a menor mejora) y `rating`: `excellent`, `good`, `fair` o `low` según un cumplimiento de al menos 85, 65, 40 o menor; baja un nivel si se evaluaron al menos 3 ejercicios y bajaron más de los que subieron.

**Errores posibles:**

| Código | Motivo |
|---|---|
| 401 `UNAUTHORIZED` | Falta o es inválido el access token |
| 403 `FORBIDDEN` | El mesociclo pertenece a otro usuario |
| 404 `NOT_FOUND` | No existe un mesociclo con ese id |

## Objeto mesociclo

```json
{
  "id": "clz2meso0000abc123",
  "status": "active",
  "startedAt": "2026-12-01T10:00:00.000Z",
  "endsAt": "2027-01-12T10:00:00.000Z",
  "totalWeeks": 6,
  "currentWeekNumber": 2,
  "weeks": [
    { "weekNumber": 1, "phase": "accumulation", "setsPerGroup": 10, "targetRir": 4, "targetRpe": 6 },
    { "weekNumber": 2, "phase": "accumulation", "setsPerGroup": 11, "targetRir": 3, "targetRpe": 7 },
    { "weekNumber": 3, "phase": "accumulation", "setsPerGroup": 12, "targetRir": 3, "targetRpe": 7 },
    { "weekNumber": 4, "phase": "accumulation", "setsPerGroup": 13, "targetRir": 2, "targetRpe": 8 },
    { "weekNumber": 5, "phase": "accumulation", "setsPerGroup": 14, "targetRir": 1, "targetRpe": 9 },
    { "weekNumber": 6, "phase": "deload", "setsPerGroup": 7, "targetRir": 4, "targetRpe": 6 }
  ],
  "changeVsPreviousWeek": { "setsPerGroup": 1, "targetRir": -1, "targetRpe": 1 }
}
```

**Notas de campos:**

- `status` es `active`, `completed` o `cancelled`. Un mesociclo cuyo `endsAt` ya pasó se informa como `completed`.
- `endsAt` es `startedAt` más `totalWeeks` × 7 días.
- `currentWeekNumber` es la semana en curso (semanas de 7 días corridos desde `startedAt`), o `null` si el mesociclo ya no está en curso.
- `weeks` trae una entrada por semana. `phase` es `accumulation` o `deload`, y `targetRpe` es siempre `10 − targetRir`.
- `changeVsPreviousWeek` es la diferencia de la semana actual respecto de la anterior; es `null` en la primera semana o si el mesociclo no está en curso.
- Reglas del plan: en acumulación, la semana 1 lleva 10 series por grupo y cada semana suma 1; el RIR baja linealmente de 4 a 1 (redondeado). La semana de descarga lleva la mitad de las series de la última semana de acumulación (redondeado) y RIR 4.