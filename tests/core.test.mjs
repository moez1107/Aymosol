import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { BRAND, abs } from "../src/lib/brand.ts";
import {
  buildSafeSocialProofEvents,
  computeBestDiscountPct,
  computeDiscountedAmount,
  computeLeaderboard,
  computeMilestoneProgress,
  DEFAULT_MILESTONE_TIERS,
  DEFAULT_REWARDS_CONFIG,
  extractFirstName,
  isFlashOfferActive,
  maskReferralCode,
  normalizePromoCode,
  resolveSpinPrize,
  toPublicRewardsConfig,
} from "../src/lib/rewards-helpers.ts";
import {
  DAY_ONE_OWNERSHIP_ASSETS,
  formatTrackMoney,
  GUARANTEE_SPECIMENS,
  PORTAL_DEMO_FIXTURES,
} from "../src/lib/batch1-data.ts";
import {
  calculateProjectScope,
  compareAuditReports,
} from "../src/lib/batch2-helpers.ts";
import {
  buildAdminNewApplicationEmail,
  buildApplicantConfirmationEmail,
  buildCandidateStageEmail,
  DEFAULT_JOB_OPENINGS,
  MAX_CV_BYTES,
  slugifyJobTitle,
  validateCvFile,
} from "../src/lib/careers-helpers.ts";
import {
  createNewSection,
  DEFAULT_RESTAURANT_LANDING_CONFIG,
  SECTION_TYPE_LABELS,
} from "../src/lib/landing-page-helpers.ts";
import {
  buildAuditReportEmail,
  evaluateHtmlAudit,
  normalizeDomainInput,
} from "../src/lib/free-audit-helpers.ts";
import {
  advanceBillingDate,
  buildBookingIcs,
  calculateLeadScore,
  computeProjectProfit,
  computeReferralCommission,
  computeRetainerSummary,
  generateMeetingUrl,
  generateReferralCode,
  getAvailableSlotsForDate,
  parseReferralMarker,
} from "../src/lib/growth-ops-helpers.ts";
import {
  DEFAULT_DRIP_CONFIG,
  buildAttributionBreakdown,
  buildDripSentMarker,
  buildExecutiveDigest,
  formatAttributionBlock,
  isLeadEligibleForDripStep,
  parseAttributionBlock,
  renderDripTemplate,
  summarizeAttributionLabel,
} from "../src/lib/drip-attribution.ts";
import {
  buildGtagConsentPayload,
  CONSENT_MODE_BOOTSTRAP_SCRIPT,
  isConsentPathExcluded,
} from "../src/lib/consent-mode.ts";
import {
  calculateRoiEstimate,
  formatRoiMoney,
} from "../src/lib/roi-calculator.ts";
import {
  getCaseStudyBySlug,
  portfolioProjects,
} from "../src/lib/case-studies.ts";
import {
  cleanMetaPayload,
  DEFAULT_META_PIXEL_ID,
  isInternalTrackingPath,
  isValidMetaPixelId,
  sanitizeEventValue,
} from "../src/lib/meta-pixel/config.ts";
import {
  buildSsrPixelArtifacts,
  extractCleanPixelValue,
  validatePixelValue,
} from "../src/lib/pixels-engine.ts";
import {
  classifyLinkClick,
  isPrivateAnalyticsPath,
  parseUserAgentInfo,
  resolveTrafficSource,
} from "../src/lib/analytics-config.ts";
import { buildAnalyticsSummary } from "../src/lib/analytics-summary.ts";
import {
  getSupabaseServerConfigIssue,
  getSupabaseServerKey,
  getSupabaseServerUrl,
  isSupabaseServerReady,
} from "../src/integrations/supabase/server-env.ts";
import { assertAdmin, cleanEmail, cleanPassword } from "../src/lib/portal-helpers.server.ts";
import { auditInputSchema, normaliseAuditUrl } from "../src/lib/audit-helpers.ts";
import {
  mediaObjectPath,
  mediaStorageValue,
  parsePrivateMediaMessage,
  PRIVATE_MEDIA_URL_TTL_SECONDS,
  safeExternalFileUrl,
} from "../src/lib/storage-links.ts";
import {
  decryptSecret,
  encryptSecret,
  signOAuthState,
  verifyCronSecretHeader,
  verifyOAuthState,
} from "../src/lib/backup-crypto.server.ts";
import {
  BACKUP_TABLE_CATALOG,
  DEFAULT_BACKUP_TABLES,
  sanitizeSelectedTables,
} from "../src/lib/backup-tables.ts";
import {
  LEGACY_SERVICE_SLUG_ALIASES,
  resolveServiceSlug,
  services as SERVICE_CATALOG,
} from "../src/lib/services-data.ts";
import {
  ADMIN_TRUST_DURATION_MS,
  buildOtpAuthUri,
  computeTotpAtStep,
  currentTotpStep,
  generateEmailOtpCode,
  generateTotpSecretBase32,
  hashEmailOtp,
  maskIpAddress,
  signStepUpToken,
  summarizeUserAgent,
  verifyEmailOtpHash,
  verifyStepUpToken,
  verifyTotpCode,
} from "../src/lib/admin-security-crypto.server.ts";
import {
  INTEGRATION_FIELD_CATALOG,
  PLATFORM_PIXEL_CATALOG,
} from "../src/lib/integrations-catalog.ts";
import {
  buildInboundLeadMessages,
  maskSecretHint,
  normalizeWhatsAppNumber,
} from "../src/lib/integrations.server.ts";
import {
  buildAutoInvoiceNumber,
  buildClientDashboardMetrics,
  computeProposalTotals,
  formatMoneySymbol,
  isProposalExpired,
  isValidShareToken,
  normalizeProposalItems,
} from "../src/lib/proposal-helpers.ts";
import { classifyDbError } from "../src/lib/db-errors.ts";
import {
  buildPushPayload,
  detectDeviceLabel,
  isValidPushSubscription,
  parseStoredSubscriptionsJson,
  removeStoredSubscriptionByEndpoint,
  sanitizePushUrl,
  upsertStoredSubscription,
} from "../src/lib/push-helpers.ts";
import {
  appendBankProofMarker,
  buildReceiptEmailMessages,
  computeInvoiceSettlement,
  formatStripeUnitAmount,
  parseBankProofEntries,
  stripBankProofMarkers,
  updateBankProofStatusInNotes,
} from "../src/lib/payments-helpers.ts";
import { verifyStripeWebhookSignature } from "../src/lib/payments-crypto.server.ts";

test("brand configuration uses AYMO DIGITAL, empty dynamic contacts, and accurate leadership", () => {
  assert.equal(BRAND.name, "AYMO DIGITAL");
  assert.equal(BRAND.url, "https://www.aymo.digital");
  assert.equal(BRAND.contact.emailGeneral, "");
  assert.equal(BRAND.contact.emailSupport, "");
  assert.equal(BRAND.contact.phonePK, "");
  assert.equal(BRAND.contact.phoneUK, "");
  assert.equal(BRAND.addresses.length, 0);
  assert.equal(BRAND.founders[0]?.name, "Moez Rehman");
  assert.equal(BRAND.partners[0]?.name, "Malaika Jahangir");
  assert.equal(abs("/services"), "https://www.aymo.digital/services");
  assert.equal(abs("services/seo"), "https://www.aymo.digital/services/seo");
  assert.equal(abs("https://example.com/a"), "https://example.com/a");
});

test("cleanEmail trims, lowercases, and rejects invalid addresses", () => {
  assert.equal(cleanEmail("  User@Aymo.Digital "), "user@aymo.digital");
  assert.throws(() => cleanEmail("not-an-email"));
  assert.throws(() => cleanEmail(""));
  assert.throws(() => cleanEmail("a@b"));
});

test("cleanPassword enforces minimum 8 character length", () => {
  assert.equal(cleanPassword("strongPass1"), "strongPass1");
  assert.throws(() => cleanPassword("short"));
  assert.throws(() => cleanPassword("1234567"));
});

test("assertAdmin rejects missing userId", async () => {
  await assert.rejects(() => assertAdmin({ userId: "" }), /Unauthorized/);
});

test("assertAdmin relies on the database role check only", () => {
  const source = fs.readFileSync(
    path.resolve("src/lib/portal-helpers.server.ts"),
    "utf8",
  );
  assert.equal(source.includes('includes("admin")'), false);
  assert.equal(/user\??\.user_metadata/.test(source), false);
  assert.equal(source.includes("app_metadata"), false);
  assert.ok(source.includes('rpc("has_role"'));
});

test("assertAdmin accepts only the database-confirmed admin role", async () => {
  await assert.rejects(() => assertAdmin({ userId: "user-1", supabase: { rpc: async () => ({ data: false, error: null }) } }), /Forbidden/);
  await assert.doesNotReject(() => assertAdmin({ userId: "admin-1", supabase: { rpc: async () => ({ data: true, error: null }) } }));
});

test("private uploads store paths and open with short-lived signed links", () => {
  const path = "chat/client-1/voice note.webm";
  const stored = mediaStorageValue(path);
  assert.equal(mediaObjectPath(stored), path);
  assert.equal(PRIVATE_MEDIA_URL_TTL_SECONDS, 600);
  const legacy = `https://files.example/storage/v1/object/sign/media/${encodeURIComponent(path)}?token=old`;
  assert.equal(mediaObjectPath(legacy), path);
  assert.deepEqual(parsePrivateMediaMessage(`voice [[private-media:${encodeURIComponent(path)}]]`), { body: "voice", path });
  assert.equal(safeExternalFileUrl("javascript:alert(1)"), null);
});

test("staff documents use the module-gated private media link", () => {
  const adminSource = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.staff.tsx"), "utf8");
  const staffSource = fs.readFileSync(path.resolve("src/routes/staff.documents.tsx"), "utf8");
  assert.ok(adminSource.includes("mediaStorageValue(path)"));
  assert.ok(adminSource.includes("<SecureMediaLink value={d.url}"));
  assert.ok(staffSource.includes("<SecureMediaLink key={d.id} value={d.url}"));
  assert.equal(adminSource.includes("60 * 60 * 24 * 365 * 50"), false);
});

test("send-email route requires Bearer auth and rate limits", () => {
  const source = fs.readFileSync(
    path.resolve("src/routes/api/send-email.ts"),
    "utf8",
  );
  assert.equal(source.includes("authorizeSender"), true);
  assert.equal(source.includes("checkRateLimit"), true);
  assert.equal(source.includes("no-reply@aymo.digital"), true);
  assert.equal(source.includes('from("staff_members")'), false);
  assert.ok(source.includes('from("user_roles")'));
});

test("pricing preview admin cannot claim the first passcode", () => {
  const source = fs.readFileSync(path.resolve("src/routes/api/pricing/admin.ts"), "utf8");
  assert.ok(source.includes('if (action === "authClaim")'));
  assert.ok(source.includes('status: 403'));
  assert.equal(source.includes("state.adminPasscodeHash ="), false);
  const store = fs.readFileSync(path.resolve("src/lib/pricing-store.server.ts"), "utf8");
  const auth = store.slice(store.indexOf("export async function verifyPricingAdminRequest"));
  assert.equal(auth.includes("state.adminPasscodeHash"), false);
});

test("audit URL helpers normalize and validate URLs", () => {
  assert.equal(normaliseAuditUrl("aymo.digital"), "https://aymo.digital");
  assert.equal(normaliseAuditUrl("http://aymo.digital"), "http://aymo.digital");
  assert.equal(auditInputSchema.safeParse({ url: "aymo.digital" }).success, true);
  assert.equal(auditInputSchema.safeParse({ url: "a" }).success, false);
});

test("all portfolio gallery WebP assets referenced in work.tsx exist", () => {
  const workSource = fs.readFileSync(path.resolve("src/routes/work.tsx"), "utf8");
  const refs = [...workSource.matchAll(/(\/portfolio\/[^"']+\.webp)/g)].map((m) => m[1]);
  assert.ok(refs.length > 0, "Expected portfolio WebP references in work.tsx");
  for (const ref of refs) {
    assert.ok(
      fs.existsSync(path.join("public", ref)),
      `Missing portfolio asset: public${ref}`,
    );
  }
});

test("no native alert, confirm, or prompt calls remain in src/", () => {
  const bad = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, "utf8");
        if (/\b(alert|confirm|prompt)\(/.test(text)) {
          bad.push(full);
        }
      }
    }
  }
  walk("src");
  assert.deepEqual(bad, []);
});

test("no leftover Veloura Apparel brand references remain in src/", () => {
  const hits = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) {
        const text = fs.readFileSync(full, "utf8");
        if (/veloura|luxury apparel/i.test(text)) hits.push(full);
      }
    }
  }
  walk("src");
  assert.deepEqual(hits, []);
});

test("use-chat openDirectConversation intersects current user and recipient", () => {
  const source = fs.readFileSync(path.resolve("src/lib/use-chat.ts"), "utf8");
  const start = source.indexOf("async function openDirectConversation");
  assert.ok(start !== -1, "openDirectConversation missing");
  const slice = source.slice(start, start + 1400);
  assert.ok(slice.includes("me.userId"), "must query current user's direct conversations");
  assert.ok(slice.includes("other.user_id"), "must intersect with recipient user_id");
  assert.ok(slice.includes("last_message_at") === false || source.includes("last_message_at"));
});

test("contact form writes to bookings table in booking mode", () => {
  const source = fs.readFileSync(path.resolve("src/routes/contact.tsx"), "utf8");
  assert.ok(source.includes('from("bookings")'), "contact form must save booking requests to bookings table");
  assert.ok(source.includes("website_booking_form"), "contact form must tag booking submissions");
});

test("NewsletterCta never fakes success inside catch block", () => {
  const source = fs.readFileSync(path.resolve("src/components/site.tsx"), "utf8");
  const idx = source.indexOf("function NewsletterCta");
  assert.ok(idx !== -1, "NewsletterCta missing");
  const body = source.slice(idx, idx + 2200);
  const catchIdx = body.indexOf("catch");
  assert.ok(catchIdx !== -1);
  const catchBody = body.slice(catchIdx, catchIdx + 300);
  assert.equal(catchBody.includes('setStatus("success")'), false);
});

test("ClientDedicatedChat avoids substring 'am' staff misclassification and DeptPortal supports admin/manager access", () => {
  const chatSrc = fs.readFileSync(path.resolve("src/components/chat/ClientDedicatedChat.tsx"), "utf8");
  assert.equal(chatSrc.includes('.includes("am")'), false);
  assert.ok(chatSrc.includes("MediaRecorder"), "voice notes must use real MediaRecorder");
  assert.ok(chatSrc.includes("classifySender"), "should use explicit sender classification");

  const deptSrc = fs.readFileSync(path.resolve("src/departments/shared/DeptPortal.tsx"), "utf8");
  assert.ok(deptSrc.includes("canSwitchDepartments"), "admins/managers should be able to switch departments");
  assert.ok(deptSrc.includes("isAdmin"), "admins should have access to department portals");
});

