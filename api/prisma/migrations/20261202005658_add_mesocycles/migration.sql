-- CreateTable
CREATE TABLE "Mesocycle" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'active',
    "totalWeeks" INTEGER NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),

    CONSTRAINT "Mesocycle_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MesocycleWeek" (
    "id" TEXT NOT NULL,
    "mesocycleId" TEXT NOT NULL,
    "weekNumber" INTEGER NOT NULL,
    "phase" TEXT NOT NULL,
    "setsPerGroup" INTEGER NOT NULL,
    "targetRir" INTEGER NOT NULL,
    "targetRpe" INTEGER NOT NULL,

    CONSTRAINT "MesocycleWeek_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Mesocycle_userId_status_idx" ON "Mesocycle"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "MesocycleWeek_mesocycleId_weekNumber_key" ON "MesocycleWeek"("mesocycleId", "weekNumber");

-- AddForeignKey
ALTER TABLE "Mesocycle" ADD CONSTRAINT "Mesocycle_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MesocycleWeek" ADD CONSTRAINT "MesocycleWeek_mesocycleId_fkey" FOREIGN KEY ("mesocycleId") REFERENCES "Mesocycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
