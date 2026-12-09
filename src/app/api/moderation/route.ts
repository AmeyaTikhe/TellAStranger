import { NextResponse, connection } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  await connection();
  try {
    const reports = await prisma.report.findMany({
      where: { status: "PENDING" },
      include: {
        reporter: {
          select: {
            id: true,
            penName: true,
            country: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    // Populate reported targets (notes or comments)
    const enrichedReports = await Promise.all(
      reports.map(async (r) => {
        let targetContent: string | null = null;
        let targetAuthorPenName: string | null = null;

        if (r.targetType === "NOTE") {
          const note = await prisma.note.findUnique({
            where: { id: r.targetId },
            include: { author: { select: { penName: true } } },
          });
          if (note) {
            targetContent = note.content;
            targetAuthorPenName = note.author.penName;
          }
        } else if (r.targetType === "COMMENT") {
          const comment = await prisma.comment.findUnique({
            where: { id: r.targetId },
            include: { author: { select: { penName: true } } },
          });
          if (comment) {
            targetContent = comment.content;
            targetAuthorPenName = comment.author.penName;
          }
        }

        return {
          id: r.id,
          targetType: r.targetType,
          targetId: r.targetId,
          category: r.category,
          details: r.details,
          createdAt: r.createdAt,
          reporterPenName: r.reporter.penName,
          targetContent,
          targetAuthorPenName,
        };
      })
    );

    return NextResponse.json({ reports: enrichedReports });
  } catch (error) {
    console.error("GET /api/moderation error:", error);
    return NextResponse.json({ error: "Failed to fetch moderation queue" }, { status: 500 });
  }
}
