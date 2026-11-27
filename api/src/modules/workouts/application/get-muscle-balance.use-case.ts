import { computeMuscleBalance, NEGLECT_DAYS } from "./compute-muscle-balance";
import type { MuscleBalanceDTO } from "./muscle-balance.dto";
import type { WorkoutModulePorts } from "./ports";

const DAY_MS = 24 * 60 * 60 * 1000;

export function getMuscleBalance(ports: WorkoutModulePorts) {
  return async (userId: string): Promise<MuscleBalanceDTO> => {
    const now = new Date();
    const since = new Date(now.getTime() - NEGLECT_DAYS * DAY_MS);

    const records = await ports.workoutRepository.listMuscleSetRecords(userId, since);

    return computeMuscleBalance(records, now);
  };
}