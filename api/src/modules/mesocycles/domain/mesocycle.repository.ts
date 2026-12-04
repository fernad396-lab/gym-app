import type { Mesocycle, MesocycleSetRecord, NewMesocycleWeek } from "./mesocycle.entity";

export interface MesocycleRepository {
  findCurrent(userId: string): Promise<Mesocycle | null>;
  findById(mesocycleId: string): Promise<Mesocycle | null>;
  create(userId: string, weeks: NewMesocycleWeek[]): Promise<Mesocycle>;
  markCompleted(mesocycleId: string, endedAt: Date): Promise<Mesocycle>;
  cancel(mesocycleId: string, endedAt: Date): Promise<Mesocycle>;
  listSetRecords(userId: string, from: Date, to: Date): Promise<MesocycleSetRecord[]>;
}