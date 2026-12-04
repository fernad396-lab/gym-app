export interface MesocycleWeek {
  id: string;
  mesocycleId: string;
  weekNumber: number;
  phase: string;
  setsPerGroup: number;
  targetRir: number;
  targetRpe: number;
}

export interface Mesocycle {
  id: string;
  userId: string;
  status: string;
  totalWeeks: number;
  startedAt: Date;
  endedAt: Date | null;
  weeks: MesocycleWeek[];
}

export interface NewMesocycleWeek {
  weekNumber: number;
  phase: string;
  setsPerGroup: number;
  targetRir: number;
  targetRpe: number;
}

export interface MesocycleSetRecord {
  sessionId: string;
  performedAt: Date;
  exerciseId: string;
  exerciseName: string;
  exerciseType: string;
  primaryMuscle: string;
  weightKg: number | null;
  reps: number | null;
  durationSeconds: number | null;
}