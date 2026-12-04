import type { MesocycleSetRecord } from "../domain/mesocycle.entity";
import { groupOf, MUSCLE_GROUPS } from "../../workouts/application/compute-muscle-balance";
import type { MuscleGroup } from "../../workouts/application/muscle-balance.dto";
import { WEEK_MS, type PlannedWeek } from "./mesocycle-plan";
import type { MesocycleDTO } from "./mesocycle.dto";
import type {
  ExerciseEvolutionDTO,
  ExerciseWeekPerformanceDTO,
  GroupWeekProgressDTO,
  MesocycleProgressDTO,
  MesocycleRating,
  MesocycleSummaryDTO,
  PerformanceMetric,
  PerformanceStatus,
  WeekProgressDTO,
} from "./mesocycle-progress.dto";

// Umbrales de las reglas (constantes fáciles de ajustar)
export const TOLERANCE_PERCENT = 2.5;
const ADHERENCE_EXCELLENT = 85;
const ADHERENCE_GOOD = 65;
const ADHERENCE_FAIR = 40;
const MIN_EVALUATED_FOR_PENALTY = 3;

const TIMED_TYPES = new Set(["duration", "distance_duration"]);
const EXCLUDED_TYPES = new Set(["assisted_bodyweight"]);

interface Measure {
  metric: PerformanceMetric;
  value: number;
}

interface SeenMeasure extends Measure {
  week: number;
  name: string;
  group: MuscleGroup;
}

export interface MesocycleProgressInput {
  mesocycleId: string;
  status: MesocycleDTO["status"];
  startedAt: Date;
  plan: PlannedWeek[];
  lastWeek: number;
  currentWeekNumber: number | null;
  records: MesocycleSetRecord[];
}

const round1 = (value: number): number => Math.round(value * 10) / 10;

function classify(changePercent: number): "up" | "maintained" | "down" {
  if (changePercent > TOLERANCE_PERCENT) return "up";
  if (changePercent < -TOLERANCE_PERCENT) return "down";
  return "maintained";
}

function weekOf(performedAt: Date, startedAt: Date): number {
  return Math.floor((performedAt.getTime() - startedAt.getTime()) / WEEK_MS) + 1;
}

// Mejor marca del ejercicio en la semana, según su tipo:
// con peso -> 1RM estimado (Epley), sin peso -> repeticiones, de tiempo -> duración
function measureOf(exerciseType: string, sets: MesocycleSetRecord[]): Measure | null {
  if (EXCLUDED_TYPES.has(exerciseType)) return null;

  if (TIMED_TYPES.has(exerciseType)) {
    const durations = sets
      .map((set) => set.durationSeconds)
      .filter((value): value is number => value !== null);
    return durations.length === 0 ? null : { metric: "duration", value: Math.max(...durations) };
  }

  const weighted = sets
    .filter((set) => set.weightKg !== null && set.reps !== null)
    .map((set) => (set.weightKg as number) * (1 + (set.reps as number) / 30));
  if (weighted.length > 0) return { metric: "estimated_1rm", value: Math.max(...weighted) };

  const reps = sets.map((set) => set.reps).filter((value): value is number => value !== null);
  return reps.length === 0 ? null : { metric: "reps", value: Math.max(...reps) };
}

function rate(
  adherencePercent: number,
  improved: number,
  maintained: number,
  declined: number,
): MesocycleRating {
  const levels: MesocycleRating[] = ["low", "fair", "good", "excellent"];

  let index = 0;
  if (adherencePercent >= ADHERENCE_EXCELLENT) index = 3;
  else if (adherencePercent >= ADHERENCE_GOOD) index = 2;
  else if (adherencePercent >= ADHERENCE_FAIR) index = 1;

  const evaluated = improved + maintained + declined;
  if (evaluated >= MIN_EVALUATED_FOR_PENALTY && declined > improved) {
    index = Math.max(0, index - 1);
  }

  return levels[index] ?? "low";
}

function buildSummary(
  plan: PlannedWeek[],
  weeks: WeekProgressDTO[],
  firstSeen: Map<string, SeenMeasure>,
  lastSeen: Map<string, SeenMeasure>,
): MesocycleSummaryDTO {
  const totalSets = weeks.reduce((sum, week) => sum + week.totalSets, 0);
  const plannedSets = plan.reduce((sum, week) => sum + week.setsPerGroup * MUSCLE_GROUPS.length, 0);
  const cappedSets = weeks.reduce(
    (sum, week) =>
      sum + week.groups.reduce((acc, group) => acc + Math.min(group.sets, group.target), 0),
    0,
  );
  const adherencePercent = plannedSets === 0 ? 0 : round1((cappedSets / plannedSets) * 100);

  const groupsWorked = MUSCLE_GROUPS.filter((group) =>
    weeks.some((week) => week.groups.some((item) => item.group === group && item.sets > 0)),
  );
  const groupsUntouched = MUSCLE_GROUPS.filter((group) => groupsWorked.indexOf(group) === -1);

  // Evolución: primera contra última semana de acumulación en que apareció cada ejercicio
  const evolution: ExerciseEvolutionDTO[] = [];
  for (const [exerciseId, first] of Array.from(firstSeen.entries())) {
    const last = lastSeen.get(exerciseId);
    if (!last || last.week === first.week || last.metric !== first.metric || first.value <= 0) continue;

    const changePercent = ((last.value - first.value) / first.value) * 100;
    evolution.push({
      exerciseId,
      name: last.name,
      group: last.group,
      metric: last.metric,
      firstWeek: first.week,
      lastWeek: last.week,
      firstValue: round1(first.value),
      lastValue: round1(last.value),
      changePercent: round1(changePercent),
      status: classify(changePercent),
    });
  }
  evolution.sort((a, b) => b.changePercent - a.changePercent);

  const improved = evolution.filter((item) => item.status === "up").length;
  const maintained = evolution.filter((item) => item.status === "maintained").length;
  const declined = evolution.filter((item) => item.status === "down").length;

  return {
    totalSets,
    plannedSets,
    adherencePercent,
    groupsWorked,
    groupsUntouched,
    improved,
    maintained,
    declined,
    evolution,
    rating: rate(adherencePercent, improved, maintained, declined),
  };
}

