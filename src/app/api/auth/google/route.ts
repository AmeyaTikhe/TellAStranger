import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createSession } from "@/lib/auth";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, googleId, penName, country, countryCode, demoUserId } = body;

    // Direct demo login convenience
    if (demoUserId) {
      const demoUser = await prisma.user.findUnique({ where: { id: demoUserId } });
      if (demoUser) {
        await createSession(demoUser.id);
        return NextResponse.json({
          success: true,
          user: {
            id: demoUser.id,
            penName: demoUser.penName,
            country: demoUser.country,
            countryCode: demoUser.countryCode,
            authType: demoUser.authType,
            credibilityScore: demoUser.credibilityScore,
            gratitudeCount: demoUser.gratitudeCount,
            createdAt: demoUser.createdAt.toISOString(),
            isGuest: false,
          },
        });
      }
    }

    if (!email && !googleId) {
      return NextResponse.json(
        { error: "Google account identifier required" },
        { status: 400 }
      );
    }

    // Hash email/identifier for privacy - NEVER stored as plain text
    const identifierHash = crypto
      .createHash("sha256")
      .update(email || googleId)
      .digest("hex");

    let user = await prisma.user.findFirst({
      where: {
        authIdentifier: identifierHash,
        authType: "GOOGLE",
      },
    });

    if (user) {
      // Existing user logging in
      await createSession(user.id);
      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          penName: user.penName,
          country: user.country,
          countryCode: user.countryCode,
          authType: user.authType,
          credibilityScore: user.credibilityScore,
          gratitudeCount: user.gratitudeCount,
          createdAt: user.createdAt.toISOString(),
          isGuest: false,
        },
      });
    }

    // New user registration - requires penName and country
    if (!penName || penName.trim().length < 3 || penName.trim().length > 25) {
      return NextResponse.json(
        { error: "Pen name must be between 3 and 25 characters" },
        { status: 400 }
      );
    }

    // Check if pen name already taken
    const existingPenName = await prisma.user.findUnique({
      where: { penName: penName.trim() },
    });

    if (existingPenName) {
      return NextResponse.json(
        { error: "This pen name is already chosen by another stranger. Please choose a different one." },
        { status: 409 }
      );
    }

    user = await prisma.user.create({
      data: {
        penName: penName.trim(),
        country: country || "Earth",
        countryCode: countryCode || "OTHER",
        authType: "GOOGLE",
        authIdentifier: identifierHash,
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
        credibilityScore: user.credibilityScore,
        gratitudeCount: user.gratitudeCount,
        createdAt: user.createdAt.toISOString(),
        isGuest: false,
      },
    });
  } catch (error) {
    console.error("POST /api/auth/google error:", error);
    return NextResponse.json({ error: "Failed to authenticate with Google" }, { status: 500 });
  }
}