test("directors use dedicated /directors/$slug route, local portraits, and iOS glass theme", () => {
  assert.ok(fs.existsSync(path.resolve("src/routes/directors.index.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/directors.$slug.tsx")));
  assert.equal(fs.existsSync(path.resolve("src/routes/directors.tsx")), false);
  assert.ok(fs.existsSync(path.resolve("public/moez-rehman.jpg")));
  assert.ok(fs.existsSync(path.resolve("public/malaika-jahangir.jpg")));

  const dirIndex = fs.readFileSync(path.resolve("src/routes/directors.index.tsx"), "utf8");
  assert.ok(dirIndex.includes('to="/directors/$slug"'));
  assert.ok(dirIndex.includes("line-clamp-3"));

  const css = fs.readFileSync(path.resolve("src/styles.css"), "utf8");
  assert.ok(css.includes("--glass-surface: rgba(255, 255, 255, 0.60)"));
  assert.ok(css.includes("--card: rgba(255, 255, 255, 0.60)"));
  assert.ok(css.includes("@utility ios-glass-card"));

  const teamSrc = fs.readFileSync(path.resolve("src/routes/team.tsx"), "utf8");
  assert.ok(teamSrc.includes("size-28"));

  const sql = fs.readFileSync(path.resolve("drizzle/migrations/0011_team_profiles_ios_sync.sql"), "utf8");
  for (const col of ["slug", "department", "long_bio", "expertise", "achievements", "personal_message", "is_director"]) {
    assert.ok(sql.includes(col), `Migration missing column ${col}`);
  }
});

test("useLocalTime initializes deterministically to avoid SSR hydration mismatches", () => {
  for (const file of ["src/components/site.tsx", "src/routes/contact.tsx"]) {
    const src = fs.readFileSync(path.resolve(file), "utf8");
    const idx = src.indexOf("function useLocalTime");
    assert.ok(idx !== -1, `useLocalTime missing in ${file}`);
    const body = src.slice(idx, idx + 450);
    assert.ok(body.includes('useState("--:--")'), `${file} must use deterministic initial state`);
    assert.ok(body.includes("tick();"), `${file} must compute live time inside useEffect`);
  }
});

test("SEO hygiene: page-seo omits meta_keywords and server.ts applies security and X-Robots-Tag headers", () => {
  const pageSeo = fs.readFileSync(path.resolve("src/lib/page-seo.ts"), "utf8");
  assert.equal(pageSeo.includes("meta_keywords"), false, "page-seo.ts must not inject meta_keywords");
  assert.ok(pageSeo.includes("buildAbsoluteUrl"), "page-seo.ts must normalize canonical URLs");

  const serverSrc = fs.readFileSync(path.resolve("src/server.ts"), "utf8");
  for (const header of [
    "X-Content-Type-Options",
    "Referrer-Policy",
    "Permissions-Policy",
    "Strict-Transport-Security",
    "X-Robots-Tag",
  ]) {
    assert.ok(serverSrc.includes(header), `server.ts missing header ${header}`);
  }

  for (const privRoute of ["src/routes/clients.tsx", "src/routes/staff.tsx", "src/routes/clients.index.tsx"]) {
    const src = fs.readFileSync(path.resolve(privRoute), "utf8");
    assert.ok(src.includes("noindex, nofollow"), `${privRoute} must declare noindex, nofollow`);
  }
});

test("SEO inventory includes Phase 4 hubs and uses real Service title/summary fields", () => {
  const inv = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  for (const url of ['"/resources"', '"/guides"', '"/reviews"', "/blog/category/"]) {
    assert.ok(inv.includes(url), `seo-inventory.ts missing ${url}`);
  }
  assert.equal(inv.includes("s.seoTitle"), false, "seo-inventory must not reference undefined s.seoTitle");
  assert.equal(inv.includes("s.tagline"), false, "seo-inventory must not reference undefined s.tagline");
  assert.ok(inv.includes("s.title"), "seo-inventory must use s.title");
  assert.ok(inv.includes("s.summary"), "seo-inventory must use s.summary");
});

test("Phases 12-23: content intelligence, blog TOC, audit engine, and audit logs", () => {
  const ciSrc = fs.readFileSync(path.resolve("src/lib/content-intelligence.ts"), "utf8");
  for (const fn of [
    "slugifyHeading",
    "computeReadability",
    "analyzeArticleAeo",
    "analyzeServiceAeo",
    "analyzeGeoEntityConsistency",
    "detectKeywordCannibalization",
    "suggestInternalLinks",
    "buildTopicClusters",
    "analyzeImageAsset",
  ]) {
    assert.ok(ciSrc.includes(`export function ${fn}`), `content-intelligence missing ${fn}`);
  }

  const blogSrc = fs.readFileSync(path.resolve("src/routes/blog.$slug.tsx"), "utf8");
  assert.ok(blogSrc.includes('aria-label="Table of contents"'));

  const aiVisSrc = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.seo.ai-visibility.tsx"), "utf8");
  assert.ok(aiVisSrc.includes("analyzeGeoEntityConsistency"));
  assert.ok(aiVisSrc.includes("analyzeArticleAeo"));
  assert.ok(aiVisSrc.includes("AI_VISIBILITY_API_KEY"));

  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.seo.content.tsx")));
  const seoLayout = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.seo.tsx"), "utf8");
  assert.ok(seoLayout.includes("/admin/seo/content"));

  const locSrc = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.seo.locations.tsx"), "utf8");
  assert.ok(locSrc.includes("NAP Consistency"));

  const mediaSrc = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.seo.media.tsx"), "utf8");
  assert.ok(mediaSrc.includes("analyzeImageAsset"));

  const invSrc = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  for (const code of ["ORPHAN_PAGE", "KEYWORD_CANNIBALIZATION", "DESCRIPTION_TOO_SHORT"]) {
    assert.ok(invSrc.includes(code), `seo-inventory missing ${code}`);
  }

  const storeSrc = fs.readFileSync(path.resolve("src/lib/seo-store.ts"), "utf8");
  assert.ok(storeSrc.includes("logSeoAuditEvent"), "seo-store must log admin SEO changes");
  assert.ok(storeSrc.includes("brand_settings.update"));
  assert.ok(storeSrc.includes("business_locations.upsert"));
});

test("backup crypto supports AES-256-GCM round-trip, HMAC OAuth state, and timing-safe cron auth", () => {
  const key = "test-backup-encryption-key-32-chars!";
  const secret = "refresh-token-value-12345";
  const enc = encryptSecret(secret, key);
  assert.ok(enc.startsWith("v1."));
  assert.equal(enc.includes(secret), false);
  assert.equal(decryptSecret(enc, key).toString("utf8"), secret);
  assert.throws(() => decryptSecret(enc, "wrong-encryption-key-123456"));

  const state = signOAuthState(
    { userId: "admin-1", redirectOrigin: "https://aymo.digital" },
    key,
  );
  const parsed = verifyOAuthState(state, key);
  assert.equal(parsed?.userId, "admin-1");
  assert.equal(parsed?.redirectOrigin, "https://aymo.digital");
  assert.equal(verifyOAuthState(`${state}x`, key), null);
  assert.equal(verifyOAuthState(state, "other-encryption-key-123456"), null);

  assert.equal(verifyCronSecretHeader("Bearer cron-secret-1", ["cron-secret-1"]), true);
  assert.equal(verifyCronSecretHeader("Bearer cron-secret-2", ["cron-secret-1", "cron-secret-2"]), true);
  assert.equal(verifyCronSecretHeader("Bearer wrong", ["cron-secret-1"]), false);
  assert.equal(verifyCronSecretHeader(null, ["cron-secret-1"]), false);
  assert.equal(verifyCronSecretHeader("Bearer anything", [undefined, ""]), false);
});

test("backup table whitelist rejects unknown or injected table identifiers", () => {
  assert.ok(BACKUP_TABLE_CATALOG.length >= 30);
  assert.ok(DEFAULT_BACKUP_TABLES.includes("clients"));
  assert.ok(DEFAULT_BACKUP_TABLES.includes("invoices"));
  assert.ok(DEFAULT_BACKUP_TABLES.includes("services"));

  const cleaned = sanitizeSelectedTables([
    " clients ",
    "clients",
    "invoices; DROP TABLE users;--",
    "pg_shadow",
    "auth.users",
    123,
    "services",
  ]);
  assert.deepEqual(cleaned, ["clients", "services"]);
});

test("security hardening: CSP/COOP without X-Frame-Options, chat rate limit, and pixel sanitizer", () => {
  const serverSrc = fs.readFileSync(path.resolve("src/server.ts"), "utf8");
  assert.ok(serverSrc.includes("Content-Security-Policy"));
  assert.ok(serverSrc.includes("Cross-Origin-Opener-Policy"));
  assert.equal(serverSrc.includes('"X-Frame-Options"'), false);
  assert.equal(serverSrc.includes("'X-Frame-Options'"), false);

  const chatSrc = fs.readFileSync(path.resolve("src/routes/api/chat.ts"), "utf8");
  assert.ok(chatSrc.includes("429"), "chat endpoint must rate-limit with HTTP 429");
  assert.equal(chatSrc.includes("presence in the United Kingdom"), false);

  const pixelSrc = fs.readFileSync(path.resolve("src/components/site/TrackingPixels.tsx"), "utf8");
  assert.ok(pixelSrc.includes("sanitizePixelElement"));
  assert.ok(pixelSrc.includes('startsWith("on")'));
  assert.ok(pixelSrc.includes('startsWith("javascript:")'));
});

test("nightly 12 AM PKT backup module, cron schedules, and admin UI are wired securely", () => {
  const vercel = JSON.parse(fs.readFileSync(path.resolve("vercel.json"), "utf8"));
  assert.ok(Array.isArray(vercel.crons));
  assert.ok(
    vercel.crons.some((c) => c.path === "/api/cron/backup" && c.schedule === "0 19 * * *"),
    "vercel.json must schedule /api/cron/backup at 0 19 * * * (12:00 AM PKT)",
  );

  const workflow = fs.readFileSync(path.resolve(".github/workflows/nightly-backup.yml"), "utf8");
  assert.ok(workflow.includes("0 19 * * *"));
  assert.ok(workflow.includes("CRON_SECRET"));

  const sql = fs.readFileSync(path.resolve("supabase/backup-module.sql"), "utf8");
  assert.ok(sql.includes("backup_settings"));
  assert.ok(sql.includes("backup_logs"));
  assert.ok(sql.includes("has_role(auth.uid(), 'admin')"));

  const configApi = fs.readFileSync(path.resolve("src/routes/api/backups/config.ts"), "utf8");
  assert.ok(configApi.includes("stripSecretFromSettings"));
  assert.ok(configApi.includes("authorizeAdminBearer"));

  const navSrc = fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8");
  assert.ok(navSrc.includes("/admin/backups"));
  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.backups.tsx")));

  const envEx = fs.readFileSync(path.resolve(".env.example"), "utf8");
  for (const key of ["BACKUP_ENCRYPTION_KEY=", "CRON_SECRET=", "GOOGLE_DRIVE_REDIRECT_URI="]) {
    assert.ok(envEx.includes(key), `.env.example missing ${key}`);
  }
});

test("all 15 canonical services have unique slugs, local WebP assets, proper pillars, and complete SQL", () => {
  assert.equal(SERVICE_CATALOG.length, 15);
  const slugs = new Set(SERVICE_CATALOG.map((s) => s.slug));
  assert.equal(slugs.size, 15);
  for (const required of ["shopify-development", "wordpress-development", "ecommerce-development", "crm-erp"]) {
    assert.ok(slugs.has(required), `Missing required standalone service ${required}`);
  }
  const emailSvc = SERVICE_CATALOG.find((s) => s.slug === "email-marketing");
  assert.equal(emailSvc?.category, "get-customers", "email-marketing must live under get-customers pillar");
  const webSvc = SERVICE_CATALOG.find((s) => s.slug === "web-development");
  assert.equal(webSvc?.category, "increase-sales", "web-development must live under increase-sales pillar");
  for (const s of SERVICE_CATALOG) {
    assert.ok(s.image.startsWith("/portfolio/"), `Service ${s.slug} must use local /portfolio image`);
    assert.ok(fs.existsSync(path.join("public", s.image)), `Missing asset public${s.image}`);
    assert.ok(s.deliverables.length >= 4, `Service ${s.slug} should include at least 4 deliverable points`);
    assert.ok(s.process.length >= 3, `Service ${s.slug} should include process steps`);
    assert.ok(s.pricing.length >= 3, `Service ${s.slug} should include pricing tiers`);
    assert.ok(s.faqs.length >= 3, `Service ${s.slug} should include FAQs`);
  }
  assert.equal(resolveServiceSlug("performance-marketing"), "paid-advertising");
  assert.equal(resolveServiceSlug("seo-analytics"), "seo");
  assert.equal(resolveServiceSlug("crm-erp-development"), "crm-erp");
  assert.ok(Object.keys(LEGACY_SERVICE_SLUG_ALIASES).length >= 3);

  const newSvcSql = fs.readFileSync(path.resolve("supabase/services-shopify-wordpress-ecommerce-crm.sql"), "utf8");
  for (const slug of ["'shopify-development'", "'wordpress-development'", "'ecommerce-development'", "'crm-erp'"]) {
    assert.ok(newSvcSql.includes(slug), `New services SQL missing ${slug}`);
  }
  assert.ok(newSvcSql.includes("ON CONFLICT (slug) DO UPDATE"));
});

test("admin dual-2FA crypto: RFC 6238 TOTP, replay protection, Email OTP, IP mask, and step-up binding", () => {
  assert.equal(ADMIN_TRUST_DURATION_MS, 30 * 24 * 60 * 60 * 1000, "Trust window must be strictly 30 days");

  const secret = generateTotpSecretBase32();
  const uri = buildOtpAuthUri("aymo.digital2801@gmail.com", secret);
  assert.ok(uri.startsWith("otpauth://totp/"));
  assert.ok(uri.includes(secret));

  const nowMs = Date.now();
  const step = currentTotpStep(nowMs);
  const code = computeTotpAtStep(secret, step);
  assert.match(code, /^\d{6}$/);

  const matched = verifyTotpCode(secret, code, { nowMs });
  assert.equal(matched, step);
  // Replay protection rejects reuse of the same or earlier time step
  assert.equal(verifyTotpCode(secret, code, { nowMs, lastUsedStep: step }), null);
  assert.equal(verifyTotpCode(secret, "000000", { nowMs: nowMs + 999999 }), null);

  // Email OTP hashing & constant-time check
  const serverKey = "test-admin-security-secret-32chars!";
  const otp = generateEmailOtpCode();
  assert.match(otp, /^\d{6}$/);
  const otpHash = hashEmailOtp(otp, "user-1:login:ch-1", serverKey);
  assert.equal(verifyEmailOtpHash(otp, "user-1:login:ch-1", otpHash, serverKey), true);
  assert.equal(verifyEmailOtpHash(otp, "user-2:login:ch-1", otpHash, serverKey), false);
  assert.equal(verifyEmailOtpHash("123456", "user-1:login:ch-1", otpHash, serverKey), false);

  // IP masking & UA summary
  assert.equal(maskIpAddress("103.244.178.22"), "103.244.***.***");
  assert.equal(summarizeUserAgent("Mozilla/5.0 (Windows NT 10.0) Chrome/120.0"), "Chrome on Windows");

  // Step-up token binding (userId + action + ipHash + expiry)
  const stepToken = signStepUpToken(
    { userId: "admin-1", action: "tracking_pixels", ipHash: "ip-hash-a" },
    serverKey,
  );
  assert.equal(
    verifyStepUpToken(stepToken, { userId: "admin-1", action: "tracking_pixels", ipHash: "ip-hash-a" }, serverKey),
    true,
  );
  assert.equal(
    verifyStepUpToken(stepToken, { userId: "admin-1", action: "backup_config", ipHash: "ip-hash-a" }, serverKey),
    false,
  );
  assert.equal(
    verifyStepUpToken(stepToken, { userId: "admin-1", action: "tracking_pixels", ipHash: "ip-hash-b" }, serverKey),
    false,
  );
  assert.equal(
    verifyStepUpToken(stepToken, { userId: "admin-2", action: "tracking_pixels", ipHash: "ip-hash-a" }, serverKey),
    false,
  );
});

