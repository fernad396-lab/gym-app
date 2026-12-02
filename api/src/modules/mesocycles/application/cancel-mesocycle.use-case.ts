import { ForbiddenError, NotFoundError } from "../../../shared/errors/AppError";
import { toMesocycleDTO, type MesocycleDTO } from "./mesocycle.dto";
import type { MesocycleModulePorts } from "./ports";

export function cancelMesocycle(ports: MesocycleModulePorts) {
  return async (userId: string, mesocycleId: string): Promise<MesocycleDTO> => {
    const mesocycle = await ports.mesocycleRepository.findById(mesocycleId);
    if (!mesocycle) {
      throw new NotFoundError("No existe ese mesociclo");
    }
    if (mesocycle.userId !== userId) {
      throw new ForbiddenError("Este mesociclo no te pertenece");
    }

    if (mesocycle.status !== "active") {
      return toMesocycleDTO(mesocycle);
    }

    const cancelled = await ports.mesocycleRepository.cancel(mesocycleId, new Date());
    return toMesocycleDTO(cancelled);
  };
}