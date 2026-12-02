import { ConflictError } from "../../../shared/errors/AppError";
import { generateMesocyclePlan, mesocycleEndsAt } from "./mesocycle-plan";
import { toMesocycleDTO, type MesocycleDTO } from "./mesocycle.dto";
import type { MesocycleModulePorts } from "./ports";

export function createMesocycle(ports: MesocycleModulePorts) {
  return async (userId: string, totalWeeks: number): Promise<MesocycleDTO> => {
    const now = new Date();
    const current = await ports.mesocycleRepository.findCurrent(userId);

    if (current) {
      const endsAt = mesocycleEndsAt(current.startedAt, current.totalWeeks);
      if (now < endsAt) {
        throw new ConflictError("Ya tenés un mesociclo en curso");
      }
      await ports.mesocycleRepository.markCompleted(current.id, endsAt);
    }

    const mesocycle = await ports.mesocycleRepository.create(userId, generateMesocyclePlan(totalWeeks));
    return toMesocycleDTO(mesocycle, now);
  };
}