test("admin dual-2FA wiring protects admin shell, pixels, backups, roles, and site settings", () => {
  const sql = fs.readFileSync(path.resolve("supabase/admin-security.sql"), "utf8");
  for (const t of ["admin_security_config", "admin_trusted_devices", "admin_otp_challenges", "admin_security_logs"]) {
    assert.ok(sql.includes(t), `admin-security.sql missing table ${t}`);
  }
  assert.ok(sql.includes("has_role(auth.uid(), 'admin')"));

  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.tsx"), "utf8").includes("AdminSecurityProvider"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.pixels.tsx"), "utf8").includes("requestStepUp"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.settings.tsx"), "utf8").includes("requestStepUp"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.roles.tsx"), "utf8").includes("requestStepUp"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.backups.tsx"), "utf8").includes("x-admin-stepup"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/backups/config.ts"), "utf8").includes("enforceStepUpIfEnrolled"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes("/admin/security"));
  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.security.tsx")));
});

test("API vault, WhatsApp/Email automation, 17-platform pixels hub, command palette, and portal DB upgrades", () => {
  assert.equal(normalizeWhatsAppNumber("0300-1234567", "92"), "923001234567");
  assert.equal(normalizeWhatsAppNumber("+44 7700 900077", "92"), "447700900077");
  assert.equal(normalizeWhatsAppNumber("923001234567", "92"), "923001234567");
  assert.equal(maskSecretHint("re_1234567890abcdef", true), "••••••cdef");
  assert.equal(maskSecretHint("short", true), "••••••");
  assert.equal(maskSecretHint("no-reply@aymo.digital", false), "no-reply@aymo.digital");

  assert.ok(INTEGRATION_FIELD_CATALOG.length >= 7);
  for (const field of INTEGRATION_FIELD_CATALOG) {
    assert.ok(field.guideSteps.length >= 1, `Missing setup guide for ${field.key}`);
    if (field.guideUrl) {
      assert.ok(field.guideUrl.startsWith("https://"), `Invalid guide URL for ${field.key}`);
    }
  }

  assert.equal(PLATFORM_PIXEL_CATALOG.length, 17);
  const trackingSrc = fs.readFileSync(path.resolve("src/components/site/TrackingPixels.tsx"), "utf8");
  assert.ok(trackingSrc.includes("safePixelId"));
  assert.ok(trackingSrc.includes("x_pixel"));
  assert.ok(trackingSrc.includes("microsoft_clarity"));
  assert.ok(trackingSrc.includes("yandex_verification"));

  const sql = fs.readFileSync(path.resolve("supabase/platform-upgrades.sql"), "utf8");
  for (const t of ["integration_credentials", "automation_logs", "client_contracts", "client_change_requests"]) {
    assert.ok(sql.includes(t), `platform-upgrades.sql missing table ${t}`);
  }
  assert.ok(sql.includes("using (false)"), "integration_credentials must deny direct client reads");

  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.integrations.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/integrations/config.ts")));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/automations/notify.ts")));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.tsx"), "utf8").includes("AdminCommandPalette"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes("/admin/integrations"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/clients.documents.tsx"), "utf8").includes("client_contracts"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/clients.projects.tsx"), "utf8").includes("client_change_requests"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.portal.$clientId.tsx"), "utf8").includes("/api/automations/notify"));
});

test("master supabase/aymo.sql, DB error classifier, auto-refreshing admin fetch, and honest banners", () => {
  assert.equal(classifyDbError(""), "none");
  assert.equal(classifyDbError("Missing SUPABASE_SERVICE_ROLE_KEY"), "db_unconfigured");
  assert.equal(classifyDbError("Invalid API key"), "auth_key_error");
  assert.equal(classifyDbError("JWT expired"), "auth_key_error");
  assert.equal(classifyDbError("permission denied for table backup_settings"), "permission_denied");
  assert.equal(classifyDbError("Could not find the table 'public.site_settings' in the schema cache"), "migration_pending");
  assert.equal(classifyDbError("relation \"public.admin_security_config\" does not exist"), "migration_pending");
  assert.equal(classifyDbError("some unexpected timeout"), "db_error");

  const aymoSql = fs.readFileSync(path.resolve("supabase/aymo.sql"), "utf8");
  for (const required of [
    "public.site_settings",
    "public.admin_security_config",
    "public.admin_trusted_devices",
    "public.admin_otp_challenges",
    "public.admin_security_logs",
    "public.backup_settings",
    "public.backup_logs",
    "public.integration_credentials",
    "public.automation_logs",
    "public.client_contracts",
    "public.client_change_requests",
    "public.tracking_pixels",
    "public.my_assigned_projects()",
    "public.brand_settings",
    "public.seo_metadata",
    "public.audit_logs",
    "'admin'::public.app_role",
    "TO service_role",
    "NOTIFY pgrst, 'reload schema';",
  ]) {
    assert.ok(aymoSql.includes(required), `supabase/aymo.sql missing: ${required}`);
  }

  const fetchHelper = fs.readFileSync(path.resolve("src/lib/admin-auth-fetch.ts"), "utf8");
  assert.ok(fetchHelper.includes("refreshSession"), "adminAuthedFetch must refresh expiring tokens");
  assert.ok(fetchHelper.includes("first.status !== 401"), "adminAuthedFetch must retry once on 401");

  const secProvider = fs.readFileSync(path.resolve("src/components/admin/AdminSecurityProvider.tsx"), "utf8");
  assert.ok(secProvider.includes("Your SQL tables are NOT the problem"));
  assert.ok(secProvider.includes("adminAuthedFetch"));

  const backupsPage = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.backups.tsx"), "utf8");
  assert.ok(backupsPage.includes("dbIssue === \"migration_pending\""));
  assert.ok(backupsPage.includes("adminAuthedFetch"));

  const integrationsPage = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.integrations.tsx"), "utf8");
  assert.ok(integrationsPage.includes("dbIssue === \"migration_pending\""));
  assert.ok(integrationsPage.includes("adminAuthedFetch"));
});

test("supabase/aymo-migration.sql is PG15/16 compatible, lexically valid, and has zero bare verified identifiers", () => {
  const migSql = fs.readFileSync(path.resolve("supabase/aymo-migration.sql"), "utf8");

  for (const part of [
    "PART 1:",
    "PART 2:",
    "PART 3:",
    "PART 4:",
    "PART 5:",
    "PART 6:",
    "PART 7:",
    "CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;",
    "public.has_role(auth.uid(), 'admin'::public.app_role)",
    "NOTIFY pgrst, 'reload schema';",
  ]) {
    assert.ok(migSql.includes(part), `aymo-migration.sql missing: ${part}`);
  }

  // No active PG17-only syntax
  const activeLines = migSql.split("\n").filter((l) => !l.trimStart().startsWith("--"));
  assert.equal(
    activeLines.some((l) => /\bSET\s+transaction_timeout\b/i.test(l)),
    false,
    "active SET transaction_timeout breaks PG15/16",
  );
  assert.equal(
    activeLines.some((l) => /^GRANT\b.*\bMAINTAIN\b/i.test(l.trim())),
    false,
    "active GRANT MAINTAIN breaks PG15/16",
  );

  // Lexer check: balanced quotes/dollar-quotes and zero bare `verified` identifiers
  let i = 0;
  let bareVerified = 0;
  const n = migSql.length;
  while (i < n) {
    const ch = migSql[i];
    const nx = migSql[i + 1];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (ch === "-" && nx === "-") {
      while (i < n && migSql[i] !== "\n") i++;
      continue;
    }
    if (ch === "'" || ((ch === "E" || ch === "e") && nx === "'")) {
      const isE = ch !== "'";
      i += isE ? 2 : 1;
      let closed = false;
      while (i < n) {
        if (isE && migSql[i] === "\\") {
          i += 2;
          continue;
        }
        if (migSql[i] === "'" && migSql[i + 1] === "'") {
          i += 2;
          continue;
        }
        if (migSql[i] === "'") {
          i++;
          closed = true;
          break;
        }
        i++;
      }
      assert.ok(closed, "unclosed single-quoted string in aymo-migration.sql");
      continue;
    }
    if (ch === '"') {
      i++;
      let closed = false;
      while (i < n) {
        if (migSql[i] === '"' && migSql[i + 1] === '"') {
          i += 2;
          continue;
        }
        if (migSql[i] === '"') {
          i++;
          closed = true;
          break;
        }
        i++;
      }
      assert.ok(closed, "unclosed double-quoted identifier in aymo-migration.sql");
      continue;
    }
    if (ch === "$") {
      const m = migSql.slice(i).match(/^\$[A-Za-z_][A-Za-z0-9_]*\$|^\$\$/);
      if (m) {
        const tag = m[0];
        i += tag.length;
        const end = migSql.indexOf(tag, i);
        assert.ok(end !== -1, `unclosed dollar-quote ${tag} in aymo-migration.sql`);
        i = end + tag.length;
        continue;
      }
    }
    if (/[A-Za-z_]/.test(ch)) {
      const start = i;
      while (i < n && /[A-Za-z0-9_$]/.test(migSql[i])) i++;
      if (migSql.slice(start, i).toLowerCase() === "verified") bareVerified++;
      continue;
    }
    i++;
  }
  assert.equal(bareVerified, 0, "aymo-migration.sql must not contain bare unquoted `verified` identifier");

  // All 13 complete services remain present in PART 6
  const uniqueSvcs = new Set(migSql.match(/'50000000-0000-4000-8000-0000000000(0[1-9]|1[0-3])'/g) || []);
  assert.equal(uniqueSvcs.size, 13, "all 13 services must be present in aymo-migration.sql");

  // full-setup.sql must also omit PG17-only MAINTAIN
  const fullSql = fs.readFileSync(path.resolve("supabase/full-setup.sql"), "utf8");
  assert.equal(
    fullSql.split("\n").some((l) => !l.trimStart().startsWith("--") && /^GRANT\b.*\bMAINTAIN\b/i.test(l.trim())),
    false,
    "full-setup.sql must not grant PG17-only MAINTAIN privilege",
  );
});

test("server-env accepts SUPABASE_SECRET_KEY and legacy SUPABASE_SERVICE_ROLE_KEY and flags malformed keys", () => {
  assert.equal(classifyDbError("Missing SUPABASE_SECRET_KEY"), "db_unconfigured");
  assert.equal(
    classifyDbError("SUPABASE_SECRET_KEY contains a placeholder prefix, quote, or whitespace."),
    "db_unconfigured",
  );

  // New Supabase opaque secret key
  const newEnv = {
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SECRET_KEY: "sb_secret_test_only_1234567890",
  };
  assert.equal(getSupabaseServerUrl(newEnv), "https://example.supabase.co");
  assert.equal(getSupabaseServerKey(newEnv), "sb_secret_test_only_1234567890");
  assert.equal(isSupabaseServerReady(newEnv), true);
  assert.equal(getSupabaseServerConfigIssue(newEnv), null);

  // Legacy service role key still works and falls back to VITE_SUPABASE_URL
  const legacyEnv = {
    VITE_SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SERVICE_ROLE_KEY: "legacy_test_jwt_value",
  };
  assert.equal(getSupabaseServerUrl(legacyEnv), "https://example.supabase.co");
  assert.equal(getSupabaseServerKey(legacyEnv), "legacy_test_jwt_value");
  assert.equal(getSupabaseServerConfigIssue(legacyEnv), null);

  // Missing both keys
  assert.equal(isSupabaseServerReady({ SUPABASE_URL: "https://example.supabase.co" }), false);
  assert.ok(getSupabaseServerConfigIssue({ SUPABASE_URL: "https://example.supabase.co" })?.includes("SUPABASE_SECRET_KEY"));

  // Malformed key with placeholder prefix or quote is flagged without leaking the value
  const badKeyEnv = {
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SECRET_KEY: 'sb_secret_your_actual_key"sb_secret_fake_value',
  };
  const issue = getSupabaseServerConfigIssue(badKeyEnv);
  assert.ok(issue && issue.includes("placeholder prefix"));
  assert.equal(issue.includes("sb_secret_fake_value"), false);
});

test("meta pixel enforces Pixel ID 2374022546665581, zero-value guard, and internal portal exclusion", () => {
  assert.equal(DEFAULT_META_PIXEL_ID, "2374022546665581");
  assert.equal(isValidMetaPixelId("2374022546665581"), true);
  assert.equal(isValidMetaPixelId("abc"), false);
  assert.equal(sanitizeEventValue(0), undefined);
  assert.equal(sanitizeEventValue("0"), undefined);
  assert.equal(sanitizeEventValue(-50), undefined);
  assert.equal(sanitizeEventValue(Number.NaN), undefined);
  assert.equal(sanitizeEventValue(""), undefined);
  assert.equal(sanitizeEventValue("1500.5"), 1500.5);

  // Zero-value and orphan currency MUST be stripped before firing to Meta
  assert.deepEqual(
    cleanMetaPayload({ content_name: "Web Dev", value: 0, currency: "PKR", empty: "" }),
    { content_name: "Web Dev" },
  );
  assert.deepEqual(
    cleanMetaPayload({ content_name: "Web Dev", currency: "USD" }),
    { content_name: "Web Dev" },
  );
  assert.deepEqual(
    cleanMetaPayload({ content_name: "Web Dev", value: 250, currency: "usd" }),
    { content_name: "Web Dev", value: 250, currency: "USD" },
  );

  // Internal portal paths must never pollute ad pixel data
  assert.equal(isInternalTrackingPath("/admin"), true);
  assert.equal(isInternalTrackingPath("/admin/security"), true);
  assert.equal(isInternalTrackingPath("/clients/dashboard"), true);
  assert.equal(isInternalTrackingPath("/staff/tasks"), true);
  assert.equal(isInternalTrackingPath("/services/web-development"), false);
  assert.equal(isInternalTrackingPath("/"), false);

  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("<MetaPixel />"));
  assert.ok(rootSrc.includes("<TrackingPixels />"));
});

test("admin passkey migration, dynamic-IP-safe 30-day trust, and WebAuthn routes are wired", () => {
  const sql = fs.readFileSync(path.resolve("supabase/admin-passkeys.sql"), "utf8");
  assert.ok(sql.includes("public.admin_passkeys"));
  assert.ok(sql.includes("public.admin_passkey_challenges"));
  assert.ok(sql.includes("has_role(auth.uid(), 'admin')"));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/admin-security/passkeys.ts")));
  assert.ok(fs.existsSync(path.resolve("src/lib/admin-passkey.server.ts")));
  assert.ok(fs.existsSync(path.resolve("src/lib/passkey-client.ts")));
  assert.ok(
    fs.readFileSync(path.resolve("src/components/admin/AdminSecurityProvider.tsx"), "utf8").includes("approveLoginWithPasskey"),
  );
  assert.ok(
    fs.readFileSync(path.resolve("src/routes/api/admin-security/status.ts"), "utf8").includes('rawDevices.filter((d) => d["device_hash"] === device.deviceHash)'),
  );
  assert.ok(ADMIN_TRUST_DURATION_MS === 30 * 24 * 60 * 60 * 1000);
});

