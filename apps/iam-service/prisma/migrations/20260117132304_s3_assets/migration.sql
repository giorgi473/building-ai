-- AlterTable
ALTER TABLE "Organization" ADD COLUMN     "logoKey" TEXT,
ADD COLUMN     "logoUrl" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "avatarKey" TEXT;
