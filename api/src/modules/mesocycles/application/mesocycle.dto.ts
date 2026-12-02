import type { Mesocycle } from "../domain/mesocycle.entity";
import {
  changeVsPreviousWeek,
  currentWeekNumber,
  mesocycleEndsAt,
  type MesocyclePhase,
  type PlannedWeek,
  type WeekChange,
} from "./mesocycle-plan";

export interface MesocycleDTO {
  id: string;
  status: "active" | "completed" | "cancelled";
  startedAt: Date;
  endsAt: Date;
  totalWeeks: number;
  currentWeekNumber: number | null;
  weeks: PlannedWeek[];
  changeVsPreviousWeek: WeekChange | null;
}

function normalizeStatus(status: string, expired: boolean): MesocycleDTO["status"] {
  if (status === "cancelled") return "cancelled";
  if (status === "completed" || expired) return "completed";
  return "active";
}

export function toMesocycleDTO(mesocycle: Mesocycle, now: Date = new Date()): MesocycleDTO {
  const weeks: PlannedWeek[] = [...mesocycle.weeks]
    .sort((a, b) => a.weekNumber - b.weekNumber)
    .map((week) => ({
      weekNumber: week.weekNumber,
      phase: week.phase as MesocyclePhase,
      setsPerGroup: week.setsPerGroup,
      targetRir: week.targetRir,
      targetRpe: week.targetRpe,
    }));

  const isActive = mesocycle.status === "active";
  const weekNumber = isActive ? currentWeekNumber(mesocycle.startedAt, mesocycle.totalWeeks, now) : null;
  const expired = isActive && weekNumber === null;

  return {
    id: mesocycle.id,
    status: normalizeStatus(mesocycle.status, expired),
    startedAt: mesocycle.startedAt,
    endsAt: mesocycleEndsAt(mesocycle.startedAt, mesocycle.totalWeeks),
    totalWeeks: mesocycle.totalWeeks,
    currentWeekNumber: weekNumber,
    weeks,
    changeVsPreviousWeek: changeVsPreviousWeek(weeks, weekNumber),
  };
}