test("dynamic SSR pixels engine extracts pasted tags, validates IDs, and builds safe head/body artifacts", () => {
  assert.equal(
    extractCleanPixelValue(
      "google_site_verification",
      '<meta name="google-site-verification" content="abc123_XYZ-token" />',
    ),
    "abc123_XYZ-token",
  );
  assert.equal(
    extractCleanPixelValue(
      "google_tag_manager",
      "<script>(function(w,d,s,l,i){})(window,document,'script','dataLayer','GTM-AB12CD3');</script>",
    ),
    "GTM-AB12CD3",
  );
  assert.equal(
    extractCleanPixelValue("google_analytics", "https://www.googletagmanager.com/gtag/js?id=G-ABC1234567"),
    "G-ABC1234567",
  );
  assert.equal(
    extractCleanPixelValue("meta_pixel", "fbq('init', '2374022546665581');"),
    "2374022546665581",
  );
  assert.equal(
    extractCleanPixelValue("bing_site_verification", "<meta name='msvalidate.01' content='BING999' />"),
    "BING999",
  );

  assert.equal(validatePixelValue("google_tag_manager", "GTM-AB12CD3"), null);
  assert.ok(validatePixelValue("google_tag_manager", "invalid"));
  assert.equal(validatePixelValue("google_analytics", "G-ABC1234567"), null);
  assert.equal(validatePixelValue("google_ads", "AW-123456789"), null);
  assert.equal(validatePixelValue("meta_pixel", "2374022546665581"), null);
  assert.ok(validatePixelValue("meta_pixel", "123"));

  const artifacts = buildSsrPixelArtifacts(
    [
      {
        id: "1",
        provider: "google_site_verification",
        pixel_id: null,
        verification_code: "gsc-live-token",
        head_code: null,
        body_code: null,
        enabled: true,
      },
      {
        id: "2",
        provider: "google_tag_manager",
        pixel_id: "GTM-TEST123",
        verification_code: null,
        head_code: null,
        body_code: null,
        enabled: true,
      },
      {
        id: "3",
        provider: "google_analytics",
        pixel_id: "G-TEST12345",
        verification_code: null,
        head_code: null,
        body_code: null,
        enabled: true,
      },
      {
        id: "4",
        provider: "google_ads",
        pixel_id: "AW-123456789",
        verification_code: null,
        head_code: null,
        body_code: null,
        enabled: true,
      },
      {
        id: "5",
        provider: "meta_pixel",
        pixel_id: "2374022546665581",
        verification_code: null,
        head_code: null,
        body_code: null,
        enabled: true,
      },
    ],
    "2374022546665581",
  );

  assert.deepEqual(artifacts.metaTags, [
    { name: "google-site-verification", content: "gsc-live-token", provider: "google_site_verification" },
  ]);
  assert.deepEqual(artifacts.gtmNoscriptIds, ["GTM-TEST123"]);
  assert.deepEqual(artifacts.metaNoscriptIds, ["2374022546665581"]);
  // Exactly one gtag/js script per distinct primary ID and one base init
  assert.equal(artifacts.inlineScripts.filter((s) => s.includes("gtag('js'")).length, 1);
  assert.ok(artifacts.inlineScripts.some((s) => s.includes("GTM-TEST123")));
  assert.ok(artifacts.inlineScripts.some((s) => s.includes("eventID")));
  assert.equal(
    artifacts.inlineScripts.filter((s) => s.includes("fbq('init'")).length,
    1,
    "Primary Meta Pixel must not be initialized twice",
  );

  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("fetchEnabledTrackingPixels"));
  assert.ok(rootSrc.includes("buildSsrPixelArtifacts"));
  assert.ok(rootSrc.includes("googletagmanager.com/ns.html"));
});

test("sitemap.xml uses W3C YYYY-MM-DD lastmod dates with zero human-readable blog dates", () => {
  const invSrc = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  assert.ok(invSrc.includes("export function toSitemapIsoDate"));
  assert.ok(invSrc.includes("toSitemapIsoDate(a.isoDate || a.date)"));
  assert.equal(invSrc.includes('lastModified: a.date || "2026-12-20"'), false);

  const sitemapSrc = fs.readFileSync(path.resolve("src/routes/sitemap[.]xml.ts"), "utf8");
  assert.ok(sitemapSrc.includes("toSitemapIsoDate(item.lastModified)"));

  // Ensure every blog article file declares a strict YYYY-MM-DD isoDate
  for (const file of [
    "src/lib/blog-data.ts",
    "src/lib/blog-phase1.ts",
    "src/lib/blog-phase2.ts",
    "src/lib/blog-phase3.ts",
    "src/lib/blog-phase4.ts",
    "src/lib/blog-phase5.ts",
  ]) {
    const src = fs.readFileSync(path.resolve(file), "utf8");
    const dateCount = (src.match(/^\s*date:\s*"/gm) || []).length;
    const isoMatches = [...src.matchAll(/^\s*isoDate:\s*"([^"]+)"/gm)].map((m) => m[1]);
    assert.equal(isoMatches.length, dateCount, `${file} must have isoDate for every article`);
    for (const d of isoMatches) {
      assert.match(d, /^\d{4}-\d{2}-\d{2}$/, `Invalid isoDate ${d} in ${file}`);
    }
  }
});

test("live analytics engine mounts VisitorTracker, parses mobile UAs, classifies WhatsApp/booking clicks, and aggregates live visitors", () => {
  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("<VisitorTracker />"), "__root.tsx must mount <VisitorTracker />");

  assert.equal(isPrivateAnalyticsPath("/admin/analytics"), true);
  assert.equal(isPrivateAnalyticsPath("/clients/dashboard"), true);
  assert.equal(isPrivateAnalyticsPath("/contact"), false);

  const mobileUa = parseUserAgentInfo("Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1");
  assert.equal(mobileUa.device, "mobile");
  assert.equal(mobileUa.os, "iOS");
  assert.equal(mobileUa.browser, "Safari");
  assert.equal(mobileUa.isBot, false);

  const botUa = parseUserAgentInfo("Googlebot/2.1 (+http://www.google.com/bot.html)");
  assert.equal(botUa.isBot, true);

  assert.equal(classifyLinkClick("https://wa.me/923001234567?text=Hi")?.event, "whatsapp_click");
  assert.equal(classifyLinkClick("/contact?mode=booking", "https://aymo.digital")?.event, "booking_click");
  assert.equal(classifyLinkClick("/contact?mode=quote", "https://aymo.digital")?.event, "quote_click");
  assert.equal(classifyLinkClick("tel:+923001234567")?.event, "call_click");
  assert.equal(classifyLinkClick("mailto:hello@aymo.digital")?.event, "email_click");

  assert.equal(resolveTrafficSource("?fbclid=abc123", "", "aymo.digital").source, "facebook_ads");
  assert.equal(resolveTrafficSource("", "https://www.google.com/search?q=aymo", "aymo.digital").source, "google");

  const now = Date.now();
  const summary = buildAnalyticsSummary({
    days: 7,
    nowMs: now,
    liveRows: [
      {
        path: "/services/web-development",
        event: "whatsapp_click",
        session_id: "mob-1",
        meta: { device: "mobile", browser: "Safari", os: "iOS", source: "instagram", country: "PK" },
        created_at: new Date(now - 10_000).toISOString(),
        referrer: "",
      },
      {
        path: "/contact",
        event: "heartbeat",
        session_id: "desk-1",
        meta: { device: "desktop", browser: "Chrome", os: "Windows", source: "google" },
        created_at: new Date(now - 25_000).toISOString(),
        referrer: "",
      },
      {
        path: "/",
        event: "page_view",
        session_id: "old-1",
        meta: { device: "mobile", source: "direct" },
        created_at: new Date(now - 10 * 60_000).toISOString(),
        referrer: "",
      },
    ],
    periodRows: [
      {
        path: "/services/web-development",
        event: "page_view",
        session_id: "mob-1",
        meta: { device: "mobile", browser: "Safari", os: "iOS", source: "instagram", country: "PK" },
        created_at: new Date(now - 60_000).toISOString(),
        referrer: "",
      },
      {
        path: "/services/web-development",
        event: "whatsapp_click",
        session_id: "mob-1",
        meta: { device: "mobile", source: "instagram", placement: "floating_whatsapp" },
        created_at: new Date(now - 10_000).toISOString(),
        referrer: "",
      },
      {
        path: "/contact",
        event: "page_view",
        session_id: "desk-1",
        meta: { device: "desktop", source: "google", mode: "booking" },
        created_at: new Date(now - 30_000).toISOString(),
        referrer: "",
      },
      {
        path: "/contact",
        event: "booking_click",
        session_id: "desk-1",
        meta: { device: "desktop", source: "google" },
        created_at: new Date(now - 20_000).toISOString(),
        referrer: "",
      },
    ],
    leads: [],
    diagnostics: { serverKeyReady: true, eventsError: null, leadsErrors: [] },
  });

  assert.equal(summary.kpis.liveNow, 2);
  assert.equal(summary.kpis.liveMobile, 1);
  assert.equal(summary.kpis.liveDesktop, 1);
  assert.equal(summary.kpis.whatsappClicks, 1);
  assert.equal(summary.kpis.contactVisits, 1);
  assert.equal(summary.kpis.bookingClicks, 1);
  assert.equal(summary.pages[0]?.path, "/services/web-development");
  assert.equal(summary.pages[0]?.whatsappClicks, 1);
  assert.equal(summary.live.find((v) => v.sessionId === "mob-1")?.hasIntent, true);
});

test("PageSpeed optimizations: CSP allows Meta CAPI gateways, fonts non-blocking, hero preloaded, WebP logo ready, SSR pixel cache invalidatable", () => {
  const serverSrc = fs.readFileSync(path.resolve("src/server.ts"), "utf8");
  assert.ok(serverSrc.includes("https://*.on.aws"));
  assert.ok(serverSrc.includes("https://*.cloud.run"));

  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes('rel: "preload", as: "style", href: GOOGLE_FONTS_URL'));
  assert.ok(rootSrc.includes("ASYNC_FONTS_BOOTSTRAP"));

  const indexSrc = fs.readFileSync(path.resolve("src/routes/index.tsx"), "utf8");
  assert.ok(indexSrc.includes('rel: "preload"'));
  assert.ok(indexSrc.includes('fetchPriority: "high"'));

  const homeSrc = fs.readFileSync(path.resolve("src/components/premium-home.tsx"), "utf8");
  assert.ok(homeSrc.includes('fetchPriority="high"'));
  assert.ok(!homeSrc.includes('style={{ backgroundImage: `url(${heroImage})` }}'));

  const pixelsSrc = fs.readFileSync(path.resolve("src/lib/pixels-engine.ts"), "utf8");
  assert.ok(pixelsSrc.includes("export function invalidateTrackingPixelsCache"));

  const webpSize = fs.statSync(path.resolve("public/aymo-logo.webp")).size;
  const pngSize = fs.statSync(path.resolve("public/aymo-logo.png")).size;
  assert.ok(webpSize > 0 && webpSize < pngSize);
});

test("inbound lead alerts escape HTML, format WhatsApp summary, and wire ADMIN_ALERT_EMAIL across forms", () => {
  assert.ok(INTEGRATION_FIELD_CATALOG.some((f) => f.key === "ADMIN_ALERT_EMAIL"));

  const built = buildInboundLeadMessages({
    source: "booking",
    name: "Ali <script>alert(1)</script>",
    email: "ali@example.com",
    phone: "+923001234567",
    service: "SEO & AI Search",
    budget: "$2,500",
    details: "Need <b>fast</b> growth",
  });

  assert.equal(built.replySubject, "Booking Request Received — AYMO DIGITAL");
  assert.ok(built.adminHtml.includes("&lt;script&gt;alert(1)&lt;/script&gt;"));
  assert.ok(!built.adminHtml.includes("<script>"));
  assert.ok(built.adminHtml.includes("&lt;b&gt;fast&lt;/b&gt;"));
  assert.ok(built.whatsappBody.includes("New Booking Request"));
  assert.ok(built.whatsappBody.includes("+923001234567"));

  const contactSrc = fs.readFileSync(path.resolve("src/routes/contact.tsx"), "utf8");
  assert.ok(contactSrc.includes("/api/leads/notify"));

  const homeSrc = fs.readFileSync(path.resolve("src/components/premium-home.tsx"), "utf8");
  assert.ok(homeSrc.includes("/api/leads/notify"));
  assert.ok(homeSrc.includes('sizes="(max-width: 767px) 100vw, (max-width: 1024px) 50vw, 33vw"'));

  const quoteApiSrc = fs.readFileSync(path.resolve("src/routes/api/pricing/quotes.ts"), "utf8");
  assert.ok(quoteApiSrc.includes("triggerInboundLeadNotification"));

  const configApiSrc = fs.readFileSync(path.resolve("src/routes/api/integrations/config.ts"), "utf8");
  for (const field of INTEGRATION_FIELD_CATALOG) {
    assert.ok(
      configApiSrc.includes(`"${field.key}"`),
      `Expected /api/integrations/config KeyEnum to allow ${field.key}`,
    );
  }
});

test("proposal helpers validate tokens, compute totals/expiry, and Client Dashboard uses zero mock data", () => {
  assert.equal(isValidShareToken("abc12345_XYZ-99"), true);
  assert.equal(isValidShareToken("bad token!"), false);
  assert.equal(isValidShareToken("short"), false);

  assert.equal(formatMoneySymbol("PKR", 50000), "Rs 50,000");
  assert.equal(formatMoneySymbol("GBP", 1250.5), "£1,250.50");
  assert.equal(formatMoneySymbol("USD", 999), "$999");

  const items = normalizeProposalItems([
    { name: "Web Redesign", qty: 1, price: 2000 },
    { name: "SEO Setup", qty: 2, price: 250 },
  ]);
  const totals = computeProposalTotals(items, 100);
  assert.equal(totals.subtotal, 2500);
  assert.equal(totals.discount, 100);
  assert.equal(totals.total, 2400);

  assert.equal(isProposalExpired("2020-01-01", Date.parse("2026-12-26T00:00:00Z")), true);
  assert.equal(isProposalExpired("2030-01-01", Date.parse("2026-12-26T00:00:00Z")), false);

  assert.match(buildAutoInvoiceNumber("a1b2c3d4-e5f6", "2026-12-26T00:00:00Z"), /^AYMO-202612-A1B2C3$/);

  const emptyMetrics = buildClientDashboardMetrics({
    projects: [],
    tasks: [],
    milestones: [],
    invoices: [],
    activities: [],
    nowMs: Date.parse("2026-12-26T12:00:00Z"),
  });
  assert.equal(emptyMetrics.totalProjects, 0);
  assert.equal(emptyMetrics.donePct, 0);
  assert.equal(emptyMetrics.inProgressPct, 0);
  assert.equal(emptyMetrics.backlogPct, 0);
  assert.equal(emptyMetrics.trackerDays.length, 6);
  assert.ok(emptyMetrics.trackerDays.every((d) => d.totalCount === 0 && d.heightPct === 0));

  const populated = buildClientDashboardMetrics({
    projects: [
      { id: "p1", title: "Site", status: "completed", progress: 100, due_date: null },
      { id: "p2", title: "SEO", status: "in_progress", progress: 40, due_date: null },
    ],
    tasks: [
      {
        id: "t1",
        title: "Audit",
        status: "done",
        priority: "high",
        progress: 100,
        created_at: "2026-12-26T08:00:00Z",
      },
    ],
    milestones: [{ id: "m1", status: "pending", due_date: null }],
    invoices: [
      { id: "i1", currency: "USD", total: 1000, amount_paid: 400, status: "partial" },
      { id: "i2", currency: "PKR", total: 50000, amount_paid: 50000, status: "paid" },
    ],
    activities: [
      { id: "a1", action: "login", description: "Logged in", created_at: "2026-12-26T10:00:00Z" },
    ],
    nowMs: Date.parse("2026-12-26T12:00:00Z"),
  });
  assert.equal(populated.donePct, 50);
  assert.equal(populated.inProgressPct, 50);
  assert.equal(populated.billingByCurrency.length, 2);
  assert.equal(populated.primaryDue, 600);
  assert.equal(populated.trackerDays[5]?.totalCount, 2);

  const dashboardSrc = fs.readFileSync(path.resolve("src/routes/clients.dashboard.tsx"), "utf8");
  for (const mockStr of [
    "Cindy Marlina",
    "Robbie Harrison",
    "Mavis Mata",
    "CQ8PRAH3SQK",
    "Research User",
    "Hello can you check the latest work ?",
    "Total project {projects.length || 100}",
  ]) {
    assert.equal(
      dashboardSrc.includes(mockStr),
      false,
      `Found leftover mock data string in clients.dashboard.tsx: ${mockStr}`,
    );
  }
});

