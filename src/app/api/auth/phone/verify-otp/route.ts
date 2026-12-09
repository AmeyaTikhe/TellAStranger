import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { verifyOtp } from "@/lib/otpStore";
import { createSession } from "@/lib/auth";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone, code, penName, country, countryCode } = body;

    if (!phone || !code) {
      return NextResponse.json(
        { error: "Phone number and verification code are required" },
        { status: 400 }
      );
    }

    const cleanPhone = phone.replace(/[^\d+]/g, "");
    const verification = verifyOtp(cleanPhone, code);

    if (!verification.valid) {
      return NextResponse.json({ error: verification.reason }, { status: 400 });
    }

    // Phone hash for privacy protection
    const phoneHash = crypto.createHash("sha256").update(cleanPhone).digest("hex");

    let user = await prisma.user.findFirst({
      where: {
        authIdentifier: phoneHash,
        authType: "PHONE",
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

    // New user registration
    if (!penName || penName.trim().length < 3 || penName.trim().length > 25) {
      return NextResponse.json(
        { error: "Pen name must be between 3 and 25 characters" },
        { status: 400 }
      );
    }

    const existingPenName = await prisma.user.findUnique({
      where: { penName: penName.trim() },
    });

    if (existingPenName) {
      return NextResponse.json(
        { error: "This pen name is already chosen. Please choose another one." },
        { status: 409 }
      );
    }

    user = await prisma.user.create({
      data: {
        penName: penName.trim(),
        country: country || "Earth",
        countryCode: countryCode || "OTHER",
        authType: "PHONE",
        authIdentifier: phoneHash,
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
    console.error("POST /api/auth/phone/verify-otp error:", error);
    return NextResponse.json({ error: "Failed to verify code" }, { status: 500 });
  }
}
