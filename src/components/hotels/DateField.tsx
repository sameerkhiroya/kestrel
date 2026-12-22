import { parseISO } from "date-fns";
import { CalendarDays } from "lucide-react";
import { useState } from "react";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { dateToISO, formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";

export function DateField({
  label,
  value,
  min,
  onChange,
  testId,
  className,
}: {
  label: string;
  value: string;
  min: string;
  onChange: (iso: string) => void;
  testId: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-testid={testId}
          data-value={value}
          aria-label={`${label}: ${formatDate(value)}`}
          className={cn(
            "flex h-11 w-full cursor-pointer items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-sm transition-colors hover:border-ring",
            className,
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="truncate">{formatDate(value, "EEE d MMM")}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={parseISO(value)}
          defaultMonth={parseISO(value)}
          disabled={{ before: parseISO(min) }}
          onSelect={(date) => {
            if (!date) return;
            onChange(dateToISO(date));
            setOpen(false);
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
