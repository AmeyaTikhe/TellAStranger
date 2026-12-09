import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { reportId, action, reason } = body;

    if (!reportId || !["DISMISS", "REMOVE_CONTENT", "RESTRICT_USER"].includes(action)) {
      return NextResponse.json({ error: "Invalid moderation action" }, { status: 400 });
    }

    const report = await prisma.report.findUnique({
      where: { id: reportId },
    });

    if (!report) {
      return NextResponse.json({ error: "Report not found" }, { status: 404 });
    }

    if (action === "DISMISS") {
      // Dismiss false or invalid report without penalizing reported user
      await prisma.report.update({
        where: { id: reportId },
        data: {
          status: "REVIEWED_DISMISSED",
          reviewedAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        message: "Report reviewed and dismissed. Content remains visible.",
      });
    }

    if (action === "REMOVE_CONTENT") {
      // Remove content from feed
      if (report.targetType === "NOTE") {
        const note = await prisma.note.update({
          where: { id: report.targetId },
          data: {
            isRemoved: true,
            moderationReason: reason || "Violates community guidelines",
          },
        });

        // Deduct credibility from violating author (-15)
        await prisma.user.update({
          where: { id: note.authorId },
          data: { credibilityScore: { decrement: 15 } },
        });

        await prisma.credibilityHistory.create({
          data: {
            userId: note.authorId,
            change: -15,
            reason: "Note removed following verified community report",
          },
        });

        await prisma.notification.create({
          data: {
            userId: note.authorId,
            type: "MODERATION_UPDATE",
            title: "Content notice",
            message: `A note you published was removed following review: ${reason || "Violated community safety rules"}.`,
          },
        });
      } else if (report.targetType === "COMMENT") {
        const comment = await prisma.comment.update({
          where: { id: report.targetId },
          data: { isRemoved: true },
        });

        await prisma.user.update({
          where: { id: comment.authorId },
          data: { credibilityScore: { decrement: 15 } },
        });

        await prisma.credibilityHistory.create({
          data: {
            userId: comment.authorId,
            change: -15,
            reason: "Comment removed following verified community report",
          },
        });

        await prisma.notification.create({
          data: {
            userId: comment.authorId,
            type: "MODERATION_UPDATE",
            title: "Content notice",
            message: "A comment you posted was removed following review.",
          },
        });
      }

      await prisma.report.update({
        where: { id: reportId },
        data: {
          status: "REVIEWED_VALID",
          reviewedAt: new Date(),
        },
      });

      return NextResponse.json({
        success: true,
        message: "Content removed and violation recorded.",
      });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("POST /api/moderation/action error:", error);
    return NextResponse.json({ error: "Moderation action failed" }, { status: 500 });
  }
}
