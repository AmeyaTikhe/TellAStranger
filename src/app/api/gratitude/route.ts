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
        count: 0,
        transactions: [],
        isGuest: true,
      });
    }

    const transactions = await prisma.gratitudeTransaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    return NextResponse.json({
      count: user.gratitudeCount,
      transactions: transactions.map((t) => ({
        id: t.id,
        noteId: t.noteId,
        noteSnippet: t.noteSnippet,
        points: t.points,
        createdAt: t.createdAt,
      })),
      isGuest: false,
    });
  } catch (error) {
    console.error("GET /api/gratitude error:", error);
    return NextResponse.json({ error: "Failed to fetch gratitude data" }, { status: 500 });
  }
}
