import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export const BOOKING_STEPS = ["Traveler and stay", "Review and policy", "Confirm"] as const;

export function Stepper({ current }: { current: number }) {
  return (
    <ol
      className="grid grid-cols-3 gap-2"
      aria-label="Booking progress"
      data-testid="booking-stepper"
    >
      {BOOKING_STEPS.map((label, index) => {
        const step = index + 1;
        const done = step < current;
        const active = step === current;
        return (
          <li
            key={label}
            data-testid={`step-${step}`}
            data-state={done ? "done" : active ? "current" : "upcoming"}
            aria-current={active ? "step" : undefined}
            className="min-w-0"
          >
            <div
              className={cn("h-1.5 rounded-full", done || active ? "bg-primary" : "bg-border")}
            />
            <div className="mt-3 flex items-center gap-2">
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                  done && "bg-primary text-primary-foreground",
                  active && "bg-primary-deep text-primary-foreground",
                  !done && !active && "bg-muted text-muted-foreground",
                )}
              >
                {done ? <Check className="size-3.5" aria-hidden="true" /> : step}
              </span>
              <span
                className={cn(
                  "truncate text-sm",
                  active ? "font-semibold" : "text-muted-foreground",
                )}
              >
                <span className="sr-only">Step {step} of 3: </span>
                {label}
              </span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