test("drip engine, ad attribution round-trip, executive digest escaping, and route guards", () => {
  // 1. Attribution format/parse round-trip
  const block = formatAttributionBlock({
    utm_source: "facebook",
    utm_medium: "cpc",
    utm_campaign: "winter_growth",
    fbclid: "IwAR123456",
    landing_page: "/services/seo?utm_source=facebook",
    referrer: "https://l.facebook.com/",
  });
  assert.ok(block.startsWith("[ATTRIBUTION] "));
  const parsed = parseAttributionBlock(`Project inquiry notes\n\n${block}`);
  assert.equal(parsed?.utm_source, "facebook");
  assert.equal(parsed?.utm_medium, "cpc");
  assert.equal(parsed?.utm_campaign, "winter_growth");
  assert.equal(parsed?.fbclid, "IwAR123456");
  assert.equal(summarizeAttributionLabel(parsed), "Meta Ads (winter_growth)");

  // 2. Drip template rendering
  const rendered = renderDripTemplate(
    "Hi {{first_name}}, checking in on {{service}}{{company_clause}}!",
    { name: "Ali Khan", service: "Shopify Store", company: "Acme PK" },
  );
  assert.equal(rendered, "Hi Ali, checking in on Shopify Store for Acme PK!");

  // 3. Drip step eligibility (timing, closed stages, dedup marker)
  const nowMs = Date.parse("2026-12-26T12:00:00Z");
  const tooEarly = {
    id: "l1",
    name: "Early Lead",
    email: "early@example.com",
    stage: "new",
    created_at: new Date(nowMs - 24 * 3_600_000).toISOString(),
  };
  assert.equal(isLeadEligibleForDripStep(tooEarly, "day2", DEFAULT_DRIP_CONFIG.day2, nowMs).eligible, false);

  const dueDay2 = {
    id: "l2",
    name: "Day2 Lead",
    email: "d2@example.com",
    stage: "new",
    created_at: new Date(nowMs - 60 * 3_600_000).toISOString(),
  };
  assert.equal(isLeadEligibleForDripStep(dueDay2, "day2", DEFAULT_DRIP_CONFIG.day2, nowMs).eligible, true);
  assert.equal(
    isLeadEligibleForDripStep(
      { ...dueDay2, notes: buildDripSentMarker("day2", "2026-12-25T10:00:00Z") },
      "day2",
      DEFAULT_DRIP_CONFIG.day2,
      nowMs,
    ).eligible,
    false,
  );
  assert.equal(
    isLeadEligibleForDripStep({ ...dueDay2, stage: "won" }, "day2", DEFAULT_DRIP_CONFIG.day2, nowMs).eligible,
    false,
  );
  assert.equal(
    isLeadEligibleForDripStep({ ...dueDay2, stage: "replied" }, "day2", DEFAULT_DRIP_CONFIG.day2, nowMs).eligible,
    false,
  );

  const dueDay7 = {
    id: "l3",
    name: "Day7 Lead",
    email: "d7@example.com",
    stage: "contacted",
    created_at: new Date(nowMs - 180 * 3_600_000).toISOString(),
  };
  assert.equal(isLeadEligibleForDripStep(dueDay7, "day7", DEFAULT_DRIP_CONFIG.day7, nowMs).eligible, true);

  // 4. Attribution breakdown + revenue sorting
  const breakdown = buildAttributionBreakdown({
    leads: [
      {
        id: "lead-meta",
        email: "meta@example.com",
        stage: "won",
        value_usd: 2000,
        notes: formatAttributionBlock({ utm_source: "facebook", utm_medium: "cpc", utm_campaign: "q4_meta", fbclid: "fb1" }),
        created_at: new Date(nowMs - 48 * 3_600_000).toISOString(),
      },
      {
        id: "lead-google",
        email: "google@example.com",
        stage: "new",
        value_usd: 500,
        notes: formatAttributionBlock({ utm_source: "google", utm_medium: "cpc", utm_campaign: "<script>xss</script>", gclid: "g1" }),
        created_at: new Date(nowMs - 12 * 3_600_000).toISOString(),
      },
    ],
    proposals: [
      { id: "p1", lead_id: "lead-meta", client_email: "meta@example.com", status: "accepted", total: 2000, currency: "USD", created_at: new Date(nowMs - 20 * 3_600_000).toISOString() },
    ],
    invoices: [
      { id: "i1", proposal_id: "p1", client_email: "meta@example.com", status: "paid", total: 2000, amount_paid: 2000, currency: "USD", created_at: new Date(nowMs - 10 * 3_600_000).toISOString(), paid_at: new Date(nowMs - 5 * 3_600_000).toISOString() },
      { id: "i2", client_email: "pending@example.com", status: "sent", total: 50000, amount_paid: 0, currency: "PKR", created_at: new Date(nowMs - 5 * 3_600_000).toISOString() },
    ],
  });
  assert.equal(breakdown[0]?.channel, "Meta Ads");
  assert.equal(breakdown[0]?.campaign, "q4_meta");
  assert.equal(breakdown[0]?.paidRevenueByCurrency["USD"], 2000);
  assert.equal(breakdown[0]?.conversionRate, 100);

  // 5. Executive digest HTML escaping & KPI math
  const digest = buildExecutiveDigest({
    period: "daily",
    events: [
      { event: "page_view", session_id: "s1", created_at: new Date(nowMs - 2 * 3_600_000).toISOString() },
      { event: "page_view", session_id: "s1", created_at: new Date(nowMs - 1 * 3_600_000).toISOString() },
      { event: "page_view", session_id: "s2", created_at: new Date(nowMs - 1 * 3_600_000).toISOString() },
    ],
    leads: [
      { id: "lead-google", email: "g@example.com", notes: formatAttributionBlock({ utm_source: "google", utm_medium: "cpc", utm_campaign: "<script>xss</script>" }), created_at: new Date(nowMs - 2 * 3_600_000).toISOString() },
    ],
    bookings: [{ id: "b1", created_at: new Date(nowMs - 3 * 3_600_000).toISOString() }],
    proposals: [{ id: "p1", status: "accepted", total: 2000, currency: "USD", created_at: new Date(nowMs - 4 * 3_600_000).toISOString() }],
    invoices: [{ id: "i1", status: "paid", total: 2000, amount_paid: 2000, currency: "USD", created_at: new Date(nowMs - 5 * 3_600_000).toISOString(), paid_at: new Date(nowMs - 5 * 3_600_000).toISOString() }],
    nowMs,
  });
  assert.equal(digest.visitors, 2);
  assert.equal(digest.pageViews, 3);
  assert.equal(digest.newLeads, 1);
  assert.equal(digest.bookings, 1);
  assert.equal(digest.acceptedProposals, 1);
  assert.equal(digest.emailHtml.includes("<script>"), false, "Executive digest email must escape HTML");
  assert.ok(digest.emailHtml.includes("&lt;script&gt;xss&lt;/script&gt;"));

  // 6. Source wiring & auth guards
  assert.ok(fs.readFileSync(path.resolve("src/components/site/VisitorTracker.tsx"), "utf8").includes("captureAttributionFromLocation"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/contact.tsx"), "utf8").includes("appendAttributionNote"));
  assert.ok(fs.readFileSync(path.resolve("src/components/premium-home.tsx"), "utf8").includes("appendAttributionNote"));
  assert.ok(fs.readFileSync(path.resolve("src/components/pricing/CustomQuoteModal.tsx"), "utf8").includes("getStoredAttribution"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/cron/lead-drip.ts"), "utf8").includes("verifyCronSecretHeader"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/cron/executive-digest.ts"), "utf8").includes("verifyCronSecretHeader"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/admin/automations.ts"), "utf8").includes("authorizeAdminBearer"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes("/admin/automations"));

  const vercel = JSON.parse(fs.readFileSync(path.resolve("vercel.json"), "utf8"));
  assert.ok(vercel.crons.some((c) => c.path === "/api/cron/lead-drip"));
  assert.ok(vercel.crons.some((c) => c.path === "/api/cron/executive-digest"));
});

test("full PWA across every portal, Consent Mode v2, ROI Calculator, and dedicated Case Study pages", () => {
  // 1. Web App Manifest & PNG icon compliance
  const manifest = JSON.parse(fs.readFileSync(path.resolve("public/manifest.webmanifest"), "utf8"));
  assert.equal(manifest.id, "/");
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.scope, "/");
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.short_name.length <= 12, "short_name must be <= 12 chars");
  assert.ok(manifest.icons.some((i) => i.sizes === "192x192" && i.purpose === "any"));
  assert.ok(manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "any"));
  assert.ok(manifest.icons.some((i) => i.sizes === "512x512" && i.purpose === "maskable"));
  for (const file of [
    "public/pwa-192x192.png",
    "public/pwa-512x512.png",
    "public/pwa-maskable-512x512.png",
    "public/apple-touch-icon.png",
    "public/sw.js",
    "public/offline.html",
  ]) {
    assert.ok(fs.existsSync(path.resolve(file)), `Missing PWA asset ${file}`);
  }
  const shortcutUrls = manifest.shortcuts.map((s) => s.url);
  for (const expected of ["/roi-calculator", "/clients/dashboard", "/admin", "/staff/dashboard", "/work"]) {
    assert.ok(shortcutUrls.includes(expected), `Manifest shortcuts missing ${expected}`);
  }

  // 2. Service Worker bypasses private APIs & auth requests
  const swSrc = fs.readFileSync(path.resolve("public/sw.js"), "utf8");
  assert.ok(swSrc.includes('url.pathname.startsWith("/api/")'));
  assert.ok(swSrc.includes('request.headers.get("authorization")'));
  assert.ok(swSrc.includes("/offline.html"));

  // 3. CSP allows worker-src and manifest-src
  const serverSrc = fs.readFileSync(path.resolve("src/server.ts"), "utf8");
  assert.ok(serverSrc.includes("worker-src 'self'"));
  assert.ok(serverSrc.includes("manifest-src 'self'"));

  // 4. PWAInstallButton wired into EVERY portal & public shell
  for (const shellPath of [
    "src/components/site.tsx",
    "src/routes/_authenticated/admin.tsx",
    "src/components/portal/PortalShell.tsx",
    "src/components/portal/StaffShell.tsx",
    "src/routes/manager.tsx",
    "src/departments/shared/DeptPortal.tsx",
    "src/routes/portal.index.tsx",
  ]) {
    assert.ok(
      fs.readFileSync(path.resolve(shellPath), "utf8").includes("PWAInstallButton"),
      `${shellPath} must render PWAInstallButton`,
    );
  }
  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("PWAGlobalHost"));
  assert.ok(rootSrc.includes("manifest.webmanifest"));
  assert.ok(rootSrc.includes("apple-touch-icon.png"));
  assert.ok(rootSrc.includes("CookieConsentBanner"));
  assert.ok(rootSrc.includes("CONSENT_MODE_BOOTSTRAP_SCRIPT"));

  // 5. Consent Mode v2 helpers
  const denied = buildGtagConsentPayload({ analytics: false, marketing: false });
  assert.equal(denied.ad_storage, "denied");
  assert.equal(denied.analytics_storage, "denied");
  assert.equal(denied.security_storage, "granted");
  const granted = buildGtagConsentPayload({ analytics: true, marketing: true });
  assert.equal(granted.ad_user_data, "granted");
  assert.equal(granted.ad_personalization, "granted");
  assert.equal(isConsentPathExcluded("/admin/crm"), true);
  assert.equal(isConsentPathExcluded("/clients/dashboard"), true);
  assert.equal(isConsentPathExcluded("/roi-calculator"), false);
  assert.ok(CONSENT_MODE_BOOTSTRAP_SCRIPT.includes("wait_for_update:500"));

  // 6. ROI Calculator multi-currency math
  const usdRoi = calculateRoiEstimate({
    industryId: "ecommerce",
    currency: "USD",
    monthlyBudget: 2500,
    dealValue: 85,
    channelMix: "full_stack",
  });
  assert.ok(usdRoi.estimatedLeads > 0);
  assert.ok(usdRoi.expectedRevenue > 0);
  assert.equal(usdRoi.sixMonthProjection.length, 6);
  assert.ok(usdRoi.summaryText.includes("[ROI_CALCULATOR]"));
  assert.equal(formatRoiMoney(2500, "GBP"), "£2,500");
  assert.equal(formatRoiMoney(450000, "PKR"), "PKR 450,000");

  // 7. Dedicated SEO Case Study pages
  assert.equal(portfolioProjects.length, 6);
  for (const study of portfolioProjects) {
    assert.equal(getCaseStudyBySlug(study.id)?.name, study.name);
    assert.ok(study.metrics.length >= 3);
    assert.ok(fs.existsSync(path.join("public", study.image)), `Missing image public${study.image}`);
  }
  assert.ok(fs.existsSync(path.resolve("src/routes/work_.$slug.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/roi-calculator.tsx")));
});