export function computeMesocycleProgress(input: MesocycleProgressInput): MesocycleProgressDTO {
  const { plan, startedAt, lastWeek } = input;

  // Series por semana del plan; se ignoran las de músculos sin grupo (Mobility)
  const recordsByWeek = new Map<number, MesocycleSetRecord[]>();
  for (const record of input.records) {
    if (!groupOf(record.primaryMuscle)) continue;

    const week = weekOf(record.performedAt, startedAt);
    if (week < 1 || week > plan.length) continue;

    const bucket = recordsByWeek.get(week) ?? [];
    bucket.push(record);
    recordsByWeek.set(week, bucket);
  }

  const previousMeasures = new Map<string, Measure>();
  const firstSeen = new Map<string, SeenMeasure>();
  const lastSeen = new Map<string, SeenMeasure>();
  const weeks: WeekProgressDTO[] = [];

  for (const planned of plan) {
    if (planned.weekNumber > lastWeek) continue;

    const weekRecords = recordsByWeek.get(planned.weekNumber) ?? [];
    const isDeload = planned.phase === "deload";

    // Rendimiento por ejercicio
    const byExercise = new Map<string, MesocycleSetRecord[]>();
    for (const record of weekRecords) {
      const bucket = byExercise.get(record.exerciseId) ?? [];
      bucket.push(record);
      byExercise.set(record.exerciseId, bucket);
    }

    const exercises: ExerciseWeekPerformanceDTO[] = [];
    const changesByGroup = new Map<MuscleGroup, number[]>();

    for (const [exerciseId, sets] of Array.from(byExercise.entries())) {
      const sample = sets[0];
      if (!sample) continue;

      const group = groupOf(sample.primaryMuscle);
      const measure = measureOf(sample.exerciseType, sets);
      if (!group || !measure) continue;

      // Se compara con la última semana anterior en que apareció, con la misma métrica
      const previous = previousMeasures.get(exerciseId);
      const reference =
        previous && previous.metric === measure.metric && previous.value > 0 ? previous : null;

      let changePercent: number | null = null;
      let status: PerformanceStatus = isDeload ? "deload" : "no_reference";

      if (reference) {
        changePercent = ((measure.value - reference.value) / reference.value) * 100;
        if (!isDeload) {
          status = classify(changePercent);
          changesByGroup.set(group, [...(changesByGroup.get(group) ?? []), changePercent]);
        }
      }

      exercises.push({
        exerciseId,
        name: sample.exerciseName,
        group,
        metric: measure.metric,
        value: round1(measure.value),
        previousValue: reference ? round1(reference.value) : null,
        changePercent: changePercent === null ? null : round1(changePercent),
        status,
      });

      // La semana de descarga no sirve de referencia ni de evolución
      if (!isDeload) {
        previousMeasures.set(exerciseId, measure);
        const seen: SeenMeasure = {
          ...measure,
          week: planned.weekNumber,
          name: sample.exerciseName,
          group,
        };
        if (!firstSeen.has(exerciseId)) firstSeen.set(exerciseId, seen);
        lastSeen.set(exerciseId, seen);
      }
    }

    // Series por grupo contra el objetivo de la semana
    const groups: GroupWeekProgressDTO[] = MUSCLE_GROUPS.map((group) => {
      const groupRecords = weekRecords.filter((record) => groupOf(record.primaryMuscle) === group);
      const sets = groupRecords.length;

      let performance: PerformanceStatus = "none";
      if (sets > 0) {
        const changes = changesByGroup.get(group) ?? [];
        if (isDeload) {
          performance = "deload";
        } else if (changes.length > 0) {
          performance = classify(changes.reduce((sum, change) => sum + change, 0) / changes.length);
        } else {
          performance = "no_reference";
        }
      }

      return {
        group,
        sets,
        target: planned.setsPerGroup,
        sessions: new Set(groupRecords.map((record) => record.sessionId)).size,
        performance,
      };
    });

    const totalSets = groups.reduce((sum, item) => sum + item.sets, 0);
    const cappedSets = groups.reduce((sum, item) => sum + Math.min(item.sets, item.target), 0);
    const plannedSets = planned.setsPerGroup * MUSCLE_GROUPS.length;

    weeks.push({
      weekNumber: planned.weekNumber,
      phase: planned.phase,
      startsAt: new Date(startedAt.getTime() + (planned.weekNumber - 1) * WEEK_MS),
      endsAt: new Date(startedAt.getTime() + planned.weekNumber * WEEK_MS),
      targetSetsPerGroup: planned.setsPerGroup,
      totalSets,
      completionPercent: plannedSets === 0 ? 0 : round1((cappedSets / plannedSets) * 100),
      untouchedGroups: groups.filter((item) => item.sets === 0).map((item) => item.group),
      groups,
      exercises,
    });
  }

  return {
    mesocycleId: input.mesocycleId,
    status: input.status,
    currentWeekNumber: input.currentWeekNumber,
    weeks,
    summary: input.status === "completed" ? buildSummary(plan, weeks, firstSeen, lastSeen) : null,
  };
}