// In-memory OTP storage for phone verification
interface OtpEntry {
  code: string;
  expiresAt: number;
  attempts: number;
}

const globalForOtp = globalThis as unknown as {
  otpStore: Map<string, OtpEntry> | undefined;
};

export const otpStore = globalForOtp.otpStore ?? new Map<string, OtpEntry>();
if (process.env.NODE_ENV !== "production") globalForOtp.otpStore = otpStore;

export function storeOtp(phone: string, code: string): void {
  // 5 minutes expiry
  otpStore.set(phone, {
    code,
    expiresAt: Date.now() + 5 * 60 * 1000,
    attempts: 0,
  });
}

export function verifyOtp(phone: string, inputCode: string): { valid: boolean; reason?: string } {
  const entry = otpStore.get(phone);
  if (!entry) {
    return { valid: false, reason: "No active verification code for this number. Please request a new one." };
  }

  if (Date.now() > entry.expiresAt) {
    otpStore.delete(phone);
    return { valid: false, reason: "Verification code has expired. Please request a new code." };
  }

  if (entry.attempts >= 5) {
    otpStore.delete(phone);
    return { valid: false, reason: "Too many failed attempts. Please request a new code." };
  }

  entry.attempts += 1;

  if (entry.code !== inputCode.trim()) {
    return { valid: false, reason: "Invalid verification code. Please check and try again." };
  }

  // Code verified! Remove from store
  otpStore.delete(phone);
  return { valid: true };
}
