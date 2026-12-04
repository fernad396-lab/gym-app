import { ForbiddenError, NotFoundError } from "../../../shared/errors/AppError";
import { computeMesocycleProgress } from "./compute-mesocycle-progress";
import { currentWeekNumber, mesocycleEndsAt } from "./mesocycle-plan";
import { toMesocycleDTO } from "./mesocycle.dto";
import type { MesocycleProgressDTO } from "./mesocycle-progress.dto";
import type { MesocycleModulePorts } from "./ports";

export function getMesocycleProgress(ports: MesocycleModulePorts) {
  return async (userId: string, mesocycleId: string): Promise<MesocycleProgressDTO> => {
    const mesocycle = await ports.mesocycleRepository.findById(mesocycleId);
    if (!mesocycle) {
      throw new NotFoundError("No existe ese mesociclo");
    }
    if (mesocycle.userId !== userId) {
      throw new ForbiddenError("Este mesociclo no te pertenece");
    }

    const now = new Date();
    const overview = toMesocycleDTO(mesocycle, now);

    // Un plan cancelado se evalúa hasta el momento en que se canceló
    const reference = overview.status === "cancelled" ? (mesocycle.endedAt ?? now) : now;
    const lastWeek =
      currentWeekNumber(mesocycle.startedAt, mesocycle.totalWeeks, reference) ?? mesocycle.totalWeeks;

    const records = await ports.mesocycleRepository.listSetRecords(
      userId,
      mesocycle.startedAt,
      mesocycleEndsAt(mesocycle.startedAt, mesocycle.totalWeeks),
    );

    return computeMesocycleProgress({
      mesocycleId: mesocycle.id,
      status: overview.status,
      startedAt: mesocycle.startedAt,
      plan: overview.weeks,
      lastWeek,
      currentWeekNumber: overview.currentWeekNumber,
      records,
    });
  };
}