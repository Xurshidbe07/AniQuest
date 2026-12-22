import { prisma } from "@/lib/db/prisma";
import { isAdminEmail } from "./admin";

/**
 * Har bir foydalanuvchi uchun user_stats yozuvini kafolatlaydi va
 * ADMIN_EMAILS ro‘yxatidagi emaillarga ADMIN rolini beradi.
 */
export async function ensureUserRecords(userId: string) {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) return null;

  let user = existing;
  if (isAdminEmail(existing.email) && existing.role !== "ADMIN") {
    user = await prisma.user.update({
      where: { id: existing.id },
      data: { role: "ADMIN" },
    });
  }

  await prisma.userStats.upsert({
    where: { userId: existing.id },
    update: {},
    create: { userId: existing.id },
  });

  return user;
}
