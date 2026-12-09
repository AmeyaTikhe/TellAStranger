import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { screenContent } from "@/lib/contentModeration";
import { distributeFeed, NoteFeedItem } from "@/lib/feedAlgorithm";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const mood = searchParams.get("mood");

    // Fetch active notes with author details
    const notes = await prisma.note.findMany({
      where: {
        isRemoved: false,
        ...(mood && mood !== "all" ? { moodColor: mood } : {}),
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
        comments: {
          where: { isRemoved: false },
          select: {
            id: true,
            authorId: true,
            isHeartedByAuthor: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    });

    // Transform into feed items
    const feedItems: NoteFeedItem[] = notes.map((n) => ({
      id: n.id,
      authorId: n.author.id,
      authorPenName: n.author.penName,
      authorCountry: n.author.country,
      authorCountryCode: n.author.countryCode,
      authorCredibility: n.author.credibilityScore,
      content: n.content,
      moodColor: n.moodColor,
      commentCount: n.commentCount,
      createdAt: n.createdAt,
      isRemoved: n.isRemoved,
    }));

    // Apply intelligent feed distribution
    const distributed = distributeFeed(
      feedItems,
      user?.countryCode,
      undefined
    );

    // Annotate with user-specific permissions (e.g. hasUserCommented, isAuthor)
    const result = distributed.map((item) => {
      const originalNote = notes.find((n) => n.id === item.id);
      const isAuthor = user ? user.id === item.authorId : false;
      const hasUserCommented = user
        ? originalNote?.comments.some((c) => c.authorId === user.id) || false
        : false;

      return {
        ...item,
        isAuthor,
        hasUserCommented,
        canComment: !user?.isGuest && !isAuthor && !hasUserCommented,
      };
    });

    return NextResponse.json({ notes: result });
  } catch (error) {
    console.error("GET /api/notes error:", error);
    return NextResponse.json({ error: "Failed to fetch notes" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json(
        { error: "Authentication required to leave a note" },
        { status: 401 }
      );
    }

    if (user.isGuest) {
      return NextResponse.json(
        { error: "Guests cannot publish notes. Please create an account to leave a note for strangers." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { content, moodColor } = body;

    if (!content || typeof content !== "string" || content.trim().length < 5) {
      return NextResponse.json(
        { error: "A note should be at least 5 characters long." },
        { status: 400 }
      );
    }

    if (content.trim().length > 1500) {
      return NextResponse.json(
        { error: "A note cannot exceed 1500 characters." },
        { status: 400 }
      );
    }

    // Run content screening and sanitization
    const screened = screenContent(content);

    if (!screened.isSafe) {
      return NextResponse.json(
        { error: screened.flagReason || "Note content violates community guidelines." },
        { status: 400 }
      );
    }

    const validMoods = ["happy", "romantic", "cunty", "sad", "motivational", "cream", "yellow", "blue", "pink", "green", "lavender", "orange"];
    const chosenMood = validMoods.includes(moodColor) ? moodColor : "happy";

    const note = await prisma.note.create({
      data: {
        authorId: user.id,
        content: screened.sanitizedText,
        moodColor: chosenMood,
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

    return NextResponse.json({
      success: true,
      note: {
        id: note.id,
        authorId: note.author.id,
        authorPenName: note.author.penName,
        authorCountry: note.author.country,
        authorCountryCode: note.author.countryCode,
        authorCredibility: note.author.credibilityScore,
        content: note.content,
        moodColor: note.moodColor,
        commentCount: 0,
        createdAt: note.createdAt,
        isAuthor: true,
        hasUserCommented: false,
        canComment: false,
      },
      isSelfHarmRisk: screened.isSelfHarmRisk,
    });
  } catch (error) {
    console.error("POST /api/notes error:", error);
    return NextResponse.json({ error: "Failed to publish note" }, { status: 500 });
  }
}
