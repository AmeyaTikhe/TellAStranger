import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: commentId } = await params;
    const user = await getCurrentUser();

    if (!user || user.isGuest) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Fetch comment with parent note
    const comment = await prisma.comment.findUnique({
      where: { id: commentId },
      include: {
        note: true,
        author: true,
      },
    });

    if (!comment || comment.isRemoved) {
      return NextResponse.json({ error: "Comment not found or removed" }, { status: 404 });
    }

    // Rule E: ONLY the author of the note can heart comments on their note
    if (comment.note.authorId !== user.id) {
      return NextResponse.json(
        { error: "Only the author of this note can leave a heart on comments." },
        { status: 403 }
      );
    }

    // Rule F: Each comment can receive only ONE heart from its note's author
    if (comment.isHeartedByAuthor) {
      return NextResponse.json(
        { error: "This comment has already received your heart appreciation." },
        { status: 409 }
      );
    }

    // Execute atomic transaction for heart + gratitude + credibility + notification
    await prisma.$transaction(async (tx) => {
      // Re-verify inside transaction to prevent double-click / simultaneous race conditions
      const duplicateHeart = await tx.commentHeart.findUnique({
        where: { commentId },
      });

      if (duplicateHeart) {
        throw new Error("ALREADY_HEARTED");
      }

      // 1. Create CommentHeart record
      await tx.commentHeart.create({
        data: {
          commentId,
          noteId: comment.noteId,
          noteAuthorId: user.id,
          commentAuthorId: comment.authorId,
        },
      });

      // 2. Update comment flag
      await tx.comment.update({
        where: { id: commentId },
        data: {
          isHeartedByAuthor: true,
          heartedAt: new Date(),
        },
      });

      // 3. Create GratitudeTransaction for commenter
      const noteSnippet =
        comment.note.content.length > 60
          ? `${comment.note.content.substring(0, 57)}...`
          : comment.note.content;

      await tx.gratitudeTransaction.create({
        data: {
          userId: comment.authorId,
          commentId,
          noteId: comment.noteId,
          noteSnippet,
          points: 1,
        },
      });

      // 4. Increment commenter's gratitude jar count (+1) and credibility score (+3)
      await tx.user.update({
        where: { id: comment.authorId },
        data: {
          gratitudeCount: { increment: 1 },
          credibilityScore: { increment: 3 },
        },
      });

      // 5. Log Credibility History
      await tx.credibilityHistory.create({
        data: {
          userId: comment.authorId,
          change: 3,
          reason: "Received author heart appreciation on your response",
        },
      });

      // 6. Create in-app notification for the commenter
      await tx.notification.create({
        data: {
          userId: comment.authorId,
          type: "HEART_RECEIVED",
          title: "A heart for your words",
          message: `The author of "${noteSnippet}" placed a heart into your gratitude jar.`,
          data: JSON.stringify({
            noteId: comment.noteId,
            commentId,
          }),
        },
      });
    });

    return NextResponse.json({
      success: true,
      message: "Heart left in stranger's gratitude jar.",
      commentId,
      isHeartedByAuthor: true,
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "ALREADY_HEARTED") {
      return NextResponse.json(
        { error: "This comment has already received a heart." },
        { status: 409 }
      );
    }
    console.error("POST /api/comments/[id]/heart error:", error);
    return NextResponse.json({ error: "Failed to leave heart" }, { status: 500 });
  }
}
