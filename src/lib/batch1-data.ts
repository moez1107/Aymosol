export type MarketTrack = "pk" | "intl";

export interface DemoTask {
  id: string;
  title: string;
  sprint: string;
  owner: string;
  role: string;
  status: "done" | "in_review" | "in_progress" | "queued";
  dueLabel: string;
  note: string;
}

export interface DemoMilestone {
  id: string;
  phase: string;
  title: string;
  deliverables: string[];
  amount: number;
  status: "approved" | "awaiting_approval" | "upcoming";
  targetDate: string;
  ownershipNote: string;
}

export interface DemoMessage {
  id: string;
  sender: "client" | "team";
  author: string;
  role: string;
  time: string;
  text: string;
}

export interface DemoInvoice {
  id: string;
  number: string;
  title: string;
  amount: number;
  status: "paid" | "escrow_pending" | "scheduled";
  date: string;
  method: string;
  reference: string;
}

export interface DemoActivity {
  id: string;
  time: string;
  text: string;
}

export interface PortalDemoFixture {
  track: MarketTrack;
  currency: "PKR" | "GBP";
  currencyLabel: string;
  clientName: string;
  companyName: string;
  projectTitle: string;
  accountCode: string;
  officeHoursNote: string;
  fridayReportDate: string;
  responseSlaLabel: string;
  leadName: string;
  leadRole: string;
  repoSlug: string;
  tasks: DemoTask[];
  milestones: DemoMilestone[];
  messages: DemoMessage[];
  invoices: DemoInvoice[];
  activities: DemoActivity[];
}

export function formatTrackMoney(amount: number, currency: "PKR" | "GBP"): string {
  if (currency === "PKR") {
    return `PKR ${Math.round(amount).toLocaleString("en-PK")}`;
  }
  return `£${Math.round(amount).toLocaleString("en-GB")}`;
}

