import type { Request, Response } from "express";
import { z } from "zod";
import { ValidationError } from "../../../shared/errors/AppError";
import type { cancelMesocycle } from "../application/cancel-mesocycle.use-case";
import type { createMesocycle } from "../application/create-mesocycle.use-case";
import type { getCurrentMesocycle } from "../application/get-current-mesocycle.use-case";
import { DEFAULT_WEEKS, MAX_WEEKS, MIN_WEEKS } from "../application/mesocycle-plan";
import type { getMesocycleProgress } from "../application/get-mesocycle-progress.use-case";

const weeksMessage = `weeks debe ser un entero entre ${MIN_WEEKS} y ${MAX_WEEKS}`;

const createSchema = z.object({
  weeks: z
    .number({ invalid_type_error: weeksMessage })
    .int(weeksMessage)
    .min(MIN_WEEKS, weeksMessage)
    .max(MAX_WEEKS, weeksMessage)
    .default(DEFAULT_WEEKS),
});

export function createMesocyclesController(deps: {
  createMesocycle: ReturnType<typeof createMesocycle>;
  getCurrentMesocycle: ReturnType<typeof getCurrentMesocycle>;
  cancelMesocycle: ReturnType<typeof cancelMesocycle>;
  getMesocycleProgress: ReturnType<typeof getMesocycleProgress>;
}) {
  return {
    async create(req: Request, res: Response) {
      const parsed = createSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        throw new ValidationError(parsed.error.issues[0]?.message ?? "Body inválido");
      }
      const mesocycle = await deps.createMesocycle(req.userId as string, parsed.data.weeks);
      res.status(201).json(mesocycle);
    },

    async current(req: Request, res: Response) {
      const mesocycle = await deps.getCurrentMesocycle(req.userId as string);
      res.json(mesocycle);
    },

    async cancel(req: Request, res: Response) {
      const mesocycle = await deps.cancelMesocycle(req.userId as string, req.params.mesocycleId as string);
      res.json(mesocycle);
    },

        async progress(req: Request, res: Response) {
      const progress = await deps.getMesocycleProgress(req.userId as string, req.params.mesocycleId as string);
      res.json(progress);
    },
  };
}