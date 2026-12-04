import type { MuscleGroup } from "../../workouts/application/muscle-balance.dto";
import type { MesocycleDTO } from "./mesocycle.dto";
import type { MesocyclePhase } from "./mesocycle-plan";

export type PerformanceStatus = "up" | "maintained" | "down" | "deload" | "no_reference" | "none";
export type PerformanceMetric = "estimated_1rm" | "reps" | "duration";
export type MesocycleRating = "excellent" | "good" | "fair" | "low";

export interface GroupWeekProgressDTO {
  group: MuscleGroup;
  sets: number;
  target: number;
  sessions: number;
  performance: PerformanceStatus;
}

export interface ExerciseWeekPerformanceDTO {
  exerciseId: string;
  name: string;
  group: MuscleGroup;
  metric: PerformanceMetric;
  value: number;
  previousValue: number | null;
  changePercent: number | null;
  status: PerformanceStatus;
}

export interface WeekProgressDTO {
  weekNumber: number;
  phase: MesocyclePhase;
  startsAt: Date;
  endsAt: Date;
  targetSetsPerGroup: number;
  totalSets: number;
  completionPercent: number;
  untouchedGroups: MuscleGroup[];
  groups: GroupWeekProgressDTO[];
  exercises: ExerciseWeekPerformanceDTO[];
}

export interface ExerciseEvolutionDTO {
  exerciseId: string;
  name: string;
  group: MuscleGroup;
  metric: PerformanceMetric;
  firstWeek: number;
  lastWeek: number;
  firstValue: number;
  lastValue: number;
  changePercent: number;
  status: "up" | "maintained" | "down";
}

export interface MesocycleSummaryDTO {
  totalSets: number;
  plannedSets: number;
  adherencePercent: number;
  groupsWorked: MuscleGroup[];
  groupsUntouched: MuscleGroup[];
  improved: number;
  maintained: number;
  declined: number;
  evolution: ExerciseEvolutionDTO[];
  rating: MesocycleRating;
}

export interface MesocycleProgressDTO {
  mesocycleId: string;
  status: MesocycleDTO["status"];
  currentWeekNumber: number | null;
  weeks: WeekProgressDTO[];
  summary: MesocycleSummaryDTO | null;
}