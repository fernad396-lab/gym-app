import type { MuscleSetRecord } from "../domain/workout.entity";
import type { MuscleBalanceDTO, MuscleGroup } from "./muscle-balance.dto";


//export interface SetRecord {
 // primaryMuscle: string;
 // sessionId: string;
 // performedAt: Date;
//}

export const PERIOD_DAYS = 7;
export const NEGLECT_DAYS = 21;
export const MIN_SESSIONS_FOR_ALERT = 3;

export const MUSCLE_GROUPS: readonly MuscleGroup[] = [
  "chest",
  "back",
  "legs",
  "shoulders",
  "arms",
  "core",
];

// Músculo del catálogo (en minúsculas) -> grupo. "mobility" no está a propósito: no es un grupo muscular.
const GROUP_BY_MUSCLE: Record<string, MuscleGroup> = {
  chest: "chest",
  back: "back",
  lats: "back",
  "lower back": "back",
  "upper back": "back",
  quads: "legs",
  hamstrings: "legs",
  glutes: "legs",
  calves: "legs",
  adductors: "legs",
  hips: "legs",
  legs: "legs",
  "posterior chain": "legs",
  shoulders: "shoulders",
  "rear delts": "shoulders",
  biceps: "arms",
  triceps: "arms",
  forearms: "arms",
  core: "core",
};

const DAY_MS = 24 * 60 * 60 * 1000;

export function groupOf(primaryMuscle: string): MuscleGroup | null {
  return GROUP_BY_MUSCLE[primaryMuscle.trim().toLowerCase()] ?? null;
}

export function computeMuscleBalance(
  records: MuscleSetRecord[],
  now: Date = new Date(),
): MuscleBalanceDTO {
  const weekStart = new Date(now.getTime() - PERIOD_DAYS * DAY_MS);
  const lookbackStart = new Date(now.getTime() - NEGLECT_DAYS * DAY_MS);

  const setsThisWeek = new Map<MuscleGroup, number>();
  const groupsInLookback = new Set<MuscleGroup>();
  const sessionsInLookback = new Set<string>();

  for (const record of records) {
    if (record.performedAt < lookbackStart) continue;

    sessionsInLookback.add(record.sessionId);

    const group = groupOf(record.primaryMuscle);
    if (!group) continue;

    groupsInLookback.add(group);

    if (record.performedAt >= weekStart) {
      setsThisWeek.set(group, (setsThisWeek.get(group) ?? 0) + 1);
    }
  }

  const totalSets = Array.from(setsThisWeek.values()).reduce((sum, sets) => sum + sets, 0);

  const groups = MUSCLE_GROUPS.map((group) => {
    const sets = setsThisWeek.get(group) ?? 0;
    return {
      group,
      sets,
      percentage: totalSets === 0 ? 0 : Math.round((sets / totalSets) * 1000) / 10,
    };
  });

  const neglected =
    sessionsInLookback.size >= MIN_SESSIONS_FOR_ALERT
      ? MUSCLE_GROUPS.filter((group) => !groupsInLookback.has(group))
      : [];

  return { periodDays: PERIOD_DAYS, totalSets, groups, neglected };
}