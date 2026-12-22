import { ShieldAlert, ShieldCheck, Star } from "lucide-react";
import type { ReactNode } from "react";

import type { HotelImage } from "@/lib/images";
import { cn } from "@/lib/utils";

export function PolicyBadge({
  inPolicy,
  className,
  testId,
}: {
  inPolicy: boolean;
  className?: string;
  testId?: string;
}) {
  const Icon = inPolicy ? ShieldCheck : ShieldAlert;
  return (
    <span
      data-testid={testId ?? "policy-badge"}
      data-policy={inPolicy ? "in" : "out"}
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        inPolicy ? "bg-success-soft text-success" : "bg-warning-soft text-warning",
        className,
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {inPolicy ? "In policy" : "Out of policy"}
    </span>
  );
}

export function Stars({ count, className }: { count: number; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-0.5", className)}
      role="img"
      aria-label={`${count} star hotel`}
    >
      {Array.from({ length: count }, (_, i) => (
        <Star key={i} className="size-3.5 fill-ochre text-ochre" aria-hidden="true" />
      ))}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className="mb-2 text-xs font-semibold tracking-[0.14em] text-primary uppercase">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="text-3xl font-semibold text-balance md:text-4xl">{title}</h1>
        {description ? (
          <p className="mt-3 text-base leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  testId,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  testId?: string;
}) {
  return (
    <div
      data-testid={testId ?? "empty-state"}
      className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center"
    >
      <div className="mb-4 flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground [&_svg]:size-5">
        {icon}
      </div>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

/** Illustration over a teal-to-sand gradient, so the frame is never empty if the image fails. */
export function HotelPhoto({
  image,
  className,
  priority = false,
}: {
  image: HotelImage;
  className?: string;
  priority?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-linear-to-br from-primary via-primary/70 to-sand",
        className,
      )}
    >
      <img
        key={image.src}
        src={image.src}
        alt={image.alt}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={priority ? "high" : "auto"}
        decoding="async"
        className={cn("absolute inset-0 size-full object-cover", image.flip && "-scale-x-100")}
        onError={(event) => {
          event.currentTarget.style.display = "none";
        }}
      />
    </div>
  );
}

export function Section({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("space-y-5", className)}>
      <div>
        <h2 className="text-2xl font-semibold">{title}</h2>
        {description ? <p className="mt-1.5 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
