-- CreateTable
CREATE TABLE "Item" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "expiryDate" DATETIME NOT NULL,
    "bestBeforeDate" DATETIME,
    "price" REAL,
    "quantity" REAL,
    "quantityUnit" TEXT,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "photoUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" DATETIME
);

-- CreateTable
CREATE TABLE "NotificationRule" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "category" TEXT NOT NULL,
    "remindDaysBefore" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true
);

-- CreateTable
CREATE TABLE "AppSettings" (
    "id" TEXT NOT NULL PRIMARY KEY DEFAULT 'default',
    "notificationsEnabled" BOOLEAN NOT NULL DEFAULT true,
    "notifyHour" INTEGER NOT NULL DEFAULT 8
);

-- CreateIndex
CREATE UNIQUE INDEX "NotificationRule_category_key" ON "NotificationRule"("category");
