import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createSession } from "@/lib/auth";

export async function POST() {
  try {
    const randomGuestNum = Math.floor(1000 + Math.random() * 9000);
    const guestUser = await prisma.user.create({
      data: {
        penName: `Guest_${randomGuestNum}`,
        country: "Wanderer",
        countryCode: "OTHER",
        authType: "GUEST",
        credibilityScore: 100,
        gratitudeCount: 0,
      },
    });

    await createSession(guestUser.id);

    return NextResponse.json({
      success: true,
      user: {
        id: guestUser.id,
        penName: guestUser.penName,
        country: guestUser.country,
        countryCode: guestUser.countryCode,
        authType: "GUEST",
        credibilityScore: 100,
        gratitudeCount: 0,
        createdAt: guestUser.createdAt.toISOString(),
        isGuest: true,
      },
    });
  } catch (error) {
    console.error("POST /api/auth/guest error:", error);
    return NextResponse.json({ error: "Failed to create guest session" }, { status: 500 });
  }
}
