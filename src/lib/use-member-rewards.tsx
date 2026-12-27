import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { supabase } from "@/integrations/supabase/legacy-client";
import type {
  GiftBoxRecord,
  LeaderboardEntry,
  MemberProfileRecord,
  MemberSpinRecord,
  MilestoneClaimRecord,
  MilestoneTier,
  PublicRewardsConfig,
  ReferralConversionRecord,
  ScratchCardRecord,
  ServiceOrderRecord,
} from "@/lib/rewards-helpers";
import { normalizePromoCode } from "@/lib/rewards-helpers";

const REF_STORAGE_KEY = "aymo_ref_code";

export interface MemberDashboardPayload {
  ok: boolean;
  publicConfig: PublicRewardsConfig;
  member: MemberProfileRecord;
  referralLink: string;
  activeDiscount: {
    bestDiscountPct: number;
    bestSource: "referral" | "spin" | "scratch" | "gift_box" | "milestone" | "none";
    bestCouponCode?: string;
  };
  spinsRemaining: number;
  nextSpinAt: string | null;
  scratchedToday: boolean;
  checkedInToday: boolean;
  giftBoxReady: boolean;
  nextGiftBoxAt: string | null;
  giftBoxes: GiftBoxRecord[];
  milestoneProgress: {
    orderedReferralsCount: number;
    nextTargetOrders: number;
    progressPct: number;
    tiers: Array<
      MilestoneTier & {
        unlocked: boolean;
        claimed: boolean;
        claimRecord?: MilestoneClaimRecord;
      }
    >;
  };
  leaderboard: LeaderboardEntry[];
  spins: MemberSpinRecord[];
  scratches: ScratchCardRecord[];
  referrals: ReferralConversionRecord[];
  orders: ServiceOrderRecord[];
  stats: {
    totalReferrals: number;
    serviceOrdersFromReferrals: number;
    creditedReferrals: number;
  };
}

interface MemberRewardsContextValue {
  user: { id: string; email: string; name: string } | null;
  authReady: boolean;
  publicConfig: PublicRewardsConfig | null;
  dashboard: MemberDashboardPayload | null;
  storedRefCode: string;
  activeDiscountPct: number;
  activeCouponCode: string | null;
  loadingDashboard: boolean;
  refreshDashboard: () => Promise<void>;
  saveRefCode: (code: string) => void;
  clearRefCode: () => void;
  getAuthToken: () => Promise<string | null>;
  signOut: () => Promise<void>;
}

const MemberRewardsContext = createContext<MemberRewardsContextValue | null>(null);

function readStoredRef(): string {
  if (typeof window === "undefined") return "";
  try {
    return normalizePromoCode(window.localStorage.getItem(REF_STORAGE_KEY));
  } catch {
    return "";
  }
}

export function MemberRewardsProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<{ id: string; email: string; name: string } | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [publicConfig, setPublicConfig] = useState<PublicRewardsConfig | null>(null);
  const [dashboard, setDashboard] = useState<MemberDashboardPayload | null>(null);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [storedRefCode, setStoredRefCode] = useState("");

  const saveRefCode = useCallback((code: string) => {
    const clean = normalizePromoCode(code);
    if (!clean) return;
    setStoredRefCode(clean);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem(REF_STORAGE_KEY, clean);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  const clearRefCode = useCallback(() => {
    setStoredRefCode("");
    if (typeof window !== "undefined") {
      try {
        window.localStorage.removeItem(REF_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
    }
  }, []);

  // Capture ?ref=CODE on initial load from any page
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const fromUrl = normalizePromoCode(params.get("ref"));
    if (fromUrl) {
      saveRefCode(fromUrl);
    } else {
      const existing = readStoredRef();
      if (existing) setStoredRefCode(existing);
    }
  }, [saveRefCode]);

  // Fetch safe public rewards config (wheel enabled, promo copy, discount %)
  useEffect(() => {
    let active = true;
    fetch("/api/rewards/public")
      .then((r) => r.json())
      .then((json: { ok?: boolean; config?: PublicRewardsConfig }) => {
        if (active && json.ok && json.config) {
          setPublicConfig(json.config);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const getAuthToken = useCallback(async (): Promise<string | null> => {
    try {
      const { data } = await supabase.auth.getSession();
      return data.session?.access_token ?? null;
    } catch {
      return null;
    }
  }, []);

  const refreshDashboard = useCallback(async () => {
    const token = await getAuthToken();
    if (!token) {
      setDashboard(null);
      return;
    }
    setLoadingDashboard(true);
    try {
      const { data: sess } = await supabase.auth.getSession();
      const meta = (sess.session?.user?.user_metadata ?? {}) as Record<string, unknown>;
      const nameGuess =
        (typeof meta["full_name"] === "string" && meta["full_name"]) ||
        (typeof meta["name"] === "string" && meta["name"]) ||
        sess.session?.user?.email?.split("@")[0] ||
        "Member";
      const resp = await fetch(`/api/rewards/member?name=${encodeURIComponent(nameGuess)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!resp.ok) return;
      const json = (await resp.json()) as MemberDashboardPayload;
      if (json.ok) {
        setDashboard(json);
        if (json.publicConfig) setPublicConfig(json.publicConfig);
      }
    } catch {
      // non-fatal network glitch
    } finally {
      setLoadingDashboard(false);
    }
  }, [getAuthToken]);

  // Listen to Supabase auth state
  useEffect(() => {
    let active = true;
    const applySession = (session: { user?: { id: string; email?: string; user_metadata?: Record<string, unknown> } } | null) => {
      if (!active) return;
      if (session?.user?.id && session.user.email) {
        const meta = session.user.user_metadata ?? {};
        const name =
          (typeof meta["full_name"] === "string" && meta["full_name"]) ||
          (typeof meta["name"] === "string" && meta["name"]) ||
          session.user.email.split("@")[0] ||
          "Member";
        setUser({ id: session.user.id, email: session.user.email, name });
      } else {
        setUser(null);
        setDashboard(null);
      }
      setAuthReady(true);
    };

    supabase.auth
      .getSession()
      .then(({ data }) => applySession(data.session))
      .catch(() => setAuthReady(true));

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      applySession(session);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (user) {
      void refreshDashboard();
    }
  }, [user, refreshDashboard]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
    setDashboard(null);
  }, []);

  const activeDiscountPct = dashboard?.activeDiscount.bestDiscountPct ?? 0;
  const activeCouponCode = dashboard?.activeDiscount.bestCouponCode ?? null;

  const value = useMemo<MemberRewardsContextValue>(
    () => ({
      user,
      authReady,
      publicConfig,
      dashboard,
      storedRefCode,
      activeDiscountPct,
      activeCouponCode,
      loadingDashboard,
      refreshDashboard,
      saveRefCode,
      clearRefCode,
      getAuthToken,
      signOut,
    }),
    [
      user,
      authReady,
      publicConfig,
      dashboard,
      storedRefCode,
      activeDiscountPct,
      activeCouponCode,
      loadingDashboard,
      refreshDashboard,
      saveRefCode,
      clearRefCode,
      getAuthToken,
      signOut,
    ],
  );

  return (
    <MemberRewardsContext.Provider value={value}>
      {children}
    </MemberRewardsContext.Provider>
  );
}

export function useMemberRewards() {
  const ctx = useContext(MemberRewardsContext);
  if (!ctx) {
    throw new Error("useMemberRewards must be used within MemberRewardsProvider");
  }
  return ctx;
}
