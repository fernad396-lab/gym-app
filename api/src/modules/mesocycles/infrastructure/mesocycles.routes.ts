import { Router } from "express";
import { prisma } from "../../../shared/db/prismaClient";
import { asyncHandler } from "../../../shared/http/asyncHandler";
import { createAuthMiddleware } from "../../users/infrastructure/auth.middleware";
import { usersModule } from "../../users/infrastructure/composition";
import { cancelMesocycle } from "../application/cancel-mesocycle.use-case";
import { createMesocycle } from "../application/create-mesocycle.use-case";
import { getCurrentMesocycle } from "../application/get-current-mesocycle.use-case";
import type { MesocycleModulePorts } from "../application/ports";
import { createMesocyclesController } from "./mesocycles.controller";
import { PrismaMesocycleRepository } from "./prisma-mesocycle.repository";
import { getMesocycleProgress } from "../application/get-mesocycle-progress.use-case";

const ports: MesocycleModulePorts = {
  mesocycleRepository: new PrismaMesocycleRepository(prisma),
};

const controller = createMesocyclesController({
  createMesocycle: createMesocycle(ports),
  getCurrentMesocycle: getCurrentMesocycle(ports),
  cancelMesocycle: cancelMesocycle(ports),
  getMesocycleProgress: getMesocycleProgress(ports),
});

const authMiddleware = createAuthMiddleware(usersModule.ports.tokenService);

export const mesocyclesRouter = Router();
mesocyclesRouter.use(authMiddleware);

mesocyclesRouter.post("/", asyncHandler(controller.create));
mesocyclesRouter.get("/current", asyncHandler(controller.current));
mesocyclesRouter.post("/:mesocycleId/cancel", asyncHandler(controller.cancel));
mesocyclesRouter.get("/:mesocycleId/progress", asyncHandler(controller.progress));