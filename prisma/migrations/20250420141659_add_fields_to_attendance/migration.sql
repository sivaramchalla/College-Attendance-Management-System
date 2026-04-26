-- AlterTable
ALTER TABLE "Attendance" ADD COLUMN     "cameraId" TEXT,
ADD COLUMN     "duration" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "imagePath" TEXT;
