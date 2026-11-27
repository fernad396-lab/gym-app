export type MuscleGroup = "chest" | "back" | "legs" | "shoulders" | "arms" | "core";

export interface MuscleGroupBalanceDTO {
  group: MuscleGroup;
  sets: number;
  percentage: number;
}

export interface MuscleBalanceDTO {
  periodDays: number;
  totalSets: number;
  groups: MuscleGroupBalanceDTO[];
  neglected: MuscleGroup[];
}