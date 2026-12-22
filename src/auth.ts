import NextAuth, { type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Discord from "next-auth/providers/discord";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { isAdminEmail } from "@/lib/auth/admin";
import { getProviderAvailability } from "@/lib/auth/providers";
import { ensureUserRecords } from "@/lib/auth/sync-user";

const demoCredentialsSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  name: z.string().trim().min(2).max(60).optional(),
});

function buildProviders(): NextAuthConfig["providers"] {
  const availability = getProviderAvailability();
  const providers: NextAuthConfig["providers"] = [];

  if (availability.google) {
    providers.push(
      Google({
        clientId: process.env.AUTH_GOOGLE_ID,
        clientSecret: process.env.AUTH_GOOGLE_SECRET,
      }),
    );
  }

  if (availability.discord) {
    providers.push(
      Discord({
        clientId: process.env.AUTH_DISCORD_ID,
        clientSecret: process.env.AUTH_DISCORD_SECRET,
      }),
    );
  }

  if (availability.demo) {
    providers.push(
      Credentials({
        id: "demo",
        name: "Demo",
        credentials: {
          email: { label: "Email", type: "email" },
          name: { label: "Name", type: "text" },
        },
        async authorize(rawCredentials) {
          const parsed = demoCredentialsSchema.safeParse(rawCredentials);
          if (!parsed.success) return null;

          const email = parsed.data.email;
          const existing = await prisma.user.findUnique({
            where: { email },
            include: { accounts: { select: { id: true }, take: 1 } },
          });

          // OAuth akkauntini demo kirish orqali egallab bo‘lmaydi.
          if (existing && existing.accounts.length > 0) return null;

          if (existing) {
            const role = isAdminEmail(email) ? "ADMIN" : existing.role;
            const updated = await prisma.user.update({
              where: { id: existing.id },
              data: {
                role,
                name: existing.name ?? parsed.data.name ?? email.split("@")[0] ?? "User",
              },
            });
            await ensureUserRecords(updated.id);
            return {
              id: updated.id,
              email: updated.email,
              name: updated.name,
              image: updated.image,
              role: updated.role,
            };
          }

          const fallbackName = parsed.data.name ?? email.split("@")[0] ?? "User";
          const created = await prisma.user.create({
            data: {
              email,
              name: fallbackName,
              role: isAdminEmail(email) ? "ADMIN" : "USER",
              stats: { create: {} },
            },
          });
          return {
            id: created.id,
            email: created.email,
            name: created.name,
            image: created.image,
            role: created.role,
          };
        },
      }),
    );
  }

  return providers;
}

export const authConfig: NextAuthConfig = {
  adapter: PrismaAdapter(prisma),
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 kun
  },
  trustHost: true,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: buildProviders(),
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        const synced = await ensureUserRecords(user.id);
        token.id = user.id;
        token.role = synced?.role ?? "USER";
      }
      return token;
    },
    async session({ session, token }) {
      const userId = (token.id ?? token.sub) as string | undefined;
      if (session.user && userId) {
        session.user.id = userId;
        session.user.role = token.role === "ADMIN" ? "ADMIN" : "USER";
      }
      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (user.id) await ensureUserRecords(user.id);
    },
  },
};

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig);
