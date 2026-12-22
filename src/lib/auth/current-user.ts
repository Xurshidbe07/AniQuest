import "server-only";
import { cache } from "react";
import { auth } from "@/auth";
import { prisma } from "@/lib/db/prisma";

export type CurrentUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  locale: "uz" | "ru" | "en";
  role: "USER" | "ADMIN";
  isAdmin: boolean;
  createdAt: Date;
};

/** Sessiyadagi foydalanuvchini bazadan yangilab qaytaradi (rol tokenga emas, DBga ishonamiz). */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || !user.email) return null;

  return {
    id: user.id,
    name: user.name ?? user.email.split("@")[0] ?? "User",
    email: user.email,
    image: user.image,
    locale: user.locale,
    role: user.role,
    isAdmin: user.role === "ADMIN",
    createdAt: user.createdAt,
  };
});