export const PORTAL_DEMO_FIXTURES: Record<MarketTrack, PortalDemoFixture> = {
  pk: {
    track: "pk",
    currency: "PKR",
    currencyLabel: "PKR (Local Pakistan Billing)",
    clientName: "Usman Tariq",
    companyName: "Margalla Diagnostics & Care",
    projectTitle: "Patient Booking Website + Local SEO & Meta Funnel",
    accountCode: "AYM-PK-408",
    officeHoursNote: "Mon–Sat · 10:00 AM – 7:00 PM PKT (Pakistan HQ)",
    fridayReportDate: "Friday, 5:00 PM PKT",
    responseSlaLabel: "Under 3 hrs (PKT)",
    leadName: "Hamza Siddiqui",
    leadRole: "Delivery Lead — Engineering",
    repoSlug: "margalla-care/web-platform",
    tasks: [
      {
        id: "pk-t1",
        title: "Core Web Vitals optimization (Mobile LCP under 1.8s)",
        sprint: "Sprint 2",
        owner: "Hamza S.",
        role: "Engineering",
        status: "done",
        dueLabel: "Completed",
        note: "Hero WebP compression and lazy media shipped to staging.",
      },
      {
        id: "pk-t2",
        title: "WhatsApp appointment routing & Meta CAPI event testing",
        sprint: "Sprint 2",
        owner: "Bilal K.",
        role: "Growth",
        status: "in_review",
        dueLabel: "Ready for approval",
        note: "Verified Lead & Schedule events in Events Manager test stream.",
      },
      {
        id: "pk-t3",
        title: "Doctor profile templates & Islamabad/Lahore local schema",
        sprint: "Sprint 2",
        owner: "Sana R.",
        role: "SEO",
        status: "in_review",
        dueLabel: "Ready for approval",
        note: "Structured JSON-LD verified for MedicalClinic and Physician.",
      },
      {
        id: "pk-t4",
        title: "Patient checkout & bank transfer verification flow",
        sprint: "Sprint 3",
        owner: "Hamza S.",
        role: "Engineering",
        status: "in_progress",
        dueLabel: "Due Thu",
        note: "Connected direct receipt email and CRM lead temperature score.",
      },
      {
        id: "pk-t5",
        title: "Launch QA, Search Console indexing & handover video",
        sprint: "Sprint 3",
        owner: "Zain A.",
        role: "QA & Ops",
        status: "queued",
        dueLabel: "Next week",
        note: "Final DNS cutover and Day-1 admin walkthrough recording.",
      },
    ],
    milestones: [
      {
        id: "pk-m1",
        phase: "Milestone 1",
        title: "Discovery, Funnel Architecture & UI Direction",
        deliverables: ["Conversion wireframe", "Copy blueprint", "Staging design system"],
        amount: 140000,
        status: "approved",
        targetDate: "Week 1",
        ownershipNote: "Figma source & copy docs already in your Google Drive.",
      },
      {
        id: "pk-m2",
        phase: "Milestone 2",
        title: "Frontend Build, Booking Engine & Tracking Setup",
        deliverables: ["Mobile-first build", "WhatsApp + CRM webhook", "Meta CAPI & GA4"],
        amount: 210000,
        status: "awaiting_approval",
        targetDate: "Week 3",
        ownershipNote: "GitHub commits pushed live to your organization repo.",
      },
      {
        id: "pk-m3",
        phase: "Milestone 3",
        title: "SEO Launch, Speed QA & Team Handover",
        deliverables: ["Sitemap & schema QA", "Loom admin training", "30-day stability watch"],
        amount: 110000,
        status: "upcoming",
        targetDate: "Week 4",
        ownershipNote: "Full domain, hosting, and ad account ownership verified.",
      },
    ],
    messages: [
      {
        id: "pk-msg1",
        sender: "team",
        author: "Hamza Siddiqui",
        role: "Delivery Lead",
        time: "11:14 AM",
        text: "Assalam-o-Alaikum Usman — Milestone 2 staging link is live. Mobile speed moved from 51 to 94, and Meta CAPI test events are firing cleanly.",
      },
      {
        id: "pk-msg2",
        sender: "client",
        author: "Usman Tariq",
        role: "Client",
        time: "11:28 AM",
        text: "Great, I tested the WhatsApp booking flow on mobile. Checking the doctor schema pages today before approving.",
      },
    ],
    invoices: [
      {
        id: "pk-i1",
        number: "INV-PK-2041",
        title: "Milestone 1 — Discovery & UI Architecture",
        amount: 140000,
        status: "paid",
        date: "04 Dec 2026",
        method: "Bank Transfer (IBFT)",
        reference: "HBL-8841209",
      },
      {
        id: "pk-i2",
        number: "INV-PK-2056",
        title: "Milestone 2 — Build & Conversion Tracking",
        amount: 210000,
        status: "escrow_pending",
        date: "Due upon sign-off",
        method: "Bank Transfer / Verified Proof",
        reference: "Unbilled until approved",
      },
      {
        id: "pk-i3",
        number: "INV-PK-2070",
        title: "Milestone 3 — SEO Launch & Handover",
        amount: 110000,
        status: "scheduled",
        date: "Week 4",
        method: "Bank Transfer (IBFT)",
        reference: "Scheduled",
      },
    ],
    activities: [
      { id: "pk-a1", time: "18m ago", text: "Sana R. submitted Doctor local schema for client review" },
      { id: "pk-a2", time: "2h ago", text: "Bilal K. verified Meta CAPI deduplication on staging" },
      { id: "pk-a3", time: "Yesterday", text: "Milestone 1 PDF receipt archived in Vault & Agreements" },
    ],
  },
  intl: {
    track: "intl",
    currency: "GBP",
    currencyLabel: "GBP (UK & International Billing)",
    clientName: "Oliver Bennett",
    companyName: "Northgate Legal Advisory",
    projectTitle: "B2B Lead Platform + Technical SEO & Consent Mode v2",
    accountCode: "AYM-UK-912",
    officeHoursNote: "Mon–Fri · Full UK/EU Overlap (08:30 AM – 2:30 PM GMT)",
    fridayReportDate: "Friday, 1:00 PM GMT",
    responseSlaLabel: "Under 4 hrs (GMT overlap)",
    leadName: "Hamza Siddiqui",
    leadRole: "Delivery Lead — Engineering",
    repoSlug: "northgate-uk/web-platform",
    tasks: [
      {
        id: "uk-t1",
        title: "Consent Mode v2 banner & GDPR cookie audit",
        sprint: "Sprint 2",
        owner: "Bilal K.",
        role: "Compliance & Data",
        status: "done",
        dueLabel: "Completed",
        note: "Default denied state verified before analytics script execution.",
      },
      {
        id: "uk-t2",
        title: "Practice-area landing pages & structured LegalService schema",
        sprint: "Sprint 2",
        owner: "Sana R.",
        role: "SEO",
        status: "in_review",
        dueLabel: "Ready for approval",
        note: "Canonical paths, OpenGraph tags, and sitemap XML validated.",
      },
      {
        id: "uk-t3",
        title: "Instant calendar booking + HubSpot/CRM lead scoring",
        sprint: "Sprint 2",
        owner: "Hamza S.",
        role: "Engineering",
        status: "in_review",
        dueLabel: "Ready for approval",
        note: "Time-zone aware slots with automatic video link & .ics invite.",
      },
      {
        id: "uk-t4",
        title: "Stripe invoice link & automated PDF VAT-ready receipts",
        sprint: "Sprint 3",
        owner: "Hamza S.",
        role: "Engineering",
        status: "in_progress",
        dueLabel: "Due Thu",
        note: "Webhook signature verification tested in Stripe sandbox.",
      },
      {
        id: "uk-t5",
        title: "Production cutover, zero-downtime DNS & ownership sign-off",
        sprint: "Sprint 3",
        owner: "Zain A.",
        role: "QA & Ops",
        status: "queued",
        dueLabel: "Next week",
        note: "All repos, DNS, and analytics verified under client admin seats.",
      },
    ],
    milestones: [
      {
        id: "uk-m1",
        phase: "Milestone 1",
        title: "Technical Discovery, UX Spec & Consent Architecture",
        deliverables: ["IA & sitemap spec", "Interactive prototype", "GDPR/Consent plan"],
        amount: 1400,
        status: "approved",
        targetDate: "Week 1",
        ownershipNote: "Owned in your workspace since Day 1.",
      },
      {
        id: "uk-m2",
        phase: "Milestone 2",
        title: "Core Engineering, Technical SEO & Lead Routing",
        deliverables: ["Production SSR build", "Schema + sitemaps", "CRM & booking sync"],
        amount: 2100,
        status: "awaiting_approval",
        targetDate: "Week 3",
        ownershipNote: "Pushed directly to your private GitHub organization.",
      },
      {
        id: "uk-m3",
        phase: "Milestone 3",
        title: "Launch QA, Handover & 30-Day Engineering Warranty",
        deliverables: ["Live Core Web Vitals QA", "Async video docs", "Post-launch monitoring"],
        amount: 1000,
        status: "upcoming",
        targetDate: "Week 4",
        ownershipNote: "Zero vendor lock-in — full handover completed on launch.",
      },
    ],
    messages: [
      {
        id: "uk-msg1",
        sender: "team",
        author: "Hamza Siddiqui",
        role: "Delivery Lead",
        time: "09:42 GMT",
        text: "Morning Oliver — Friday sprint update is live. Consent Mode v2 passed all tag checks and Milestone 2 practice-area pages are ready for sign-off.",
      },
      {
        id: "uk-msg2",
        sender: "client",
        author: "Oliver Bennett",
        role: "Managing Partner",
        time: "10:05 GMT",
        text: "Appreciate the clarity. Sharing the staging URL with our compliance lead now and will approve inside the portal shortly.",
      },
    ],
    invoices: [
      {
        id: "uk-i1",
        number: "INV-UK-3102",
        title: "Milestone 1 — Discovery & UX Specification",
        amount: 1400,
        status: "paid",
        date: "02 Dec 2026",
        method: "Stripe / Wise Business",
        reference: "ch_3Qtx8Northgate",
      },
      {
        id: "uk-i2",
        number: "INV-UK-3118",
        title: "Milestone 2 — Engineering & Technical SEO",
        amount: 2100,
        status: "escrow_pending",
        date: "Due upon sign-off",
        method: "Stripe / Wise Business",
        reference: "Unbilled until approved",
      },
      {
        id: "uk-i3",
        number: "INV-UK-3131",
        title: "Milestone 3 — Launch QA & Warranty",
        amount: 1000,
        status: "scheduled",
        date: "Week 4",
        method: "Stripe / Wise Business",
        reference: "Scheduled",
      },
    ],
    activities: [
      { id: "uk-a1", time: "22m ago", text: "Sana R. uploaded LegalService schema validation pass" },
      { id: "uk-a2", time: "3h ago", text: "Consent Mode v2 GDPR check passed with zero violations" },
      { id: "uk-a3", time: "Yesterday", text: "Milestone 1 Stripe receipt archived in Vault & Agreements" },
    ],
  },
};

