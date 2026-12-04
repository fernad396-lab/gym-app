export type MesocyclePhase = "accumulation" | "deload";

export interface PlannedWeek {
  weekNumber: number;
  phase: MesocyclePhase;
  setsPerGroup: number;
  targetRir: number;
  targetRpe: number;
}

export interface WeekChange {
  setsPerGroup: number;
  targetRir: number;
  targetRpe: number;
}

export const MIN_WEEKS = 4;
export const MAX_WEEKS = 8;
export const DEFAULT_WEEKS = 6;

const BASE_SETS_PER_GROUP = 10;
const SETS_INCREMENT_PER_WEEK = 1;
const START_RIR = 4;
const END_RIR = 1;
const DELOAD_VOLUME_FACTOR = 0.5;
const DELOAD_RIR = 4;
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function generateMesocyclePlan(totalWeeks: number): PlannedWeek[] {
  if (!Number.isInteger(totalWeeks) || totalWeeks < MIN_WEEKS || totalWeeks > MAX_WEEKS) {
    throw new RangeError(`totalWeeks debe ser un entero entre ${MIN_WEEKS} y ${MAX_WEEKS}`);
  }

  const accumulationWeeks = totalWeeks - 1;
  const weeks: PlannedWeek[] = [];

  for (let weekNumber = 1; weekNumber <= accumulationWeeks; weekNumber++) {
    // El RIR baja en forma lineal de START_RIR a END_RIR a lo largo de las semanas de acumulación
    const targetRir = Math.round(
      START_RIR - ((START_RIR - END_RIR) * (weekNumber - 1)) / (accumulationWeeks - 1),
    );

    weeks.push({
      weekNumber,
      phase: "accumulation",
      setsPerGroup: BASE_SETS_PER_GROUP + SETS_INCREMENT_PER_WEEK * (weekNumber - 1),
      targetRir,
      targetRpe: 10 - targetRir,
    });
  }

  const lastAccumulationSets = BASE_SETS_PER_GROUP + SETS_INCREMENT_PER_WEEK * (accumulationWeeks - 1);

  weeks.push({
    weekNumber: totalWeeks,
    phase: "deload",
    setsPerGroup: Math.round(lastAccumulationSets * DELOAD_VOLUME_FACTOR),
    targetRir: DELOAD_RIR,
    targetRpe: 10 - DELOAD_RIR,
  });

  return weeks;
}

// Semanas de 7 días corridos desde startedAt. Devuelve null si el mesociclo ya terminó.
export function currentWeekNumber(startedAt: Date, totalWeeks: number, now: Date = new Date()): number | null {
  const week = Math.floor((now.getTime() - startedAt.getTime()) / WEEK_MS) + 1;

  if (week < 1) return 1;
  return week > totalWeeks ? null : week;
}

export function changeVsPreviousWeek(weeks: PlannedWeek[], weekNumber: number | null): WeekChange | null {
  if (weekNumber === null || weekNumber <= 1) return null;

  const current = weeks.find((week) => week.weekNumber === weekNumber);
  const previous = weeks.find((week) => week.weekNumber === weekNumber - 1);
  if (!current || !previous) return null;

  return {
    setsPerGroup: current.setsPerGroup - previous.setsPerGroup,
    targetRir: current.targetRir - previous.targetRir,
    targetRpe: current.targetRpe - previous.targetRpe,
  };
}

export function mesocycleEndsAt(startedAt: Date, totalWeeks: number): Date {
  return new Date(startedAt.getTime() + totalWeeks * WEEK_MS);
}