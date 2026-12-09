import { cookies } from "next/headers";
import prisma from "./prisma";
import crypto from "crypto";

const SESSION_COOKIE_NAME = "tas_session";
const SESSION_EXPIRY_DAYS = 30;

export interface SafeUser {
  id: string;
  penName: string;
  country: string;
  countryCode: string;
  authType: "GOOGLE" | "PHONE" | "GUEST";
  credibilityScore: number;
  gratitudeCount: number;
  createdAt: string;
  isGuest: boolean;
}

export function generateToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export async function createSession(userId: string): Promise<string> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * SESSION_EXPIRY_DAYS);

  await prisma.session.create({
    data: {
      userId,
      token,
      expiresAt,
    },
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

export async function destroySession(): Promise<void> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      await prisma.session.deleteMany({ where: { token } });
      cookieStore.delete(SESSION_COOKIE_NAME);
    }
  } catch (error) {
    console.error("Error destroying session:", error);
  }
}

export async function getCurrentUser(): Promise<SafeUser | null> {
  try {
    let cookieStore;
    try {
      cookieStore = await cookies();
    } catch {
      return null;
    }
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const session = await prisma.session.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!session || session.expiresAt < new Date()) {
      return null;
    }

    if (session.user.isBanned) {
      return null;
    }

    return {
      id: session.user.id,
      penName: session.user.penName,
      country: session.user.country,
      countryCode: session.user.countryCode,
      authType: session.user.authType as "GOOGLE" | "PHONE" | "GUEST",
      credibilityScore: session.user.credibilityScore,
      gratitudeCount: session.user.gratitudeCount,
      createdAt: session.user.createdAt.toISOString(),
      isGuest: session.user.authType === "GUEST",
    };
  } catch (error) {
    console.error("Error getting current user:", error);
    return null;
  }
}