export interface OwnershipAsset {
  id: string;
  asset: string;
  ownerFromDay1: string;
  howYouVerify: string;
  transferRisk: string;
}

export const DAY_ONE_OWNERSHIP_ASSETS: OwnershipAsset[] = [
  {
    id: "github",
    asset: "Source Code & GitHub Repository",
    ownerFromDay1: "Your GitHub organization / account",
    howYouVerify: "Commits pushed directly to your repo — we work as invited collaborators, never owners.",
    transferRisk: "Zero lock-in. Revoke our access anytime without losing a single line of code.",
  },
  {
    id: "domain",
    asset: "Domain Name & DNS Records",
    ownerFromDay1: "Your registrar & Cloudflare account",
    howYouVerify: "Registered strictly under your legal name and billing email from the start.",
    transferRisk: "Never held hostage. We only request scoped DNS collaborator access.",
  },
  {
    id: "hosting",
    asset: "Cloud Hosting & Database",
    ownerFromDay1: "Your Supabase / Vercel / Cloud account",
    howYouVerify: "Billing card and root owner login remain strictly in your control.",
    transferRisk: "All environment secrets stay inside your workspace.",
  },
  {
    id: "ads",
    asset: "Meta Business & Google Ads Accounts",
    ownerFromDay1: "Your Business Manager & Ad Account",
    howYouVerify: "Campaign history, pixels, and audience data live strictly inside your asset group.",
    transferRisk: "If we part ways, every historical campaign and conversion signal stays with you.",
  },
  {
    id: "analytics",
    asset: "GA4, Search Console & Conversion Pixels",
    ownerFromDay1: "Your Google Workspace email",
    howYouVerify: "You hold Primary Owner permission; our team operates on standard Editor access.",
    transferRisk: "Historical SEO and traffic data can never be removed or withheld.",
  },
];

