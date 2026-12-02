/*
  Warnings:

  - A unique constraint covering the columns `[reporterId,commentId]` on the table `content_flags` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "content_flags_reporterId_commentId_key" ON "content_flags"("reporterId", "commentId");