test("Web Push helpers validate subscriptions, sanitize payloads, and wire all three portals", () => {
  const validSub = {
    endpoint: "https://fcm.googleapis.com/fcm/send/abcdefghijklmnopqrstuvwxyz123456",
    keys: {
      p256dh: "BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM",
      auth: "tBHItJI5svbpez7KI4CCXg",
    },
  };
  assert.equal(isValidPushSubscription(validSub), true);
  assert.equal(isValidPushSubscription({ ...validSub, endpoint: "http://insecure.example/push" }), false);
  assert.equal(isValidPushSubscription({ endpoint: validSub.endpoint, keys: { p256dh: "short", auth: "x" } }), false);

  assert.equal(sanitizePushUrl("/admin/invoices"), "/admin/invoices");
  assert.equal(sanitizePushUrl("https://evil.example/phish"), "/");
  assert.equal(sanitizePushUrl("//evil.example"), "/");

  const payload = buildPushPayload({
    kind: "new_lead",
    title: "  New Lead:  Ali Khan  ",
    body: "Website redesign inquiry",
    url: "/admin/crm",
  });
  assert.equal(payload.title, "New Lead: Ali Khan");
  assert.equal(payload.url, "/admin/crm");
  assert.equal(payload.tag, "aymo-new_lead");

  const stored = upsertStoredSubscription([], {
    id: "sub1",
    endpoint: validSub.endpoint,
    keys: validSub.keys,
    role: "admin",
    userId: "u1",
    email: "admin@aymo.digital",
    label: "iPhone PWA",
    createdAt: "2026-12-26T00:00:00Z",
  });
  assert.equal(stored.length, 1);
  const parsed = parseStoredSubscriptionsJson(JSON.stringify(stored));
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0]?.role, "admin");
  assert.equal(removeStoredSubscriptionByEndpoint(parsed, validSub.endpoint).length, 0);
  assert.equal(detectDeviceLabel("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)"), "iPhone PWA");
  assert.equal(detectDeviceLabel("Mozilla/5.0 (Linux; Android 14)"), "Android PWA");

  // Service worker handles push events
  const swSrc = fs.readFileSync(path.resolve("public/sw.js"), "utf8");
  assert.ok(swSrc.includes('addEventListener("push"'));
  assert.ok(swSrc.includes("showNotification"));

  // PushNotificationToggle mounted across Admin, Client, and Staff shells
  for (const shell of [
    "src/routes/_authenticated/admin.tsx",
    "src/components/portal/PortalShell.tsx",
    "src/components/portal/StaffShell.tsx",
  ]) {
    assert.ok(
      fs.readFileSync(path.resolve(shell), "utf8").includes("PushNotificationToggle"),
      `${shell} must render PushNotificationToggle`,
    );
  }
});

test("Stripe webhook signature, settlement math, bank proof markers, and receipts are hardened", () => {
  // 1. Stripe HMAC-SHA256 verification
  const secret = "whsec_test_secret_1234567890";
  const rawBody = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
  const nowSec = 1_700_000_000;
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`${nowSec}.${rawBody}`, "utf8")
    .digest("hex");

  assert.equal(
    verifyStripeWebhookSignature(rawBody, `t=${nowSec},v1=${sig}`, secret, nowSec).valid,
    true,
  );
  assert.equal(
    verifyStripeWebhookSignature(`${rawBody} `, `t=${nowSec},v1=${sig}`, secret, nowSec).valid,
    false,
  );
  assert.equal(
    verifyStripeWebhookSignature(rawBody, `t=${nowSec},v1=${sig}`, "whsec_wrong", nowSec).valid,
    false,
  );
  assert.equal(
    verifyStripeWebhookSignature(rawBody, `t=${nowSec - 600},v1=${sig}`, secret, nowSec).valid,
    false,
  );

  // 2. Unit amount conversion (including zero-decimal currencies)
  assert.equal(formatStripeUnitAmount(125.5, "USD"), 12550);
  assert.equal(formatStripeUnitAmount(5000, "PKR"), 500000);
  assert.equal(formatStripeUnitAmount(1500, "JPY"), 1500);

  // 3. Settlement idempotency math
  const s1 = computeInvoiceSettlement({ total: 1000, amount_paid: 0, status: "sent" });
  assert.equal(s1.remainingBalance, 1000);
  assert.equal(s1.isFullyPaid, true);
  assert.equal(s1.wasAlreadyPaid, false);

  const s2 = computeInvoiceSettlement({ total: 1000, amount_paid: 1000, status: "paid" });
  assert.equal(s2.wasAlreadyPaid, true);
  assert.equal(s2.remainingBalance, 0);

  // 4. Bank proof marker round-trip & clean notes stripping
  const notes1 = appendBankProofMarker("Net 7 payment terms", {
    id: "prf123",
    reference: "TXN-887766",
    payerName: "Tariq Ali",
    bankName: "Wise",
    amount: 500,
    currency: "GBP",
    submittedAt: "2026-12-26T10:00:00Z",
    status: "pending",
  });
  assert.equal(stripBankProofMarkers(notes1), "Net 7 payment terms");
  const parsedProofs = parseBankProofEntries(notes1);
  assert.equal(parsedProofs.length, 1);
  assert.equal(parsedProofs[0]?.reference, "TXN-887766");
  const verified = updateBankProofStatusInNotes(notes1, "prf123", {
    status: "verified",
    reviewedBy: "admin@aymo.digital",
  });
  assert.equal(verified.updatedEntry?.status, "verified");
  assert.equal(parseBankProofEntries(verified.notes)[0]?.status, "verified");

  // 5. Receipt email HTML escapes user input
  const receipt = buildReceiptEmailMessages({
    invoice: {
      id: "inv1",
      number: "INV-2026-01",
      client_name: "<script>alert(1)</script>",
      client_email: "client@example.com",
      total: 1200,
      amount_paid: 1200,
      currency: "USD",
    },
    paymentMethod: "Stripe (Card)",
    reference: "pi_12345",
    amountPaid: 1200,
    paidAt: "2026-12-26T10:00:00Z",
    invoiceUrl: "https://www.aymo.digital/invoice/token123",
  });
  assert.equal(receipt.html.includes("<script>"), false);
  assert.ok(receipt.html.includes("&lt;script&gt;"));
  assert.ok(receipt.html.includes("PAID RECEIPT"));

  // 6. Auth & signature security source guards
  const webhookSrc = fs.readFileSync(path.resolve("src/routes/api/payments/stripe-webhook.ts"), "utf8");
  assert.ok(webhookSrc.includes("verifyStripeWebhookSignature"));
  const adminActionSrc = fs.readFileSync(path.resolve("src/routes/api/admin/invoices/action.ts"), "utf8");
  assert.ok(adminActionSrc.includes("authorizeAdminBearer"));
  assert.ok(fs.existsSync(path.resolve("src/routes/invoice.$token.tsx")));
});

test("Free SEO Audit, Smart Lead Scoring, Calendar Booking, Referrals, Retainers & Profit Tracker", () => {
  // 1. Live SEO audit normalization & HTML evaluation
  assert.equal(normalizeDomainInput("example.com")?.hostname, "example.com");
  assert.equal(normalizeDomainInput("ftp://example.com"), null);
  assert.equal(normalizeDomainInput("javascript:alert(1)"), null);
  assert.equal(normalizeDomainInput("notadomain"), null);

  const report = evaluateHtmlAudit({
    html: `<html lang="en"><head><title>Aymo Digital — Web Development &amp; SEO Agency</title><meta name="description" content="We build high-converting websites, technical SEO systems, and scalable growth funnels for ambitious founders across the UK and US."><meta name="viewport" content="width=device-width, initial-scale=1"><meta property="og:title" content="Aymo"><meta property="og:image" content="https://aymo.digital/og.png"><link rel="canonical" href="https://aymo.digital/"><script type="application/ld+json">{}</script></head><body><h1>Growth Engineering</h1><img src="/a.png" alt="Hero" /></body></html>`,
    finalUrl: "https://aymo.digital/",
    responseMs: 220,
    htmlBytes: 12_000,
    isHttps: true,
  });
  assert.ok(report.overallScore >= 85, `Expected high score, got ${report.overallScore}`);
  assert.equal(report.categories.length, 4);

  const auditEmail = buildAuditReportEmail({
    name: "<img src=x onerror=alert(1)>",
    report,
    bookUrl: "https://www.aymo.digital/book",
  });
  assert.equal(auditEmail.html.includes("<img src=x"), false);
  assert.ok(auditEmail.html.includes("&lt;img src=x"));

  // 2. Smart lead scoring (Hot / Warm / Cold)
  const hot = calculateLeadScore({
    email: "ceo@acme.co.uk",
    phone: "+447700900077",
    company: "Acme Ltd",
    source: "booking",
    budgetText: "$6,000",
    hasReferral: true,
    attribution: { gclid: "test_gclid" },
  });
  assert.equal(hot.temperature, "hot");
  assert.ok(hot.score >= 70);

  const cold = calculateLeadScore({
    email: "random@gmail.com",
    source: "website",
  });
  assert.equal(cold.temperature, "cold");
  assert.ok(cold.score < 40);

  const warm = calculateLeadScore({
    email: "owner@business.co",
    phone: "+923001234567",
    source: "audit",
    budgetText: "$1,000",
  });
  assert.equal(warm.temperature, "warm");

  // 3. Calendar slots, Jitsi Meet link, and .ics generation
  const slots = getAvailableSlotsForDate("2027-01-15", ["10:00", "14:30"], new Date("2027-01-10T08:00:00Z"));
  assert.equal(slots.find((s) => s.time === "10:00")?.available, false);
  assert.equal(slots.find((s) => s.time === "14:30")?.available, false);
  assert.equal(slots.find((s) => s.time === "11:00")?.available, true);

  assert.equal(generateMeetingUrl("abc-123", "video"), "https://meet.jit.si/aymo-digital-abc123");
  assert.equal(generateMeetingUrl("abc-123", "whatsapp"), null);
  assert.equal(generateMeetingUrl("abc-123", "phone"), null);

  const ics = buildBookingIcs({
    id: "bk-1",
    date: "2027-01-15",
    time: "15:00",
    title: "Discovery Call",
    description: "SEO walkthrough",
    location: "https://meet.jit.si/aymo-digital-bk1",
  });
  assert.ok(ics.includes("BEGIN:VCALENDAR"));
  assert.ok(ics.includes("DTSTART:20270115T100000Z")); // 15:00 PKT = 10:00 UTC

  // 4. Referral engine helpers
  const refCode = generateReferralCode("Ali Raza", "client-99f8");
  assert.equal(refCode, "ALIR-99F8");
  assert.equal(parseReferralMarker("Lead note [REF:ALIR-99F8] end"), "ALIR-99F8");
  assert.equal(parseReferralMarker("No marker here"), null);
  assert.equal(computeReferralCommission(2500, 10), 250);
  assert.equal(computeReferralCommission(1000, 99), 500); // capped at 50%

  // 5. Retainers & Project Profit Tracker
  assert.equal(advanceBillingDate("2026-12-01", "monthly"), "2027-01-01");
  assert.equal(advanceBillingDate("2026-12-01", "quarterly"), "2027-03-01");
  assert.equal(advanceBillingDate("2026-12-01", "yearly"), "2027-12-01");

  const retSummary = computeRetainerSummary(
    [
      {
        id: "r1",
        clientName: "Acme",
        clientEmail: "a@acme.com",
        service: "SEO",
        amount: 1000,
        currency: "USD",
        cycle: "monthly",
        nextBillingDate: "2026-12-20",
        status: "active",
        autoSendEmail: true,
        createdAt: "2026-12-01T00:00:00Z",
      },
      {
        id: "r2",
        clientName: "Beta",
        clientEmail: "b@beta.com",
        service: "Hosting",
        amount: 1200,
        currency: "USD",
        cycle: "yearly",
        nextBillingDate: "2027-05-01",
        status: "active",
        autoSendEmail: true,
        createdAt: "2026-12-01T00:00:00Z",
      },
      {
        id: "r3",
        clientName: "Paused Co",
        clientEmail: "p@co.com",
        service: "Ads",
        amount: 500,
        currency: "USD",
        cycle: "monthly",
        nextBillingDate: "2026-12-10",
        status: "paused",
        autoSendEmail: false,
        createdAt: "2026-12-01T00:00:00Z",
      },
    ],
    "2026-12-26",
  );
  assert.equal(retSummary.activeCount, 2);
  assert.equal(retSummary.dueTodayCount, 1);
  assert.equal(retSummary.mrrUsdApprox, 1100);
  assert.equal(retSummary.arrUsdApprox, 13200);

  const prof = computeProjectProfit({ revenue: 5000, teamCost: 2200, toolCost: 300, otherCost: 0 });
  assert.equal(prof.totalCost, 2500);
  assert.equal(prof.netProfit, 2500);
  assert.equal(prof.marginPct, 50);
  assert.equal(prof.health, "profitable");

  const loss = computeProjectProfit({ revenue: 1000, teamCost: 1200, toolCost: 100, otherCost: 0 });
  assert.equal(loss.health, "loss");
  assert.equal(loss.netProfit, -300);

  // 6. Security & integration source guards
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/free-audit.ts"), "utf8").includes("safeFetch"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/cron/retainers.ts"), "utf8").includes("verifyCronSecretHeader"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/admin/growth-ops.ts"), "utf8").includes("authorizeAdminBearer"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/clients/referrals.ts"), "utf8").includes("authorizePushBearer"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/payments.server.ts"), "utf8").includes("recordReferralCommissionForPaidInvoice"));
  const seoInv = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  assert.ok(seoInv.includes("/free-audit"));
  assert.ok(seoInv.includes("/book"));
  assert.ok(fs.existsSync(path.resolve("src/routes/clients.referrals.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.growth.tsx")));
});

test("Batch 1: /portal-demo and /guarantee cleanly separate Pakistan (PKR) vs UK/US (GBP) tracks", () => {
  // 1. Strict currency separation (no mixed currencies inside a single track)
  assert.equal(PORTAL_DEMO_FIXTURES.pk.currency, "PKR");
  assert.equal(PORTAL_DEMO_FIXTURES.intl.currency, "GBP");
  assert.equal(formatTrackMoney(140000, "PKR"), "PKR 140,000");
  assert.equal(formatTrackMoney(1400, "GBP"), "£1,400");

  // 2. Both tracks have complete interactive tasks, milestones, invoices, and messages
  for (const track of ["pk", "intl"]) {
    const f = PORTAL_DEMO_FIXTURES[track];
    assert.ok(f.tasks.length >= 4);
    assert.ok(f.tasks.some((t) => t.status === "in_review"), `${track} demo needs reviewable task`);
    assert.ok(f.milestones.length >= 3);
    assert.ok(f.milestones.some((m) => m.status === "awaiting_approval"));
    assert.ok(f.invoices.length >= 3);
    assert.ok(f.messages.length >= 2);
  }

  // 3. Guarantee specimen includes Kill-Switch, Day-1 IP, Milestone Billing, and SLA for both tracks
  for (const track of ["pk", "intl"]) {
    const ids = GUARANTEE_SPECIMENS[track].map((c) => c.id);
    assert.deepEqual(ids, ["msa", "ip", "killswitch", "sla"]);
  }
  assert.ok(DAY_ONE_OWNERSHIP_ASSETS.length >= 5);

  // 4. Routes & sitemap indexing
  assert.ok(fs.existsSync(path.resolve("src/routes/portal-demo.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/guarantee.tsx")));
  const seoInv = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  assert.ok(seoInv.includes('"/portal-demo"'));
  assert.ok(seoInv.includes('"/guarantee"'));
});