export interface GuaranteeClause {
  id: string;
  label: string;
  heading: string;
  summary: string;
  clauses: Array<{ title: string; body: string }>;
}

export const GUARANTEE_SPECIMENS: Record<MarketTrack, GuaranteeClause[]> = {
  pk: [
    {
      id: "msa",
      label: "Milestone & Billing Terms",
      heading: "Milestone-Only Billing Schedule (Pakistan)",
      summary: "No lump-sum 100% upfront payments. Every PKR payment unlocks only after agreed deliverables are demonstrated on staging.",
      clauses: [
        {
          title: "1. Staged Payments in PKR",
          body: "Projects are divided into clear milestones (typically 30% Discovery, 45% Build & Tracking, 25% Launch & Handover) billed exclusively via formal PKR invoice with bank transfer proof or receipt.",
        },
        {
          title: "2. Written Scope Freeze",
          body: "Deliverables, pages, integrations, and target timelines are locked in writing before kick-off. Extra requests are quoted transparently inside your Client Portal — never added as surprise charges.",
        },
        {
          title: "3. Official Digital Receipts",
          body: "Every cleared payment generates a permanent numbered PDF receipt inside your Client Portal billing vault for company accounting and tax records.",
        },
      ],
    },
    {
      id: "ip",
      label: "Day-1 IP & Code Ownership",
      heading: "Full Intellectual Property Assignment",
      summary: "Every line of custom code, design system, ad creative, and tracking configuration belongs 100% to your company.",
      clauses: [
        {
          title: "1. Zero Agency Lock-In",
          body: "Repositories, domains, hosting, Meta pixels, and Google Analytics are initialized under your company credentials from Day 1.",
        },
        {
          title: "2. Clean Handover Bundle",
          body: "At completion of each paid milestone, full source code, Figma design files, and documentation are immediately accessible — no proprietary CMS traps.",
        },
        {
          title: "3. Confidentiality & NDA",
          body: "Client pricing, customer lists, ad spend data, and unreleased product plans are kept strictly confidential and never reused for competing Pakistani brands.",
        },
      ],
    },
    {
      id: "killswitch",
      label: "Kill-Switch Exit Clause",
      heading: "Pause or Exit Anytime — Zero Hostage Fees",
      summary: "The single biggest fear when hiring an agency in Pakistan is paying an advance and getting stuck. Our exit clause removes that risk completely.",
      clauses: [
        {
          title: "1. Exit After Any Milestone",
          body: "If you choose to pause or discontinue after Milestone 1 or Milestone 2, simply give written notice inside your Client Portal. Future unbilled milestones are cancelled immediately.",
        },
        {
          title: "2. Keep Everything Already Built",
          body: "All code, designs, ad campaigns, and tracking events completed under settled milestones remain 100% yours to run in-house or hand to another team.",
        },
        {
          title: "3. Transition Support",
          body: "Upon exit, we execute a structured offboarding checklist transferring documentation, staging access, and removing our collaborator seats cleanly.",
        },
      ],
    },
    {
      id: "sla",
      label: "Communication & SLA",
      heading: "Pakistan HQ Working Hours & Response SLA",
      summary: "Clear accountability without WhatsApp chasing.",
      clauses: [
        {
          title: "1. Operating Hours & Response Time",
          body: "Pakistan HQ operates Monday to Saturday, 10:00 AM – 7:00 PM PKT. All Client Portal messages receive a substantive update within 3 business hours.",
        },
        {
          title: "2. Weekly Friday Progress Report",
          body: "Every Friday by 5:00 PM PKT, your Delivery Lead posts completed tasks, next week's priorities, and any blockers directly inside your portal.",
        },
        {
          title: "3. 30-Day Post-Launch Stability Warranty",
          body: "Any regression or bug tied to our delivered scope reported within 30 days of launch is resolved at zero extra charge.",
        },
      ],
    },
  ],
  intl: [
    {
      id: "msa",
      label: "Milestone & Billing Terms",
      heading: "Milestone-Based Agreement (UK, US & International)",
      summary: "Transparent GBP/USD commercial terms designed for founders, managing partners, and finance teams outside Pakistan.",
      clauses: [
        {
          title: "1. Staged GBP / USD Billing",
          body: "Engagements run on fixed milestone schedules (e.g., 30% Specification, 45% Engineering & SEO, 25% Launch QA) payable via Stripe or Wise Business with automated PDF receipts.",
        },
        {
          title: "2. GDPR & Consent Readiness",
          body: "EU/UK-facing web builds include Consent Mode v2 architecture, explicit opt-in gates before marketing scripts fire, and privacy-respecting analytics defaults.",
        },
        {
          title: "3. Change-Order Discipline",
          body: "Scope adjustments are logged inside your Client Portal with exact timeline and cost impact prior to execution — zero surprise retainer creep.",
        },
      ],
    },
    {
      id: "ip",
      label: "Day-1 IP & Code Ownership",
      heading: "Immediate IP Assignment & Repo Ownership",
      summary: "Built to eliminate offshore vendor lock-in from the very first commit.",
      clauses: [
        {
          title: "1. Client-Owned Infrastructure",
          body: "GitHub org, cloud hosting, DNS, Stripe, GA4, and ad platforms remain registered strictly to your legal entity. Our engineers operate on least-privilege collaborator seats.",
        },
        {
          title: "2. Mutual NDA & Data Protection",
          body: "Customer data, credentials, and commercial strategy stay strictly protected under confidentiality terms with role-based access enforcement.",
        },
        {
          title: "3. Clean Standard Tech Stack",
          body: "All code ships in mainstream TypeScript, React, Tailwind, and documented APIs so any UK/US engineer can maintain or extend it effortlessly.",
        },
      ],
    },
    {
      id: "killswitch",
      label: "Kill-Switch Exit Clause",
      heading: "No Long-Term Lock-In — Clean Milestone Exit",
      summary: "You stay because delivery is reliable, not because a 12-month contract traps you.",
      clauses: [
        {
          title: "1. Stop After Any Completed Milestone",
          body: "Either party may conclude the engagement at the close of any milestone with written notice. Zero cancellation penalties or remaining-term buyouts.",
        },
        {
          title: "2. Full Asset Continuity",
          body: "Every settled deliverable, commit history, design file, and analytics property stays live in your accounts with uninterrupted uptime.",
        },
        {
          title: "3. Structured Engineer Offboarding",
          body: "We deliver an exit brief covering environment variables, deployment steps, and scheduled jobs, then revoke all team access tokens.",
        },
      ],
    },
    {
      id: "sla",
      label: "Communication & SLA",
      heading: "UK/US Time-Zone Overlap & Delivery SLA",
      summary: "Async-first precision backed by predictable live overlap hours.",
      clauses: [
        {
          title: "1. Live Overlap Window",
          body: "Operating from our Pakistan engineering HQ with dedicated UK/EU morning-to-afternoon overlap (08:30 AM – 2:30 PM GMT) and scheduled US East Coast call windows.",
        },
        {
          title: "2. 4-Hour Portal Response SLA",
          body: "Portal inquiries receive a clear engineering reply within 4 business hours during active overlap windows, plus instant push notifications for milestone reviews.",
        },
        {
          title: "3. Friday Executive Dispatch & 30-Day Warranty",
          body: "Weekly written status summary every Friday (1:00 PM GMT) and a 30-day bug-fix warranty covering every delivered production feature.",
        },
      ],
    },
  ],
};
