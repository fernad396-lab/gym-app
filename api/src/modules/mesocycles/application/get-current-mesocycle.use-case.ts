import { mesocycleEndsAt } from "./mesocycle-plan";
import { toMesocycleDTO, type MesocycleDTO } from "./mesocycle.dto";
import type { MesocycleModulePorts } from "./ports";

export function getCurrentMesocycle(ports: MesocycleModulePorts) {
  return async (userId: string): Promise<MesocycleDTO | null> => {
    const now = new Date();
    const mesocycle = await ports.mesocycleRepository.findCurrent(userId);
    if (!mesocycle) {
      return null;
    }

    const endsAt = mesocycleEndsAt(mesocycle.startedAt, mesocycle.totalWeeks);
    if (mesocycle.status === "active" && now >= endsAt) {
      await ports.mesocycleRepository.markCompleted(mesocycle.id, endsAt);
      mesocycle.status = "completed";
      mesocycle.endedAt = endsAt;
    }

    return toMesocycleDTO(mesocycle, now);
  };
}