test("Batches 2–4: /scope roadmap, Competitor Battlecard, /brief/$id, continuity bar, and /proof ops ledger", () => {
  // 1. Scope builder keeps PK (PKR) and INTL (GBP) completely separated
  const pkScope = calculateProjectScope({
    track: "pk",
    goalId: "website",
    featureIds: ["seo_schema", "analytics_setup"],
    timeline: "standard",
  });
  const intlScope = calculateProjectScope({
    track: "intl",
    goalId: "website",
    featureIds: ["seo_schema", "analytics_setup"],
    timeline: "accelerated",
  });
  assert.equal(pkScope.currency, "PKR");
  assert.equal(intlScope.currency, "GBP");
  assert.equal(pkScope.milestones.reduce((s, m) => s + m.paymentPct, 0), 100);
  assert.equal(intlScope.milestones.reduce((s, m) => s + m.paymentPct, 0), 100);
  assert.ok(pkScope.highEstimate > pkScope.lowEstimate);
  assert.ok(intlScope.highEstimate > intlScope.lowEstimate);
  assert.ok(intlScope.totalWeeks <= pkScope.totalWeeks);

  // 2. Competitor Battlecard compares scores & extracts gaps
  const ours = evaluateHtmlAudit({
    html: `<html lang="en"><head><title>Short</title></head><body><h1>Hi</h1></body></html>`,
    finalUrl: "https://ours.example.com/",
    responseMs: 1800,
    htmlBytes: 5000,
    isHttps: false,
  });
  const comp = evaluateHtmlAudit({
    html: `<html lang="en"><head><title>Complete SEO Title For Strong Ranking Power</title><meta name="description" content="A thorough, conversion-focused meta description explaining services, cities, trust guarantees, and clear next steps for buyers."><meta name="viewport" content="width=device-width, initial-scale=1"><meta property="og:title" content="Comp"><meta property="og:image" content="https://comp.example.com/og.png"><link rel="canonical" href="https://comp.example.com/"><script type="application/ld+json">{}</script></head><body><h1>Leader</h1><img src="/a.png" alt="Hero" /></body></html>`,
    finalUrl: "https://comp.example.com/",
    responseMs: 210,
    htmlBytes: 12000,
    isHttps: true,
  });
  const card = compareAuditReports(ours, comp);
  assert.equal(card.winner, "competitor");
  assert.ok(card.overallDelta < 0);
  assert.equal(card.categoryDiffs.length, 4);
  assert.ok(card.gapsToClose.length >= 1);

  // 3. Routes, SSRF protection, continuity mount, and sitemap indexing
  assert.ok(fs.existsSync(path.resolve("src/routes/scope.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/brief.$id.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/proof.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/briefs/index.ts")));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/briefs/$id.ts")));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/public/ops-proof.ts")));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/free-audit.ts"), "utf8").includes("action === \"compare\""));
  assert.ok(fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8").includes("<ResumeContinuityBar />"));
  const seoInv = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  assert.ok(seoInv.includes('"/scope"'));
  assert.ok(seoInv.includes('"/proof"'));
  assert.equal(seoInv.includes('"/brief/$id"'), false, "Client briefs must remain noindex/private");
});

test("Careers & ATS: CV validation, HTML-escaped emails, slugging, and admin auth guards", () => {
  // 1. CV file validation
  assert.equal(
    validateCvFile({ fileName: "resume.pdf", mimeType: "application/pdf", sizeBytes: 120_000 }).ok,
    true,
  );
  assert.equal(
    validateCvFile({
      fileName: "cv.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      sizeBytes: 450_000,
    }).ok,
    true,
  );
  assert.equal(
    validateCvFile({ fileName: "malware.exe", mimeType: "application/x-msdownload", sizeBytes: 1000 }).ok,
    false,
  );
  assert.equal(
    validateCvFile({ fileName: "huge.pdf", mimeType: "application/pdf", sizeBytes: MAX_CV_BYTES + 1 }).ok,
    false,
  );
  assert.equal(
    validateCvFile({ fileName: "empty.pdf", mimeType: "application/pdf", sizeBytes: 0 }).ok,
    false,
  );

  // 2. HTML escaping in all candidate/admin emails
  const confirm = buildApplicantConfirmationEmail({
    candidateName: "<script>alert(1)</script>Ali",
    jobTitle: "Full-Stack <b>Dev</b>",
    referenceCode: "AYM-JOB-123ABC",
    cvFileName: "cv<x>.pdf",
  });
  assert.equal(confirm.html.includes("<script>"), false);
  assert.ok(confirm.html.includes("&lt;script&gt;"));

  const adminMsg = buildAdminNewApplicationEmail({
    candidateName: "Sara <img src=x onerror=alert(1)>",
    candidateEmail: "sara@example.com",
    candidatePhone: "+92 300 1112222",
    jobTitle: "SEO Specialist",
    referenceCode: "AYM-JOB-999ZZZ",
    yearsExperience: "3 years",
    expectedSalary: "PKR 150,000",
    cvFileName: "sara.pdf",
    adminUrl: "https://aymo.digital/admin/careers",
  });
  assert.equal(adminMsg.html.includes("<img src=x"), false);

  const stageMsg = buildCandidateStageEmail({
    candidateName: "Bilal",
    jobTitle: "Performance Marketer",
    referenceCode: "AYM-JOB-456DEF",
    stage: "interview",
    customMessage: "Meet us <b>Tuesday</b>",
  });
  assert.equal(stageMsg.html.includes("<b>Tuesday</b>"), false);
  assert.ok(stageMsg.subject.includes("Interview"));

  assert.equal(slugifyJobTitle("Senior React & Node.js Engineer!"), "senior-react-node-js-engineer");
  assert.ok(DEFAULT_JOB_OPENINGS.length >= 3);

  // 3. Files, dedicated job detail routes, navbar order, auth guards, nav & SEO wiring
  assert.ok(fs.existsSync(path.resolve("src/routes/careers.index.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/careers.$slug.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/api/careers/$slug.ts")));
  assert.ok(fs.existsSync(path.resolve("src/components/careers/JobApplicationForm.tsx")));
  assert.equal(fs.existsSync(path.resolve("src/routes/careers.tsx")), false, "Old careers.tsx must be replaced by careers.index.tsx");
  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.careers.tsx")));
  const siteSrc = fs.readFileSync(path.resolve("src/components/site.tsx"), "utf8");
  assert.ok(siteSrc.includes('/* 8. Careers */'));
  assert.ok(siteSrc.indexOf('/* 7. About dropdown */') < siteSrc.indexOf('/* 8. Careers */'));
  assert.ok(siteSrc.indexOf('/* 8. Careers */') < siteSrc.indexOf('/* 9. Contact */'));
  const adminApi = fs.readFileSync(path.resolve("src/routes/api/admin/careers.ts"), "utf8");
  assert.ok(adminApi.includes("authorizeAdminBearer"));
  const pubApi = fs.readFileSync(path.resolve("src/routes/api/careers/index.ts"), "utf8");
  assert.ok(pubApi.includes("validateCvFile"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes('"/admin/careers"'));
  assert.ok(fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8").includes('"/careers"'));
});

test("Restaurant 5-in-1 Landing Page Builder: dynamic sections, assets, standalone isolation, and admin guards", () => {
  const cfg = DEFAULT_RESTAURANT_LANDING_CONFIG;
  assert.equal(cfg.slug, "restaurants");
  assert.ok(cfg.sections.length >= 8);
  assert.ok(cfg.sections.some((s) => s.type === "hero" && s.imageUrl === "/restaurant-os-hero.jpg"));
  assert.ok(fs.existsSync(path.resolve("public/restaurant-os-hero.jpg")));

  const modulesSec = cfg.sections.find((s) => s.type === "modules_5in1");
  assert.ok(modulesSec && modulesSec.items.length >= 6); // 5 core modules + unified command center
  const moduleText = modulesSec.items.map((i) => `${i.title} ${i.description}`).join(" ").toLowerCase();
  for (const kw of ["ordering", "pos", "kitchen", "rider", "qr", "dashboard"]) {
    assert.ok(moduleText.includes(kw), `Missing restaurant module keyword: ${kw}`);
  }

  // Elementor-style section creator supports all registered block types
  for (const type of Object.keys(SECTION_TYPE_LABELS)) {
    const sec = createNewSection(type);
    assert.equal(sec.type, type);
    assert.equal(sec.visible, true);
    assert.ok(sec.id.length > 5);
  }

  // Standalone isolation in __root.tsx + admin route auth + nav + sitemap
  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("isStandaloneLanding"));
  assert.ok(fs.existsSync(path.resolve("src/routes/landing-page.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.landing-page.tsx")));
  const adminApi = fs.readFileSync(path.resolve("src/routes/api/admin/landing-page.ts"), "utf8");
  assert.ok(adminApi.includes("authorizeAdminBearer"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes('"/admin/landing-page"'));
  assert.ok(fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8").includes('"/landing-page"'));
});

test("Rewards, Spin Wheel & Referral System: targeting override, discount math, privacy sanitization, and auth guards", () => {
  // 1. Promo code normalizer
  assert.equal(normalizePromoCode("  aymo-10  "), "AYMO-10");
  assert.equal(normalizePromoCode("ab"), "");
  assert.equal(normalizePromoCode("bad<>code!"), "BADCODE");

  // 2. Discount calculation with upper clamp
  const calc = computeDiscountedAmount(1000, 15);
  assert.equal(calc.discountAmount, 150);
  assert.equal(calc.finalAmount, 850);
  assert.equal(computeDiscountedAmount(500, 99).discountPct, 80);
  assert.equal(computeDiscountedAmount(500, -5).discountPct, 0);

  // 3. Targeted user override wins exact prize regardless of random float
  const targetedCfg = {
    ...DEFAULT_REWARDS_CONFIG,
    targetedAssignments: [
      {
        id: "t-1",
        targetEmail: "vip@restaurant.pk",
        prizeId: "pz-20",
        claimed: false,
        createdAt: "2026-12-27T00:00:00.000Z",
      },
    ],
  };
  const vipSpin = resolveSpinPrize({
    config: targetedCfg,
    userEmail: "VIP@RESTAURANT.PK",
    unitRandom: 0.01,
  });
  assert.equal(vipSpin.prize.id, "pz-20");
  assert.equal(vipSpin.targetedAssignmentId, "t-1");

  // Claimed assignment falls back to normal weighted random
  const claimedCfg = {
    ...targetedCfg,
    targetedAssignments: [{ ...targetedCfg.targetedAssignments[0], claimed: true }],
  };
  const regularSpin = resolveSpinPrize({
    config: claimedCfg,
    userEmail: "vip@restaurant.pk",
    unitRandom: 0.01,
  });
  assert.equal(regularSpin.targetedAssignmentId, undefined);
  assert.equal(regularSpin.prize.id, "pz-5");

  // 4. Best discount picks max across referral, unclaimed spin, and scratch card
  const best = computeBestDiscountPct({
    referralDiscountPct: 10,
    spins: [
      {
        id: "s1",
        userId: "u1",
        email: "a@b.com",
        name: "A",
        prizeId: "pz-20",
        prizeLabel: "20% Mega",
        rewardType: "discount_pct",
        value: 20,
        couponCode: "MEGA20-AAA",
        wasTargeted: true,
        claimed: false,
        createdAt: "2026-12-27T00:00:00.000Z",
      },
    ],
    scratches: [
      {
        id: "sc1",
        userId: "u1",
        email: "a@b.com",
        label: "7% Scratch",
        discountPct: 7,
        couponCode: "SCR7-BBB",
        createdAt: "2026-12-27T00:00:00.000Z",
      },
    ],
  });
  assert.equal(best.bestDiscountPct, 20);
  assert.equal(best.bestSource, "spin");
  assert.equal(best.bestCouponCode, "MEGA20-AAA");

  // 5. Public config MUST NEVER leak targetedAssignments or admin emails
  const pubCfg = toPublicRewardsConfig(targetedCfg);
  assert.equal("targetedAssignments" in pubCfg, false);
  assert.ok(pubCfg.prizes.every((p) => !("weight" in p)));

  // 6. Auth guards & route/component wiring
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/rewards/member.ts"), "utf8").includes("authorizePushBearer"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/api/admin/rewards.ts"), "utf8").includes("authorizeAdminBearer"));
  assert.ok(fs.existsSync(path.resolve("src/routes/login.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/rewards.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/routes/_authenticated/admin.rewards.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/components/rewards/ServiceReferralBanner.tsx")));
  assert.ok(fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8").includes("MemberRewardsProvider"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8").includes("RewardsGlobalOverlays"));
  assert.ok(fs.readFileSync(path.resolve("src/components/service-detail.tsx"), "utf8").includes("ServiceReferralBanner"));
  assert.ok(fs.readFileSync(path.resolve("src/components/site.tsx"), "utf8").includes("useMemberRewards"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes('"/admin/rewards"'));
});

test("Popups, Flash Offer Timer, Mystery Gift Box, Social Proof, Milestones & Leaderboard", () => {
  // 1. Flash Offer active / expired / disabled
  const now = Date.parse("2026-12-27T12:00:00.000Z");
  assert.equal(
    isFlashOfferActive({ ...DEFAULT_REWARDS_CONFIG.flashOffer, enabled: false, endsAt: "2027-01-01T00:00:00.000Z" }, now),
    false,
  );
  assert.equal(
    isFlashOfferActive({ ...DEFAULT_REWARDS_CONFIG.flashOffer, enabled: true, endsAt: "2026-12-26T00:00:00.000Z" }, now),
    false,
  );
  assert.equal(
    isFlashOfferActive({ ...DEFAULT_REWARDS_CONFIG.flashOffer, enabled: true, endsAt: "2027-01-01T00:00:00.000Z" }, now),
    true,
  );

  // 2. Privacy helpers strip last names and mask codes
  assert.equal(extractFirstName("Ali Raza Khan"), "Ali");
  assert.equal(maskReferralCode("AYMO-789A"), "AYMO••••9A");

  // 3. Milestone progress unlocks tiers accurately
  const mp = computeMilestoneProgress({
    orderedReferralsCount: 3,
    tiers: DEFAULT_MILESTONE_TIERS,
    claimedMilestones: [
      {
        tierId: "tier-1",
        title: "Starter Partner",
        rewardLabel: "+1 Bonus Spin",
        bonusSpins: 1,
        discountPct: 10,
        claimedAt: "2026-12-27T00:00:00.000Z",
      },
    ],
  });
  assert.equal(mp.tiers[0]?.unlocked, true);
  assert.equal(mp.tiers[0]?.claimed, true);
  assert.equal(mp.tiers[1]?.unlocked, true);
  assert.equal(mp.tiers[1]?.claimed, false);
  assert.equal(mp.tiers[2]?.unlocked, false);
  assert.equal(mp.nextTargetOrders, 5);
  assert.equal(mp.progressPct, 60);

  // 4. Leaderboard ranks by orders then signups, exposes first names only (no emails)
  const board = computeLeaderboard(
    [
      {
        id: "c1",
        code: "ALIR-1111",
        referrerEmail: "ali@example.com",
        referrerName: "Ali Raza",
        referredUserId: "u2",
        referredEmail: "b@example.com",
        referredName: "Bilal",
        discountPct: 10,
        referrerRewardPct: 10,
        status: "service_ordered",
        createdAt: "2026-12-27T00:00:00.000Z",
      },
      {
        id: "c2",
        code: "SARA-2222",
        referrerEmail: "sara@example.com",
        referrerName: "Sara Ahmed",
        referredUserId: "u3",
        referredEmail: "c@example.com",
        referredName: "Zain",
        discountPct: 10,
        referrerRewardPct: 10,
        status: "signed_up",
        createdAt: "2026-12-27T00:00:00.000Z",
      },
    ],
    5,
    "ali@example.com",
  );
  assert.equal(board.length, 2);
  assert.equal(board[0]?.firstName, "Ali");
  assert.equal(board[0]?.isCurrentUser, true);
  assert.equal(JSON.stringify(board).includes("ali@example.com"), false);
  assert.equal(JSON.stringify(board).includes("Raza"), false);

  // 5. Real-data social proof events stay empty when no records exist & never leak emails
  assert.deepEqual(
    buildSafeSocialProofEvents({ config: DEFAULT_REWARDS_CONFIG.socialProof }),
    [],
  );
  const events = buildSafeSocialProofEvents({
    config: { ...DEFAULT_REWARDS_CONFIG.socialProof, enabled: true, showOrders: true, showSpins: false },
    orders: [
      {
        id: "ord-1",
        userId: "u1",
        email: "secret@example.com",
        name: "Usman Tariq",
        serviceSlug: "web-development",
        serviceTitle: "Web Development",
        originalAmount: 1000,
        discountPct: 15,
        discountAmount: 150,
        finalAmount: 850,
        currency: "USD",
        createdAt: "2026-12-27T08:00:00.000Z",
      },
    ],
    spins: [
      {
        id: "sp-1",
        userId: "u2",
        email: "spin@example.com",
        name: "Hina",
        prizeId: "pz-10",
        prizeLabel: "10% OFF",
        rewardType: "discount_pct",
        value: 10,
        couponCode: "AYMO10-XYZ",
        wasTargeted: false,
        claimed: false,
        createdAt: "2026-12-27T09:00:00.000Z",
      },
    ],
  });
  assert.equal(events.length, 1);
  assert.equal(events[0]?.firstName, "Usman");
  assert.equal(JSON.stringify(events).includes("secret@example.com"), false);
  assert.equal(JSON.stringify(events).includes("Tariq"), false);

  // 6. Gift Box & Milestone discounts included in best discount computation
  const withBox = computeBestDiscountPct({
    referralDiscountPct: 10,
    giftBoxes: [
      {
        id: "gb-1",
        userId: "u1",
        email: "a@b.com",
        name: "A",
        boxIndex: 1,
        prizeId: "pz-15",
        prizeLabel: "15% Box",
        rewardType: "discount_pct",
        value: 15,
        couponCode: "BOX15-ABC",
        wasTargeted: false,
        createdAt: "2026-12-27T00:00:00.000Z",
      },
    ],
  });
  assert.equal(withBox.bestDiscountPct, 15);
  assert.equal(withBox.bestSource, "gift_box");
  assert.equal(withBox.bestCouponCode, "BOX15-ABC");

  // 7. New components & root/rewards/admin wiring
  assert.ok(fs.existsSync(path.resolve("src/components/rewards/ExitIntentAndRefModal.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/components/rewards/FlashOfferBanner.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/components/rewards/SocialProofToast.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/components/rewards/MysteryGiftBox.tsx")));
  assert.ok(fs.existsSync(path.resolve("src/components/rewards/MilestonesAndLeaderboard.tsx")));
  assert.ok(fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8").includes("FlashOfferBanner"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8").includes("ExitIntentAndRefModal"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8").includes("SocialProofToast"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/rewards.tsx"), "utf8").includes("MysteryGiftBox"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/rewards.tsx"), "utf8").includes("MilestonesAndLeaderboard"));
  assert.ok(fs.readFileSync(path.resolve("src/routes/_authenticated/admin.rewards.tsx"), "utf8").includes("Popups, Flash & Extras"));
});

