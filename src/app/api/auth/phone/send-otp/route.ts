import { NextRequest, NextResponse } from "next/server";
import { storeOtp } from "@/lib/otpStore";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone } = body;

    if (!phone || typeof phone !== "string" || phone.replace(/\D/g, "").length < 8) {
      return NextResponse.json(
        { error: "Please provide a valid phone number with country code" },
        { status: 400 }
      );
    }

    const cleanPhone = phone.replace(/[^\d+]/g, "");

    // Generate random 6-digit OTP
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    storeOtp(cleanPhone, code);

    // In a production SMS environment, call Twilio/MessageBird here:
    // await twilioClient.messages.create({ body: `Your Tell A Stranger code is ${code}`, to: cleanPhone, from: ... });
    console.log(`[SMS OTP DISPATCH] Phone: ${cleanPhone} | Verification Code: ${code}`);

    return NextResponse.json({
      success: true,
      message: "Verification code sent successfully",
      // Include code in response for instant developer / user testing
      devCode: code,
    });
  } catch (error) {
    console.error("POST /api/auth/phone/send-otp error:", error);
    return NextResponse.json({ error: "Failed to send verification code" }, { status: 500 });
  }
}
