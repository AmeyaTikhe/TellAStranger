import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

const VALID_CATEGORIES = [
  "HARASSMENT",
  "HATE_SPEECH",
  "THREATS",
  "BULLYING",
  "EXPLICIT_ABUSE",
  "SPAM",
  "MISINFORMATION",
  "OTHER",
];

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to submit a report" },
        { status: 401 }
      );
    }

    if (user.isGuest) {
      return NextResponse.json(
        { error: "Please log in to report content" },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { targetType, targetId, category, details } = body;

    if (!["NOTE", "COMMENT"].includes(targetType) || !targetId) {
      return NextResponse.json({ error: "Invalid target" }, { status: 400 });
    }

    if (!VALID_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    // Rate-limit: Check if user has filed more than 5 reports in the last hour
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentReportsCount = await prisma.report.count({
      where: {
        reporterId: user.id,
        createdAt: { gte: oneHourAgo },
      },
    });

    if (recentReportsCount >= 5) {
      return NextResponse.json(
        { error: "Reporting limit reached for this hour. Thank you for keeping the space safe." },
        { status: 429 }
      );
    }

    // Check if user already reported this specific item
    const existingReport = await prisma.report.findFirst({
      where: {
        reporterId: user.id,
        targetId,
      },
    });

    if (existingReport) {
      return NextResponse.json(
        { error: "You have already submitted a report for this content. Our moderation team reviews all reports." },
        { status: 409 }
      );
    }

    // Create report without automatically penalizing author
    const report = await prisma.report.create({
      data: {
        reporterId: user.id,
        targetType,
        targetId,
        category,
        details: details ? details.substring(0, 500) : null,
      },
    });

    return NextResponse.json({
      success: true,
      message:
        "Thank you for your report. Our community team prioritizes genuine harm prevention while protecting honest emotional sharing.",
      reportId: report.id,
    });
  } catch (error) {
    console.error("POST /api/reports error:", error);
    return NextResponse.json({ error: "Failed to submit report" }, { status: 500 });
  }
}
