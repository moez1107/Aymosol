import { Award, Plus, Trash2 } from "lucide-react";
import type { MilestoneTier, RewardsConfig } from "@/lib/rewards-helpers";

interface AdminRewardsPopupsTabProps {
  config: RewardsConfig;
  updateField: <K extends keyof RewardsConfig>(key: K, value: RewardsConfig[K]) => void;
}

/**
 * Extracted Tab 5 of /admin/rewards to keep route files modular and maintainable.
 * Controls Exit-Intent, Referral Welcome Modal, Flash Offer Countdown, Mystery Gift Box,
 * Real-Data Social Proof Toasts, Top Referrers Leaderboard, and Milestone Tiers CRUD.
 */
export function AdminRewardsPopupsTab({ config, updateField }: AdminRewardsPopupsTabProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Exit-Intent Popup Controls */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-espresso">
                Exit-Intent Save Popup
              </h2>
              <p className="text-xs text-muted-foreground">
                Saves abandoning visitors directly into CRM leads.
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-espresso">
              <input
                type="checkbox"
                checked={config.exitIntent.enabled}
                onChange={(e) =>
                  updateField("exitIntent", { ...config.exitIntent, enabled: e.target.checked })
                }
                className="size-5 accent-[#7C3AED]"
              />
              {config.exitIntent.enabled ? "ON" : "OFF"}
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-espresso">Badge Text</label>
              <input
                type="text"
                value={config.exitIntent.offerBadge}
                onChange={(e) =>
                  updateField("exitIntent", { ...config.exitIntent, offerBadge: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-espresso">CTA Button Label</label>
              <input
                type="text"
                value={config.exitIntent.ctaLabel}
                onChange={(e) =>
                  updateField("exitIntent", { ...config.exitIntent, ctaLabel: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-espresso">Headline</label>
            <input
              type="text"
              value={config.exitIntent.headline}
              onChange={(e) =>
                updateField("exitIntent", { ...config.exitIntent, headline: e.target.value })
              }
              className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="text-xs font-bold text-espresso">Subtext</label>
            <input
              type="text"
              value={config.exitIntent.subtext}
              onChange={(e) =>
                updateField("exitIntent", { ...config.exitIntent, subtext: e.target.value })
              }
              className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-espresso">Arm Delay (Seconds)</label>
              <input
                type="number"
                min="0"
                max="120"
                value={config.exitIntent.triggerDelaySec}
                onChange={(e) =>
                  updateField("exitIntent", {
                    ...config.exitIntent,
                    triggerDelaySec: Number(e.target.value),
                  })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-espresso">Cooldown (Hours)</label>
              <input
                type="number"
                min="1"
                max="720"
                value={config.exitIntent.cooldownHours}
                onChange={(e) =>
                  updateField("exitIntent", {
                    ...config.exitIntent,
                    cooldownHours: Number(e.target.value),
                  })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
              />
            </div>
          </div>
        </div>

        {/* Referral Welcome Modal + Mystery Gift Box + Leaderboard */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-extrabold text-espresso">
                  Referral Welcome Modal
                </h2>
                <p className="text-xs text-muted-foreground">
                  Shows automatically when a visitor lands via ?ref=CODE.
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-espresso">
                <input
                  type="checkbox"
                  checked={config.referralModal.enabled}
                  onChange={(e) =>
                    updateField("referralModal", {
                      ...config.referralModal,
                      enabled: e.target.checked,
                    })
                  }
                  className="size-5 accent-[#7C3AED]"
                />
                {config.referralModal.enabled ? "ON" : "OFF"}
              </label>
            </div>
            <input
              type="text"
              value={config.referralModal.headline}
              onChange={(e) =>
                updateField("referralModal", {
                  ...config.referralModal,
                  headline: e.target.value,
                })
              }
              placeholder="Headline"
              className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
            />
            <input
              type="text"
              value={config.referralModal.subtext}
              onChange={(e) =>
                updateField("referralModal", {
                  ...config.referralModal,
                  subtext: e.target.value,
                })
              }
              placeholder="Subtext"
              className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
            />
          </div>

          <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-extrabold text-espresso">
                  Mystery Gift Box &amp; Leaderboard
                </h2>
                <p className="text-xs text-muted-foreground">
                  Leaderboard auto-hides publicly until at least 3 referrers qualify.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/60 p-3 text-xs font-bold">
                <span>Mystery Gift Box</span>
                <input
                  type="checkbox"
                  checked={config.giftBox.enabled}
                  onChange={(e) =>
                    updateField("giftBox", { ...config.giftBox, enabled: e.target.checked })
                  }
                  className="size-4 accent-[#7C3AED]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/60 p-3 text-xs font-bold">
                <span>Top Referrers Board</span>
                <input
                  type="checkbox"
                  checked={config.leaderboard.enabled}
                  onChange={(e) =>
                    updateField("leaderboard", {
                      ...config.leaderboard,
                      enabled: e.target.checked,
                    })
                  }
                  className="size-4 accent-[#7C3AED]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-bold text-muted-foreground">
                  Box Cooldown (Hours)
                </label>
                <input
                  type="number"
                  min="1"
                  max="720"
                  value={config.giftBox.cooldownHours}
                  onChange={(e) =>
                    updateField("giftBox", {
                      ...config.giftBox,
                      cooldownHours: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-[11px] font-bold text-muted-foreground">
                  Leaderboard Top N
                </label>
                <input
                  type="number"
                  min="3"
                  max="20"
                  value={config.leaderboard.limit}
                  onChange={(e) =>
                    updateField("leaderboard", {
                      ...config.leaderboard,
                      limit: Number(e.target.value),
                    })
                  }
                  className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Flash Offer Countdown Timer */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-espresso">
                Flash Offer Countdown Timer
              </h2>
              <p className="text-xs text-muted-foreground">
                Live top banner that auto-hides the moment the timer ends.
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-espresso">
              <input
                type="checkbox"
                checked={config.flashOffer.enabled}
                onChange={(e) =>
                  updateField("flashOffer", { ...config.flashOffer, enabled: e.target.checked })
                }
                className="size-5 accent-[#7C3AED]"
              />
              {config.flashOffer.enabled ? "ON" : "OFF"}
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-espresso">Badge</label>
              <input
                type="text"
                value={config.flashOffer.badge}
                onChange={(e) =>
                  updateField("flashOffer", { ...config.flashOffer, badge: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-espresso">Coupon Code</label>
              <input
                type="text"
                value={config.flashOffer.couponCode}
                onChange={(e) =>
                  updateField("flashOffer", {
                    ...config.flashOffer,
                    couponCode: e.target.value.toUpperCase(),
                  })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 font-mono text-xs uppercase outline-none focus:border-primary"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-espresso">Offer Headline</label>
            <input
              type="text"
              value={config.flashOffer.headline}
              onChange={(e) =>
                updateField("flashOffer", { ...config.flashOffer, headline: e.target.value })
              }
              className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-bold text-espresso">CTA Label</label>
              <input
                type="text"
                value={config.flashOffer.ctaLabel}
                onChange={(e) =>
                  updateField("flashOffer", { ...config.flashOffer, ctaLabel: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-espresso">CTA Link</label>
              <input
                type="text"
                value={config.flashOffer.ctaUrl}
                onChange={(e) =>
                  updateField("flashOffer", { ...config.flashOffer, ctaUrl: e.target.value })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-bold text-espresso">Ends At (Local Time)</label>
            <input
              type="datetime-local"
              value={
                Number.isFinite(Date.parse(config.flashOffer.endsAt))
                  ? new Date(Date.parse(config.flashOffer.endsAt)).toISOString().slice(0, 16)
                  : ""
              }
              onChange={(e) => {
                if (e.target.value) {
                  updateField("flashOffer", {
                    ...config.flashOffer,
                    endsAt: new Date(e.target.value).toISOString(),
                  });
                }
              }}
              className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
            />
          </div>
        </div>

        {/* Real-Data Social Proof Toasts */}
        <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-espresso">
                Real-Data Social Proof Toasts
              </h2>
              <p className="text-xs text-muted-foreground">
                100% real verified activity only (first names only, stays hidden if 0 records).
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-espresso">
              <input
                type="checkbox"
                checked={config.socialProof.enabled}
                onChange={(e) =>
                  updateField("socialProof", {
                    ...config.socialProof,
                    enabled: e.target.checked,
                  })
                }
                className="size-5 accent-[#7C3AED]"
              />
              {config.socialProof.enabled ? "ON" : "OFF"}
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-espresso">Interval (Seconds)</label>
              <input
                type="number"
                min="6"
                max="120"
                value={config.socialProof.intervalSec}
                onChange={(e) =>
                  updateField("socialProof", {
                    ...config.socialProof,
                    intervalSec: Number(e.target.value),
                  })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="text-xs font-bold text-espresso">Max Shows / Session</label>
              <input
                type="number"
                min="1"
                max="20"
                value={config.socialProof.maxPerSession}
                onChange={(e) =>
                  updateField("socialProof", {
                    ...config.socialProof,
                    maxPerSession: Number(e.target.value),
                  })
                }
                className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
            {(
              [
                ["showOrders", "Service Orders"],
                ["showSpins", "Spin Wins"],
                ["showGiftBoxes", "Mystery Boxes"],
                ["showSignups", "Referral Signups"],
              ] as const
            ).map(([key, label]) => (
              <label
                key={key}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/60 p-3"
              >
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={config.socialProof[key]}
                  onChange={(e) =>
                    updateField("socialProof", {
                      ...config.socialProof,
                      [key]: e.target.checked,
                    })
                  }
                  className="size-4 accent-[#7C3AED]"
                />
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Referral Milestone Tiers CRUD */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Award className="size-5 text-primary" />
            <div>
              <h2 className="font-display text-lg font-extrabold text-espresso">
                Referral Milestone Tiers ({config.milestones.length}/8)
              </h2>
              <p className="text-xs text-muted-foreground">
                Reward partners automatically as their referred friends order services.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (config.milestones.length >= 8) return;
              const nextTier: MilestoneTier = {
                id: `tier-${Date.now().toString(36)}`,
                requiredOrders:
                  (config.milestones[config.milestones.length - 1]?.requiredOrders ?? 5) + 3,
                title: "New Partner Tier",
                rewardLabel: "+2 Bonus Spins & 15% Voucher",
                bonusSpins: 2,
                discountPct: 15,
                badge: "Elite",
              };
              updateField("milestones", [...config.milestones, nextTier]);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-white"
          >
            <Plus className="size-3.5" /> Add Tier
          </button>
        </div>

        <div className="space-y-3">
          {config.milestones.map((tier) => (
            <div
              key={tier.id}
              className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-background/60 p-4 sm:grid-cols-2 lg:grid-cols-6"
            >
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground">Badge</label>
                <input
                  type="text"
                  value={tier.badge}
                  onChange={(e) =>
                    updateField(
                      "milestones",
                      config.milestones.map((t) =>
                        t.id === tier.id ? { ...t, badge: e.target.value } : t,
                      ),
                    )
                  }
                  className="mt-0.5 h-8 w-full rounded-lg border border-border bg-card px-2 text-xs font-bold outline-none focus:border-primary"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="text-[10px] font-bold uppercase text-muted-foreground">
                  Tier Title &amp; Reward
                </label>
                <input
                  type="text"
                  value={tier.title}
                  onChange={(e) =>
                    updateField(
                      "milestones",
                      config.milestones.map((t) =>
                        t.id === tier.id ? { ...t, title: e.target.value } : t,
                      ),
                    )
                  }
                  className="mt-0.5 h-8 w-full rounded-lg border border-border bg-card px-2 text-xs font-semibold outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={tier.rewardLabel}
                  onChange={(e) =>
                    updateField(
                      "milestones",
                      config.milestones.map((t) =>
                        t.id === tier.id ? { ...t, rewardLabel: e.target.value } : t,
                      ),
                    )
                  }
                  className="mt-1 h-8 w-full rounded-lg border border-border bg-card px-2 text-[11px] outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground">
                  Orders Req.
                </label>
                <input
                  type="number"
                  min="1"
                  value={tier.requiredOrders}
                  onChange={(e) =>
                    updateField(
                      "milestones",
                      config.milestones.map((t) =>
                        t.id === tier.id
                          ? { ...t, requiredOrders: Number(e.target.value) }
                          : t,
                      ),
                    )
                  }
                  className="mt-0.5 h-8 w-full rounded-lg border border-border bg-card px-2 text-xs tabular-nums outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-[10px] font-bold uppercase text-muted-foreground">
                  Spins / Disc %
                </label>
                <div className="mt-0.5 flex gap-1.5">
                  <input
                    type="number"
                    min="0"
                    max="20"
                    value={tier.bonusSpins}
                    onChange={(e) =>
                      updateField(
                        "milestones",
                        config.milestones.map((t) =>
                          t.id === tier.id
                            ? { ...t, bonusSpins: Number(e.target.value) }
                            : t,
                        ),
                      )
                    }
                    title="Bonus Spins"
                    className="h-8 w-1/2 rounded-lg border border-border bg-card px-2 text-xs tabular-nums outline-none focus:border-primary"
                  />
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={tier.discountPct}
                    onChange={(e) =>
                      updateField(
                        "milestones",
                        config.milestones.map((t) =>
                          t.id === tier.id
                            ? { ...t, discountPct: Number(e.target.value) }
                            : t,
                        ),
                      )
                    }
                    title="Discount %"
                    className="h-8 w-1/2 rounded-lg border border-border bg-card px-2 text-xs tabular-nums outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  disabled={config.milestones.length <= 1}
                  onClick={() =>
                    updateField(
                      "milestones",
                      config.milestones.filter((t) => t.id !== tier.id),
                    )
                  }
                  aria-label={`Delete ${tier.title}`}
                  className="grid size-8 place-items-center rounded-lg border border-border text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
