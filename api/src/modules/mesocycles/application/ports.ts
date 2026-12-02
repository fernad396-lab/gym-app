import type { MesocycleRepository } from "../domain/mesocycle.repository";

export interface MesocycleModulePorts {
  mesocycleRepository: MesocycleRepository;
}