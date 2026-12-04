import type { PrismaClient } from "@prisma/client";
import type { MesocycleRepository } from "../domain/mesocycle.repository";
import type { Mesocycle, MesocycleSetRecord, NewMesocycleWeek } from "../domain/mesocycle.entity";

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

    async listSetRecords(userId: string, from: Date, to: Date): Promise<MesocycleSetRecord[]> {
    const sets = await this.prisma.workoutSet.findMany({
      where: {
        workoutExercise: {
          session: { userId, finishedAt: { not: null }, startedAt: { gte: from, lt: to } },
        },
      },
      select: {
        weightKg: true,
        reps: true,
        durationSeconds: true,
        workoutExercise: {
          select: {
            sessionId: true,
            session: { select: { startedAt: true } },
            exercise: { select: { id: true, nameEs: true, exerciseType: true, primaryMuscle: true } },
          },
        },
      },
    });

    return sets.map((set) => ({
      sessionId: set.workoutExercise.sessionId,
      performedAt: set.workoutExercise.session.startedAt,
      exerciseId: set.workoutExercise.exercise.id,
      exerciseName: set.workoutExercise.exercise.nameEs,
      exerciseType: set.workoutExercise.exercise.exerciseType,
      primaryMuscle: set.workoutExercise.exercise.primaryMuscle,
      weightKg: set.weightKg,
      reps: set.reps,
      durationSeconds: set.durationSeconds,
    }));
  }
}