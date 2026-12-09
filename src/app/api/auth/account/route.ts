import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getCurrentUser, destroySession } from "@/lib/auth";

// PATCH: Update pen name or country
export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user || user.isGuest) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { penName, country, countryCode } = body;

    const updateData: { penName?: string; country?: string; countryCode?: string } = {};

    if (penName && penName.trim() !== user.penName) {
      const cleanPenName = penName.trim();
      if (cleanPenName.length < 3 || cleanPenName.length > 25) {
        return NextResponse.json(
          { error: "Pen name must be between 3 and 25 characters" },
          { status: 400 }
        );
      }

      const existing = await prisma.user.findUnique({
        where: { penName: cleanPenName },
      });
      if (existing && existing.id !== user.id) {
        return NextResponse.json(
          { error: "This pen name is already taken by another stranger" },
          { status: 409 }
        );
      }
      updateData.penName = cleanPenName;
    }

    if (country) updateData.country = country;
    if (countryCode) updateData.countryCode = countryCode;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
    });

    return NextResponse.json({
      success: true,
      user: {
        id: updated.id,
        penName: updated.penName,
        country: updated.country,
        countryCode: updated.countryCode,
        authType: updated.authType,
        credibilityScore: updated.credibilityScore,
        gratitudeCount: updated.gratitudeCount,
        createdAt: updated.createdAt.toISOString(),
        isGuest: false,
      },
    });
  } catch (error) {
    console.error("PATCH /api/auth/account error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}

// DELETE: Full account deletion and data removal
export async function DELETE() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Cascade delete through Prisma handles related rows
    await prisma.user.delete({
      where: { id: user.id },
    });

    await destroySession();

    return NextResponse.json({
      success: true,
      message: "Your account and associated data have been permanently deleted.",
    });
  } catch (error) {
    console.error("DELETE /api/auth/account error:", error);
    return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
  }
}
