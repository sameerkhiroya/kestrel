import { STATUS_LABEL } from "@/lib/bookings";
import type { Booking } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const STYLES: Record<Booking["status"], string> = {
  confirmed: "bg-success-soft text-success",
  pending_approval: "bg-warning-soft text-warning",
  cancelled: "bg-muted text-muted-foreground",
  declined: "bg-danger-soft text-destructive",
};

export function StatusBadge({
  status,
  completed,
}: {
  status: Booking["status"];
  completed?: boolean;
}) {
  return (
    <span
      data-testid="booking-status"
      data-status={status}
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
        completed && status === "confirmed" ? "bg-muted text-muted-foreground" : STYLES[status],
      )}
    >
      {completed && status === "confirmed" ? "Completed" : STATUS_LABEL[status]}
    </span>
  );
}
