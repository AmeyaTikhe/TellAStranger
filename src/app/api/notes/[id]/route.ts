import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await getCurrentUser();

    const note = await prisma.note.findUnique({
      where: { id },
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
        comments: {
          where: { isRemoved: false },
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
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!note || note.isRemoved) {
      return NextResponse.json({ error: "Note not found or has been removed" }, { status: 404 });
    }

    const isAuthor = user ? user.id === note.authorId : false;
    const hasUserCommented = user
      ? note.comments.some((c) => c.authorId === user.id)
      : false;

    const formattedComments = note.comments.map((c) => ({
      id: c.id,
      noteId: c.noteId,
      authorId: c.author.id,
      authorPenName: c.author.penName,
      authorCountry: c.author.country,
      authorCountryCode: c.author.countryCode,
      content: c.content,
      isHeartedByAuthor: c.isHeartedByAuthor,
      heartedAt: c.heartedAt,
      createdAt: c.createdAt,
      // Can heart only if viewer is note author and comment isn't already hearted
      canHeart: isAuthor && !c.isHeartedByAuthor,
    }));

    return NextResponse.json({
      note: {
        id: note.id,
        authorId: note.author.id,
        authorPenName: note.author.penName,
        authorCountry: note.author.country,
        authorCountryCode: note.author.countryCode,
        authorCredibility: note.author.credibilityScore,
        content: note.content,
        moodColor: note.moodColor,
        commentCount: note.commentCount,
        createdAt: note.createdAt,
        isAuthor,
        hasUserCommented,
        canComment: !user?.isGuest && !isAuthor && !hasUserCommented,
      },
      comments: formattedComments,
    });
  } catch (error) {
    console.error("GET /api/notes/[id] error:", error);
    return NextResponse.json({ error: "Failed to fetch note" }, { status: 500 });
  }
}
