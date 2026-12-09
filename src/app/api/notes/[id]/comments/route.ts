import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { screenContent } from "@/lib/contentModeration";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: noteId } = await params;
    const user = await getCurrentUser();

    // 1. Authentication check
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to leave a response" },
        { status: 401 }
      );
    }

    // Guest check
    if (user.isGuest) {
      return NextResponse.json(
        { error: "Guests cannot leave comments. Please create an account to share a quiet response." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { content } = body;

    if (!content || typeof content !== "string" || content.trim().length < 2) {
      return NextResponse.json(
        { error: "Comment must be at least 2 characters long." },
        { status: 400 }
      );
    }

    if (content.trim().length > 600) {
      return NextResponse.json(
        { error: "Comment cannot exceed 600 characters." },
        { status: 400 }
      );
    }

    const screened = screenContent(content);
    if (!screened.isSafe) {
      return NextResponse.json(
        { error: screened.flagReason || "Content violates community standards." },
        { status: 400 }
      );
    }

    // 2. Fetch the note
    const note = await prisma.note.findUnique({
      where: { id: noteId },
    });

    if (!note || note.isRemoved) {
      return NextResponse.json(
        { error: "Note not found or has been removed." },
        { status: 404 }
      );
    }

    // 3. Rule C & D: The author of a note cannot comment on their own note
    if (note.authorId === user.id) {
      return NextResponse.json(
        { error: "As the note author, you cannot comment on your own note. This preserves the one-way quiet nature of the platform." },
        { status: 403 }
      );
    }

    // 4. Rule A: Every registered user can comment on a particular note only ONCE
    const existingComment = await prisma.comment.findUnique({
      where: {
        noteId_authorId: {
          noteId,
          authorId: user.id,
        },
      },
    });

    if (existingComment) {
      return NextResponse.json(
        {
          error:
            "One-Time Interaction Rule: You have already left a response on this note. Each note allows exactly one response per stranger.",
        },
        { status: 409 }
      );
    }

    // 5. Execute atomic transaction
    const comment = await prisma.$transaction(async (tx) => {
      // Re-verify inside transaction to prevent race conditions / simultaneous requests
      const duplicateCheck = await tx.comment.findUnique({
        where: {
          noteId_authorId: {
            noteId,
            authorId: user.id,
          },
        },
      });

      if (duplicateCheck) {
        throw new Error("ALREADY_COMMENTED");
      }

      // Create comment
      const newComment = await tx.comment.create({
        data: {
          noteId,
          authorId: user.id,
          content: screened.sanitizedText,
        },
        include: {
          author: {
            select: {
              id: true,
              penName: true,
              country: true,
              countryCode: true,
              credibilityScore: true,
            },
          },
        },
      });

      // Increment note commentCount
      await tx.note.update({
        where: { id: noteId },
        data: { commentCount: { increment: 1 } },
      });

      // Small credibility bump for legitimate thoughtful response (+1)
      await tx.user.update({
        where: { id: user.id },
        data: { credibilityScore: { increment: 1 } },
      });

      await tx.credibilityHistory.create({
        data: {
          userId: user.id,
          change: 1,
          reason: "Left a thoughtful response on a note",
        },
      });

      return newComment;
    });

    return NextResponse.json({
      success: true,
      comment: {
        id: comment.id,
        noteId: comment.noteId,
        authorId: comment.author.id,
        authorPenName: comment.author.penName,
        authorCountry: comment.author.country,
        authorCountryCode: comment.author.countryCode,
        content: comment.content,
        isHeartedByAuthor: false,
        heartedAt: null,
        createdAt: comment.createdAt,
        canHeart: false,
      },
    });
  } catch (error: unknown) {
    if (error instanceof Error && error.message === "ALREADY_COMMENTED") {
      return NextResponse.json(
        { error: "You have already left a response on this note." },
        { status: 409 }
      );
    }
    console.error("POST /api/notes/[id]/comments error:", error);
    return NextResponse.json({ error: "Failed to post comment" }, { status: 500 });
  }
}
