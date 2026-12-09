import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateRandomPenName } from "@/lib/randomUsername";

// POST: Roll the dice to assign a new randomized pen name for the user
export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user || user.isGuest) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let newName = generateRandomPenName();
    let attempts = 0;
    while (attempts < 10) {
      const exists = await prisma.user.findUnique({ where: { penName: newName } });
      if (!exists) break;
      newName = generateRandomPenName();
      attempts++;
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { penName: newName },
    });

    return NextResponse.json({
      success: true,
      penName: updated.penName,
    });
  } catch (error) {
    console.error("POST /api/auth/account/random-name error:", error);
    return NextResponse.json({ error: "Failed to reroll pen name" }, { status: 500 });
  }
}
