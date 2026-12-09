import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import { generateRandomPenName } from "@/lib/randomUsername";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, email, password, penName, country, countryCode } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const cleanEmail = email.trim().toLowerCase();

    // 1. SIGNUP
    if (action === "signup") {
      const existingUser = await prisma.user.findFirst({
        where: { email: cleanEmail },
      });

      if (existingUser) {
        return NextResponse.json(
          { error: "An account already exists with this email. Please log in." },
          { status: 409 }
        );
      }

      // Automatically assign random pen name if not provided
      let assignedPenName = penName?.trim() || generateRandomPenName();

      // Ensure pen name uniqueness
      let attempts = 0;
      while (attempts < 5) {
        const check = await prisma.user.findUnique({ where: { penName: assignedPenName } });
        if (!check) break;
        assignedPenName = generateRandomPenName();
        attempts++;
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const user = await prisma.user.create({
        data: {
          penName: assignedPenName,
          email: cleanEmail,
          passwordHash,
          country: country || "Earth",
          countryCode: countryCode || "OTHER",
          authType: "EMAIL",
          credibilityScore: 100,
          gratitudeCount: 0,
        },
      });

      await createSession(user.id);

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          penName: user.penName,
          country: user.country,
          countryCode: user.countryCode,
          authType: user.authType,
          gratitudeCount: user.gratitudeCount,
          createdAt: user.createdAt.toISOString(),
          isGuest: false,
        },
      });
    }

    // 2. LOGIN
    if (action === "login") {
      const user = await prisma.user.findFirst({
        where: {
          OR: [{ email: cleanEmail }, { penName: email.trim() }],
        },
      });

      if (!user || !user.passwordHash) {
        return NextResponse.json(
          { error: "Invalid credentials. Please check your email and password." },
          { status: 401 }
        );
      }

      const isMatch = await bcrypt.compare(password, user.passwordHash);
      if (!isMatch) {
        return NextResponse.json(
          { error: "Invalid credentials. Please check your email and password." },
          { status: 401 }
        );
      }

      if (user.isBanned) {
        return NextResponse.json(
          { error: "This account has been suspended." },
          { status: 403 }
        );
      }

      await createSession(user.id);

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          penName: user.penName,
          country: user.country,
          countryCode: user.countryCode,
          authType: user.authType,
          gratitudeCount: user.gratitudeCount,
          createdAt: user.createdAt.toISOString(),
          isGuest: false,
        },
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("POST /api/auth/paper-hearts error:", error);
    return NextResponse.json({ error: "Authentication failed" }, { status: 500 });
  }
}
