export const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

export type BankProofStatus = "pending" | "verified" | "rejected";

export interface BankProofEntry {
  id: string;
  reference: string;
  payerName: string;
  bankName: string;
  amount: number;
  currency: string;
  submittedAt: string;
  status: BankProofStatus;
  note?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
}

export interface InvoiceSettlementSnapshot {
  total: number;
  amount_paid?: number | null;
  status?: string | null;
  currency?: string | null;
}

export interface InvoiceEmailData {
  id: string;
  number: string;
  client_name: string;
  client_email: string;
  total: number;
  amount_paid?: number | null;
  currency?: string | null;
  due_date?: string | null;
  share_token?: string | null;
  items?: Array<{
    description?: string;
    quantity?: number;
    rate?: number;
    amount?: number;
  }>;
}

export const BANK_PROOF_MARKER_PREFIX = "[BANK_PROOF:";
export const BANK_PROOF_MARKER_SUFFIX = "]";

export function escapeHtml(input: unknown): string {
  const str = String(input ?? "");
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatMoney(amount: number, currency = "USD"): string {
  const code = (currency || "USD").toUpperCase().trim() || "USD";
  const value = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(code) ? 0 : 2,
    }).format(value);
  } catch {
    return `${code} ${value.toFixed(2)}`;
  }
}

export function formatStripeUnitAmount(amount: number, currency: string): number {
  const code = (currency || "USD").toUpperCase().trim();
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 0;
  if (ZERO_DECIMAL_CURRENCIES.has(code)) {
    return Math.round(safe);
  }
  return Math.round(safe * 100);
}

export function computeInvoiceSettlement(
  invoice: InvoiceSettlementSnapshot,
  incomingPaymentAmount?: number,
): {
  total: number;
  alreadyPaid: number;
  remainingBalance: number;
  nextAmountPaid: number;
  isFullyPaid: boolean;
  wasAlreadyPaid: boolean;
} {
  const total = Math.max(0, Number(invoice.total || 0));
  const alreadyPaid = Math.max(0, Number(invoice.amount_paid || 0));
  const normalizedStatus = (invoice.status || "").toLowerCase().trim();
  const wasAlreadyPaid =
    normalizedStatus === "paid" || (total > 0 && alreadyPaid >= total - 0.01);
  const remainingBalance = Math.max(0, Number((total - alreadyPaid).toFixed(2)));
  const applied =
    typeof incomingPaymentAmount === "number" && Number.isFinite(incomingPaymentAmount)
      ? Math.max(0, incomingPaymentAmount)
      : remainingBalance;
  const nextAmountPaid = Number(Math.max(alreadyPaid, Math.min(total, alreadyPaid + applied)).toFixed(2));
  const isFullyPaid = total === 0 || nextAmountPaid >= total - 0.01;
  return {
    total,
    alreadyPaid,
    remainingBalance,
    nextAmountPaid,
    isFullyPaid,
    wasAlreadyPaid,
  };
}

export function stripBankProofMarkers(notes: string | null | undefined): string {
  if (!notes) return "";
  return notes
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith(BANK_PROOF_MARKER_PREFIX))
    .join("\n")
    .trim();
}

export function parseBankProofEntries(notes: string | null | undefined): BankProofEntry[] {
  if (!notes || typeof notes !== "string") return [];
  const entries: BankProofEntry[] = [];
  for (const rawLine of notes.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (
      !line.startsWith(BANK_PROOF_MARKER_PREFIX) ||
      !line.endsWith(BANK_PROOF_MARKER_SUFFIX)
    ) {
      continue;
    }
    const jsonText = line.slice(
      BANK_PROOF_MARKER_PREFIX.length,
      line.length - BANK_PROOF_MARKER_SUFFIX.length,
    );
    try {
      const parsed = JSON.parse(jsonText) as Partial<BankProofEntry>;
      if (!parsed || typeof parsed !== "object" || !parsed.id || !parsed.reference) {
        continue;
      }
      const status: BankProofStatus =
        parsed.status === "verified" || parsed.status === "rejected"
          ? parsed.status
          : "pending";
      entries.push({
        id: String(parsed.id),
        reference: String(parsed.reference).slice(0, 120),
        payerName: String(parsed.payerName || "Client").slice(0, 120),
        bankName: String(parsed.bankName || "Bank Transfer").slice(0, 120),
        amount: Number.isFinite(Number(parsed.amount)) ? Number(parsed.amount) : 0,
        currency: String(parsed.currency || "USD").toUpperCase().slice(0, 8),
        submittedAt: String(parsed.submittedAt || new Date().toISOString()),
        status,
        ...(parsed.note ? { note: String(parsed.note).slice(0, 300) } : {}),
        ...(parsed.reviewedAt ? { reviewedAt: String(parsed.reviewedAt) } : {}),
        ...(parsed.reviewedBy ? { reviewedBy: String(parsed.reviewedBy).slice(0, 120) } : {}),
        ...(parsed.rejectionReason
          ? { rejectionReason: String(parsed.rejectionReason).slice(0, 240) }
          : {}),
      });
    } catch {
      // Ignore malformed marker line safely
    }
  }
  return entries;
}

