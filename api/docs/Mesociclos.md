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