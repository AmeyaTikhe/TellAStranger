import { NextRequest, NextResponse } from "next/server";
import { translateText } from "@/lib/translation";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { text, targetLang = "en" } = body;

    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "Text is required for translation" }, { status: 400 });
    }

    const result = await translateText(text, targetLang);
    return NextResponse.json(result);
  } catch (error) {
    console.error("POST /api/translate error:", error);
    return NextResponse.json({ error: "Translation failed" }, { status: 500 });
  }
}