export function serializeBankProofNotes(
  cleanNotes: string,
  entries: BankProofEntry[],
): string {
  const base = stripBankProofMarkers(cleanNotes);
  const markerLines = entries.map(
    (entry) =>
      `${BANK_PROOF_MARKER_PREFIX}${JSON.stringify(entry)}${BANK_PROOF_MARKER_SUFFIX}`,
  );
  if (!base) return markerLines.join("\n");
  if (markerLines.length === 0) return base;
  return `${base}\n\n${markerLines.join("\n")}`;
}

export function appendBankProofMarker(
  notes: string | null | undefined,
  entry: BankProofEntry,
): string {
  const existing = parseBankProofEntries(notes);
  const next = [...existing.slice(-19), entry];
  return serializeBankProofNotes(notes || "", next);
}

export function updateBankProofStatusInNotes(
  notes: string | null | undefined,
  proofId: string,
  update: {
    status: BankProofStatus;
    reviewedBy?: string;
    rejectionReason?: string;
    reviewedAt?: string;
  },
): { notes: string; updatedEntry: BankProofEntry | null } {
  const existing = parseBankProofEntries(notes);
  let updatedEntry: BankProofEntry | null = null;
  const next = existing.map((entry) => {
    if (entry.id !== proofId) return entry;
    const merged: BankProofEntry = {
      ...entry,
      status: update.status,
      reviewedAt: update.reviewedAt || new Date().toISOString(),
      ...(update.reviewedBy ? { reviewedBy: update.reviewedBy } : {}),
      ...(update.rejectionReason ? { rejectionReason: update.rejectionReason } : {}),
    };
    updatedEntry = merged;
    return merged;
  });
  return {
    notes: serializeBankProofNotes(notes || "", next),
    updatedEntry,
  };
}

export function buildReceiptEmailMessages(params: {
  invoice: InvoiceEmailData;
  paymentMethod: string;
  reference: string;
  amountPaid: number;
  paidAt: string;
  invoiceUrl: string;
}): { subject: string; text: string; html: string } {
  const { invoice, paymentMethod, reference, amountPaid, paidAt, invoiceUrl } = params;
  const currency = (invoice.currency || "USD").toUpperCase();
  const formattedPaid = formatMoney(amountPaid, currency);
  const formattedTotal = formatMoney(invoice.total, currency);
  const safeClient = escapeHtml(invoice.client_name || "Client");
  const safeNumber = escapeHtml(invoice.number);
  const safeMethod = escapeHtml(paymentMethod || "Online Payment");
  const safeRef = escapeHtml(reference || invoice.number);
  const safeDate = escapeHtml(
    new Date(paidAt).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }),
  );
  const safeUrl = escapeHtml(invoiceUrl);

  const subject = `Payment Receipt — Invoice ${invoice.number} (${formattedPaid})`;
  const text = [
    `Hi ${invoice.client_name || "there"},`,
    ``,
    `Thank you! We have received your payment for Invoice ${invoice.number}.`,
    ``,
    `Amount Paid: ${formattedPaid}`,
    `Invoice Total: ${formattedTotal}`,
    `Payment Method: ${paymentMethod}`,
    `Reference: ${reference || invoice.number}`,
    `Paid Date: ${new Date(paidAt).toISOString().slice(0, 10)}`,
    ``,
    `Your project kickoff has been triggered and our team is ready to move forward.`,
    ``,
    `View & Print PDF Receipt: ${invoiceUrl}`,
    ``,
    `— Aymo Digital Billing`,
  ].join("\n");

  const html = `
  <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;background:#0a0d12;color:#f5f5f5;border-radius:16px;border:1px solid #222936;">
    <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:1px solid #222936;padding-bottom:18px;margin-bottom:24px;">
      <span style="font-size:18px;font-weight:700;letter-spacing:-0.02em;color:#ffffff;">Aymo Digital</span>
      <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:#10b98122;color:#34d399;border:1px solid #10b98155;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">PAID RECEIPT</span>
    </div>
    <h1 style="font-size:22px;margin:0 0 8px;color:#ffffff;">Payment confirmed, ${safeClient}</h1>
    <p style="margin:0 0 22px;color:#9ca3af;font-size:14px;line-height:1.6;">
      We have received your payment for Invoice <strong style="color:#ffffff;">${safeNumber}</strong>. Your project kickoff has been triggered and our team is notified.
    </p>
    <div style="background:#11161f;border:1px solid #222936;border-radius:12px;padding:18px;margin-bottom:24px;">
      <table style="width:100%;border-collapse:collapse;font-size:14px;">
        <tr>
          <td style="padding:6px 0;color:#9ca3af;">Amount Paid</td>
          <td style="padding:6px 0;color:#34d399;font-weight:700;text-align:right;">${escapeHtml(formattedPaid)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#9ca3af;">Invoice Total</td>
          <td style="padding:6px 0;color:#f5f5f5;text-align:right;">${escapeHtml(formattedTotal)}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#9ca3af;">Method</td>
          <td style="padding:6px 0;color:#f5f5f5;text-align:right;">${safeMethod}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#9ca3af;">Reference</td>
          <td style="padding:6px 0;color:#f5f5f5;font-family:monospace;font-size:12px;text-align:right;">${safeRef}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#9ca3af;">Paid Date</td>
          <td style="padding:6px 0;color:#f5f5f5;text-align:right;">${safeDate}</td>
        </tr>
      </table>
    </div>
    <div style="text-align:center;margin:28px 0 18px;">
      <a href="${safeUrl}" style="display:inline-block;background:#e11d48;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 26px;border-radius:10px;">
        View &amp; Print PDF Receipt
      </a>
    </div>
    <p style="margin:24px 0 0;font-size:12px;color:#6b7280;text-align:center;">
      Keep this email for your accounting records. Reply directly if you have any questions.
    </p>
  </div>`;

  return { subject, text, html };
}

