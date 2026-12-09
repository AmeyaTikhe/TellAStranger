import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (user.isGuest) {
      return NextResponse.json({
        score: 100,
        tier: "Visitor",
        history: [],
        isGuest: true,
      });
    }

    const history = await prisma.credibilityHistory.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });

    // Derive tier name (calm, non-gamified tier)
    let tier = "Strangeling";
    if (user.credibilityScore >= 130) tier = "Guiding Light";
    else if (user.credibilityScore >= 115) tier = "Warm Presence";
    else if (user.credibilityScore >= 100) tier = "Thoughtful Stranger";
    else tier = "Quiet Wanderer";

    return NextResponse.json({
      score: user.credibilityScore,
      tier,
      history: history.map((h) => ({
        id: h.id,
        change: h.change,
        reason: h.reason,
        createdAt: h.createdAt,
      })),
      isGuest: false,
    });
  } catch (error) {
    console.error("GET /api/credibility error:", error);
    return NextResponse.json({ error: "Failed to fetch credibility data" }, { status: 500 });
  }
}
