import crypto from "node:crypto";

export function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string | null | undefined,
  webhookSecret: string | null | undefined,
  nowSec = Math.floor(Date.now() / 1000),
  toleranceSec = 300,
): { valid: boolean; reason?: string; timestamp?: number } {
  if (!webhookSecret || !webhookSecret.trim()) {
    return { valid: false, reason: "missing_secret" };
  }
  if (!signatureHeader || !signatureHeader.trim()) {
    return { valid: false, reason: "missing_signature" };
  }

  const parts = signatureHeader.split(",").map((p) => p.trim());
  let timestampRaw = "";
  const v1Signatures: string[] = [];

  for (const part of parts) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key === "t") {
      timestampRaw = val;
    } else if (key === "v1" && /^[a-f0-9]{64}$/i.test(val)) {
      v1Signatures.push(val.toLowerCase());
    }
  }

  if (!timestampRaw || !/^\d+$/.test(timestampRaw) || v1Signatures.length === 0) {
    return { valid: false, reason: "malformed_header" };
  }

  const timestamp = Number.parseInt(timestampRaw, 10);
  if (Math.abs(nowSec - timestamp) > toleranceSec) {
    return { valid: false, reason: "timestamp_out_of_tolerance", timestamp };
  }

  const signedPayload = `${timestampRaw}.${rawBody}`;
  const expectedHex = crypto
    .createHmac("sha256", webhookSecret.trim())
    .update(signedPayload, "utf8")
    .digest("hex")
    .toLowerCase();
  const expectedBuf = Buffer.from(expectedHex, "hex");

  for (const candidate of v1Signatures) {
    const candidateBuf = Buffer.from(candidate, "hex");
    if (
      candidateBuf.length === expectedBuf.length &&
      crypto.timingSafeEqual(candidateBuf, expectedBuf)
    ) {
      return { valid: true, timestamp };
    }
  }

  return { valid: false, reason: "signature_mismatch", timestamp };
}