export function buildInvoiceShareEmailMessages(params: {
  invoice: InvoiceEmailData;
  invoiceUrl: string;
  bankDetails?: string | null;
}): { subject: string; text: string; html: string } {
  const { invoice, invoiceUrl, bankDetails } = params;
  const currency = (invoice.currency || "USD").toUpperCase();
  const remaining = Math.max(0, Number(invoice.total || 0) - Number(invoice.amount_paid || 0));
  const formattedDue = formatMoney(remaining > 0 ? remaining : invoice.total, currency);
  const safeClient = escapeHtml(invoice.client_name || "Client");
  const safeNumber = escapeHtml(invoice.number);
  const safeUrl = escapeHtml(invoiceUrl);
  const safeDueDate = invoice.due_date ? escapeHtml(invoice.due_date) : "On receipt";
  const safeBank = bankDetails?.trim()
    ? `<div style="background:#11161f;border:1px solid #222936;border-radius:10px;padding:14px;margin-top:18px;"><div style="font-size:12px;font-weight:700;color:#e5e7eb;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:6px;">Bank Transfer Option</div><pre style="margin:0;white-space:pre-wrap;font-family:monospace;font-size:12px;color:#9ca3af;line-height:1.5;">${escapeHtml(bankDetails.trim())}</pre></div>`
    : "";

  const subject = `Invoice ${invoice.number} from Aymo Digital — ${formattedDue} due`;
  const text = [
    `Hi ${invoice.client_name || "there"},`,
    ``,
    `Your invoice ${invoice.number} for ${formattedDue} is ready.`,
    `Due Date: ${invoice.due_date || "On receipt"}`,
    ``,
    `Pay online or submit bank transfer proof here: ${invoiceUrl}`,
    bankDetails?.trim() ? `\nBank Transfer Details:\n${bankDetails.trim()}` : "",
    ``,
    `— Aymo Digital Billing`,
  ]
    .filter(Boolean)
    .join("\n");

  const html = `
  <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:32px 24px;background:#0a0d12;color:#f5f5f5;border-radius:16px;border:1px solid #222936;">
    <div style="border-bottom:1px solid #222936;padding-bottom:16px;margin-bottom:22px;">
      <span style="font-size:18px;font-weight:700;color:#ffffff;">Aymo Digital</span>
    </div>
    <h1 style="font-size:21px;margin:0 0 8px;color:#ffffff;">Invoice ${safeNumber} is ready</h1>
    <p style="margin:0 0 20px;color:#9ca3af;font-size:14px;line-height:1.6;">
      Hi ${safeClient}, your invoice for <strong style="color:#ffffff;">${escapeHtml(formattedDue)}</strong> is due <strong style="color:#f5f5f5;">${safeDueDate}</strong>.
    </p>
    <div style="text-align:center;margin:24px 0;">
      <a href="${safeUrl}" style="display:inline-block;background:#e11d48;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 28px;border-radius:10px;">
        Pay Invoice / Download PDF
      </a>
    </div>
    ${safeBank}
    <p style="margin:24px 0 0;font-size:12px;color:#6b7280;text-align:center;">
      You can pay securely by card or submit a bank transfer reference directly from the link above.
    </p>
  </div>`;

  return { subject, text, html };
}
