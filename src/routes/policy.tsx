import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/common";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { trackEvent } from "@/lib/analytics";
import { CHAINS, CITIES } from "@/lib/data/hotels";
import type { CityTier, Policy } from "@/lib/data/types";
import { DEFAULT_POLICY } from "@/lib/policy";
import { setPolicy, useAppState } from "@/lib/store";

export const Route = createFileRoute("/policy")({
  head: () => ({
    meta: [
      { title: "Travel policy settings · Kestrel Stays" },
      {
        name: "description",
        content:
          "Set nightly rate caps per city tier, preferred hotel chains and advance booking rules for your company.",
      },
      { property: "og:title", content: "Travel policy settings · Kestrel Stays" },
      {
        property: "og:description",
        content: "Nightly rate caps, preferred hotel chains and advance booking rules.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PolicyPage,
});

const TIERS: CityTier[] = [1, 2, 3];

const TOGGLES: { key: keyof Policy; label: string; text: string }[] = [
  {
    key: "requireApproval",
    label: "Require approval for out-of-policy bookings",
    text: "Travelers must request approval before an out-of-policy stay is confirmed.",
  },
  {
    key: "enforceAdvanceBooking",
    label: "Enforce advance booking",
    text: "Stays booked with less notice than the minimum are out of policy.",
  },
  {
    key: "allowFiveStar",
    label: "Allow 5-star hotels",
    text: "When off, every 5-star hotel is out of policy regardless of price.",
  },
  {
    key: "requirePreferredChain",
    label: "Only preferred chains are in policy",
    text: "Hotels outside the preferred chains need approval.",
  },
  {
    key: "requireFreeCancellation",
    label: "Require free cancellation",
    text: "Non-refundable rates are out of policy.",
  },
];

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="grid gap-6 border-b border-border py-10 last:border-b-0 md:grid-cols-[16rem_minmax(0,1fr)]">
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div>{children}</div>
    </section>
  );
}

const toNumber = (value: string, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(Number(value) || 0)));

function PolicyPage() {
  const { policy } = useAppState();
  const [draft, setDraft] = useState<Policy>(policy);
  useEffect(() => setDraft(policy), [policy]);
  const dirty = JSON.stringify(draft) !== JSON.stringify(policy);
  const update = (patch: Partial<Policy>) => setDraft((prev) => ({ ...prev, ...patch }));

  return (
    <div className="container-page py-10 md:py-14">
      <PageHeader
        eyebrow="Manager view"
        title="Travel policy settings"
        description="These rules decide the In policy and Out of policy badge on every rate, and when a booking needs approval."
      />

      <form
        data-testid="policy-form"
        onSubmit={(event) => {
          event.preventDefault();
          setPolicy(draft);
          trackEvent("Travel policy saved", {
            rate_cap_tier_1: draft.rateCaps[1],
            rate_cap_tier_2: draft.rateCaps[2],
            rate_cap_tier_3: draft.rateCaps[3],
            preferred_chain_count: draft.preferredChains.length,
            min_advance_days: draft.minAdvanceDays,
            max_nights: draft.maxNights,
            require_approval: draft.requireApproval,
            enforce_advance_booking: draft.enforceAdvanceBooking,
            allow_five_star: draft.allowFiveStar,
            require_preferred_chain: draft.requirePreferredChain,
            require_free_cancellation: draft.requireFreeCancellation,
          });
          toast.success("Travel policy saved", {
            description: "Badges across search and booking now use the new rules.",
          });
        }}
      >
        <Card
          title="Nightly rate caps"
          description="The highest corporate rate per night, before taxes, for each city tier."
        >
          <div className="grid gap-4 sm:grid-cols-3">
            {TIERS.map((tier) => (
              <div key={tier} className="rounded-2xl border border-border bg-card p-5">
                <Label htmlFor={`cap-${tier}`}>Tier {tier}</Label>
                <div className="relative mt-2">
                  <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted-foreground">
                    £
                  </span>
                  <Input
                    id={`cap-${tier}`}
                    data-testid={`cap-tier-${tier}`}
                    type="number"
                    inputMode="numeric"
                    min={50}
                    max={1000}
                    step={5}
                    className="h-11 pl-7"
                    value={draft.rateCaps[tier]}
                    onChange={(event) =>
                      update({
                        rateCaps: {
                          ...draft.rateCaps,
                          [tier]: toNumber(event.target.value, 0, 1000),
                        },
                      })
                    }
                  />
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  {CITIES.filter((c) => c.tier === tier)
                    .map((c) => c.name)
                    .join(", ")}
                </p>
              </div>
            ))}
          </div>
        </Card>

        <Card
          title="Preferred hotel chains"
          description="Preferred chains are highlighted in search results."
        >
          <div className="grid gap-3 sm:grid-cols-2">
            {CHAINS.filter((chain) => chain !== "Independent").map((chain) => {
              const id = `chain-${chain.replace(/[^a-z]+/gi, "-").toLowerCase()}`;
              const checked = draft.preferredChains.includes(chain);
              return (
                <div
                  key={chain}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3"
                >
                  <Checkbox
                    id={id}
                    data-testid={id}
                    checked={checked}
                    onCheckedChange={(value) =>
                      update({
                        preferredChains:
                          value === true
                            ? [...draft.preferredChains, chain]
                            : draft.preferredChains.filter((c) => c !== chain),
                      })
                    }
                  />
                  <Label htmlFor={id} className="cursor-pointer font-normal">
                    {chain}
                  </Label>
                </div>
              );
            })}
          </div>
        </Card>

        <Card
          title="Advance booking rules"
          description="How far ahead stays should be booked, and how long they can be."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="min-advance">Minimum days before check-in</Label>
              <Input
                id="min-advance"
                data-testid="min-advance-days"
                type="number"
                inputMode="numeric"
                min={0}
                max={60}
                className="h-11"
                value={draft.minAdvanceDays}
                onChange={(event) =>
                  update({ minAdvanceDays: toNumber(event.target.value, 0, 60) })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="max-nights">Maximum nights per stay</Label>
              <Input
                id="max-nights"
                data-testid="max-nights"
                type="number"
                inputMode="numeric"
                min={1}
                max={60}
                className="h-11"
                value={draft.maxNights}
                onChange={(event) => update({ maxNights: toNumber(event.target.value, 1, 60) })}
              />
            </div>
          </div>
        </Card>

        <Card title="Rules" description="Switch individual policy rules on or off.">
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
            {TOGGLES.map((toggle) => (
              <li
                key={toggle.key}
                className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 p-5"
              >
                <div>
                  <Label
                    htmlFor={`toggle-${toggle.key}`}
                    className="cursor-pointer text-sm font-semibold"
                  >
                    {toggle.label}
                  </Label>
                  <p className="mt-1 text-sm text-muted-foreground">{toggle.text}</p>
                </div>
                <Switch
                  id={`toggle-${toggle.key}`}
                  data-testid={`toggle-${toggle.key}`}
                  checked={draft[toggle.key] === true}
                  onCheckedChange={(checked) => update({ [toggle.key]: checked })}
                />
              </li>
            ))}
          </ul>
        </Card>

        <div className="sticky bottom-4 z-10 mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 p-4 shadow-lift backdrop-blur-sm">
          <p
            className="text-sm text-muted-foreground"
            data-testid="policy-dirty"
            aria-live="polite"
          >
            {dirty ? "You have unsaved changes." : "All changes saved."}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              data-testid="policy-reset"
              onClick={() => {
                setDraft(DEFAULT_POLICY);
                toast("Defaults restored", { description: "Save to apply them." });
              }}
            >
              Restore defaults
            </Button>
            <Button type="submit" disabled={!dirty} data-testid="policy-save">
              Save policy
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