test("10/10 audit hardening: normalized SQL schema, distributed rate limiter, overlay restraint, leaderboard guard, and modular admin tab", () => {
  // 1. PostgreSQL schema migration creates all 7 normalized tables with RLS & revoked rate-limit RPC
  const sql = fs.readFileSync(path.resolve("supabase/rewards-schema.sql"), "utf8");
  for (const table of [
    "reward_members",
    "reward_spins",
    "reward_scratches",
    "reward_gift_boxes",
    "reward_conversions",
    "service_orders",
    "rate_limit_buckets",
  ]) {
    assert.ok(
      sql.includes(`CREATE TABLE IF NOT EXISTS public.${table}`),
      `Missing table definition for ${table}`,
    );
    assert.ok(
      sql.includes(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`),
      `Missing RLS enablement for ${table}`,
    );
  }
  assert.ok(sql.includes("increment_rate_limit"));
  assert.ok(sql.includes("REVOKE ALL"));

  // 2. DB-first adapter exports distributed rate limiter & SQL sync helpers
  const dbAdapterSrc = fs.readFileSync(path.resolve("src/lib/rewards-db.server.ts"), "utf8");
  assert.ok(dbAdapterSrc.includes("export async function checkDistributedRateLimit"));
  assert.ok(dbAdapterSrc.includes("export async function loadRewardsStateFromSql"));
  assert.ok(dbAdapterSrc.includes("export async function syncRewardsStateToSql"));
  assert.ok(dbAdapterSrc.includes("export async function isRewardsSqlAvailable"));

  // 3. rewards.server.ts uses distributed rate limiter (no raw exitIntentBuckets map)
  const rewardsServerSrc = fs.readFileSync(path.resolve("src/lib/rewards.server.ts"), "utf8");
  assert.ok(rewardsServerSrc.includes("checkDistributedRateLimit"));
  assert.equal(rewardsServerSrc.includes("exitIntentBuckets"), false);
  assert.ok(rewardsServerSrc.includes("loadRewardsStateFromSql"));
  assert.ok(rewardsServerSrc.includes("syncRewardsStateToSql"));

  // 4. Extracted modular AdminRewardsPopupsTab wired into admin.rewards.tsx
  assert.ok(fs.existsSync(path.resolve("src/components/admin/AdminRewardsPopupsTab.tsx")));
  const adminRewardsSrc = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.rewards.tsx"), "utf8");
  assert.ok(adminRewardsSrc.includes("AdminRewardsPopupsTab"));
  assert.ok(adminRewardsSrc.length < 55000, "admin.rewards.tsx should be shrunk after tab extraction");

  // 5. Leaderboard auto-hides publicly until >= 3 real referrers exist
  const leaderboardSrc = fs.readFileSync(path.resolve("src/components/rewards/MilestonesAndLeaderboard.tsx"), "utf8");
  assert.ok(leaderboardSrc.includes("leaderboard.length >= 3"));

  // 6. Overlay restraint: SocialProofToast yields to open dialogs & global overlays avoid stacking
  const toastSrc = fs.readFileSync(path.resolve("src/components/rewards/SocialProofToast.tsx"), "utf8");
  assert.ok(toastSrc.includes('[role="dialog"]'));
  const overlaysSrc = fs.readFileSync(path.resolve("src/components/rewards/RewardsGlobalOverlays.tsx"), "utf8");
  assert.ok(overlaysSrc.includes("!showRefInvite"));
  assert.ok(overlaysSrc.includes("!showActivePerkBar"));
});

test("55) Bookings RLS compliance, real DB booking count, and dynamic Admin CTA numbers", () => {
  const contactSrc = fs.readFileSync(path.resolve("src/routes/contact.tsx"), "utf8");
  const rlsSql = fs.readFileSync(path.resolve("supabase/full-setup.sql"), "utf8");
  assert.ok(rlsSql.includes("status = 'new'::text"));
  assert.ok(contactSrc.includes('status: "new"'));
  assert.ok(contactSrc.includes("is_read: false"));
  assert.equal(contactSrc.includes('status: "pending"'), false);
  assert.ok(contactSrc.includes("isBooking && bookingSaved"));

  const analyticsSumSrc = fs.readFileSync(path.resolve("src/lib/analytics-summary.ts"), "utf8");
  assert.ok(analyticsSumSrc.includes("dbBookingsCount"));
  const adminAnalyticsSrc = fs.readFileSync(path.resolve("src/routes/_authenticated/admin.analytics.tsx"), "utf8");
  assert.ok(adminAnalyticsSrc.includes("k.dbBookingsCount"));

  const landingHelpersSrc = fs.readFileSync(path.resolve("src/lib/landing-page-helpers.ts"), "utf8");
  assert.equal(landingHelpersSrc.includes('"923001234567"'), false);
  assert.equal(landingHelpersSrc.includes('"+92 300 1234567"'), false);

  const landingViewSrc = fs.readFileSync(path.resolve("src/components/landing/RestaurantLandingView.tsx"), "utf8");
  assert.ok(landingViewSrc.includes("useSiteSettings"));
  assert.ok(landingViewSrc.includes("useBrandSettings"));

  const directorSlugSrc = fs.readFileSync(path.resolve("src/routes/directors.$slug.tsx"), "utf8");
  assert.equal(directorSlugSrc.includes('"923173712950"'), false);
  assert.ok(directorSlugSrc.includes("useSiteSettings"));

  const freeAuditSrc = fs.readFileSync(path.resolve("src/routes/free-audit.tsx"), "utf8");
  assert.ok(freeAuditSrc.includes("settings.whatsapp_number"));

  const siteSettingsSrc = fs.readFileSync(path.resolve("src/lib/site-settings.ts"), "utf8");
  assert.ok(siteSettingsSrc.includes("aymo:brand-settings-updated"));
  assert.ok(siteSettingsSrc.includes('("brand_settings")'));

  const seoStoreSrc = fs.readFileSync(path.resolve("src/lib/seo-store.ts"), "utf8");
  assert.ok(seoStoreSrc.includes('table("site_settings").update(patch)'));
});

test("56) SEO Audit fixes: www canonical consistency, geo titles, <=155 meta clamping, homepage H1/alt/TBT deferral, and social wiring", () => {
  const seoInvSrc = fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8");
  assert.ok(seoInvSrc.includes('export const SITE_ORIGIN = "https://www.aymo.digital"'));
  assert.ok(seoInvSrc.includes("export function clampMetaDescription"));
  assert.ok(seoInvSrc.includes("SERVICE_SEO_OVERRIDES"));
  assert.ok(seoInvSrc.includes("SEO Services in Islamabad & Pakistan | AYMO"));
  assert.ok(seoInvSrc.includes("Web Development Company in Islamabad | AYMO"));
  assert.ok(seoInvSrc.includes("Shopify Developers in Pakistan for UK & UAE | AYMO"));
  assert.ok(seoInvSrc.includes("CRM") && seoInvSrc.includes("Pakistan"));

  // robots.txt & root og:image point to www canonical origin
  const robotsTxt = fs.readFileSync(path.resolve("public/robots.txt"), "utf8");
  assert.ok(robotsTxt.includes("https://www.aymo.digital/sitemap.xml"));
  assert.equal(robotsTxt.includes("https://aymo.digital/sitemap.xml"), false);

  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes("https://www.aymo.digital/aymo-logo.png"));
  assert.ok(rootSrc.includes("DeferredClientMount"));
  assert.ok(rootSrc.includes("Digital Marketing & Software Company in Islamabad | AYMO"));

  // Every static route description in seo-inventory.ts stays <= 155 chars
  const descMatches = [...seoInvSrc.matchAll(/description:\s*"([^"]+)"/g)];
  assert.ok(descMatches.length >= 15, "Expected static & override descriptions in seo-inventory.ts");
  for (const m of descMatches) {
    assert.ok(
      (m[1]?.length ?? 0) <= 155,
      `Meta description exceeds 155 chars (${m[1]?.length}): ${m[1]}`,
    );
  }

  // Homepage H1, empty alt cleanup, typewriter deferral, and idle trackers
  const homeSrc = fs.readFileSync(path.resolve("src/components/premium-home.tsx"), "utf8");
  assert.equal(homeSrc.includes('alt=""'), false, "Homepage should not have empty alt tags");
  assert.ok(homeSrc.includes("Digital Marketing and Software Company"));
  assert.ok(homeSrc.includes("in Islamabad"));
  assert.ok(homeSrc.includes("2500"));

  const metaPixelSrc = fs.readFileSync(path.resolve("src/components/analytics/MetaPixel.tsx"), "utf8");
  assert.ok(metaPixelSrc.includes("requestIdleCallback"));

  const visitorSrc = fs.readFileSync(path.resolve("src/components/site/VisitorTracker.tsx"), "utf8");
  assert.ok(visitorSrc.includes("requestIdleCallback"));

  // Footer & schema social wiring without fabricated links
  const siteSrc = fs.readFileSync(path.resolve("src/components/site.tsx"), "utf8");
  assert.ok(siteSrc.includes('aria-label="AYMO social media profiles"'));
  const indexSrc = fs.readFileSync(path.resolve("src/routes/index.tsx"), "utf8");
  assert.ok(indexSrc.includes("socialProfiles"));
});

test("57) Proof & Videos Studio, upload security, 5 Islamabad/Pakistan SEO landing pages, and distraction-free /offer page", () => {
  // 1. All 5 SEO landing routes exist + /offer + Admin Proof Studio + API endpoints
  for (const filePath of [
    "src/lib/proof-media-helpers.ts",
    "src/lib/proof-media.server.ts",
    "src/routes/api/public/proof-media.ts",
    "src/routes/api/public/proof-file.$name.ts",
    "src/routes/api/admin/proof-media.ts",
    "src/routes/api/admin/proof-upload.ts",
    "src/routes/_authenticated/admin.proof-media.tsx",
    "src/components/proof/ProofMediaSections.tsx",
    "src/lib/city-seo-pages.ts",
    "src/components/seo/CityServiceLanding.tsx",
    "src/routes/digital-marketing-agency-islamabad.tsx",
    "src/routes/seo-services-islamabad.tsx",
    "src/routes/web-development-company-islamabad.tsx",
    "src/routes/shopify-developer-pakistan.tsx",
    "src/routes/custom-crm-development-pakistan.tsx",
    "src/routes/offer.tsx",
  ]) {
    assert.ok(fs.existsSync(path.resolve(filePath)), `Missing expected file: ${filePath}`);
  }

  // 2. Admin routes strictly use authorizeAdminBearer & local file route blocks traversal
  assert.ok(
    fs.readFileSync(path.resolve("src/routes/api/admin/proof-media.ts"), "utf8").includes("authorizeAdminBearer"),
  );
  assert.ok(
    fs.readFileSync(path.resolve("src/routes/api/admin/proof-upload.ts"), "utf8").includes("authorizeAdminBearer"),
  );
  assert.ok(
    fs.readFileSync(path.resolve("src/routes/api/public/proof-file.$name.ts"), "utf8").includes("SAFE_NAME_RE"),
  );

  // 3. Every city SEO landing description <= 155 chars
  const citySrc = fs.readFileSync(path.resolve("src/lib/city-seo-pages.ts"), "utf8");
  const descMatches = [...citySrc.matchAll(/description:\s*\n?\s*"([^"]+)"/g)];
  assert.equal(descMatches.length, 5, "Expected 5 city SEO page meta descriptions");
  for (const m of descMatches) {
    assert.ok(
      (m[1]?.length ?? 0) <= 155,
      `City SEO meta description exceeds 155 chars (${m[1]?.length}): ${m[1]}`,
    );
  }

  // 4. Standalone isolation for /offer, sitemap registration, footer links, admin nav
  const rootSrc = fs.readFileSync(path.resolve("src/routes/__root.tsx"), "utf8");
  assert.ok(rootSrc.includes('pathname === "/offer"'));
  assert.ok(fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8").includes("CITY_SEO_PAGE_LIST"));
  assert.ok(fs.readFileSync(path.resolve("src/lib/seo-inventory.ts"), "utf8").includes('url: "/offer"'));
  assert.ok(fs.readFileSync(path.resolve("src/lib/admin-nav.ts"), "utf8").includes('"/admin/proof-media"'));
  const siteSrc = fs.readFileSync(path.resolve("src/components/site.tsx"), "utf8");
  assert.ok(siteSrc.includes('to="/digital-marketing-agency-islamabad"'));
  assert.ok(siteSrc.includes('to="/offer"'));
});

