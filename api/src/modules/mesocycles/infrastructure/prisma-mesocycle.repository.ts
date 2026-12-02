import type { PrismaClient } from "@prisma/client";
import type { Mesocycle, NewMesocycleWeek } from "../domain/mesocycle.entity";
import type { MesocycleRepository } from "../domain/mesocycle.repository";

const mesocycleInclude = {
  weeks: { orderBy: { weekNumber: "asc" as const } },
};

export class PrismaMesocycleRepository implements MesocycleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  findCurrent(userId: string): Promise<Mesocycle | null> {
    return this.prisma.mesocycle.findFirst({
      where: { userId, status: "active" },
      orderBy: { startedAt: "desc" },
      include: mesocycleInclude,
    });
  }

  findById(mesocycleId: string): Promise<Mesocycle | null> {
    return this.prisma.mesocycle.findUnique({
      where: { id: mesocycleId },
      include: mesocycleInclude,
    });
  }

  create(userId: string, weeks: NewMesocycleWeek[]): Promise<Mesocycle> {
    return this.prisma.mesocycle.create({
      data: {
        userId,
        totalWeeks: weeks.length,
        weeks: { create: weeks },
      },
      include: mesocycleInclude,
    });
  }

  markCompleted(mesocycleId: string, endedAt: Date): Promise<Mesocycle> {
    return this.prisma.mesocycle.update({
      where: { id: mesocycleId },
      data: { status: "completed", endedAt },
      include: mesocycleInclude,
    });
  }

  cancel(mesocycleId: string, endedAt: Date): Promise<Mesocycle> {
    return this.prisma.mesocycle.update({
      where: { id: mesocycleId },
      data: { status: "cancelled", endedAt },
      include: mesocycleInclude,
    });
  }
}