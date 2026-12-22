import { Link } from "@tanstack/react-router";
import { Building2, Menu } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAppState } from "@/lib/store";

import { LogoMark } from "./Logo";

const NAV = [
  { to: "/search", label: "Find stays", testId: "nav-search" },
  { to: "/bookings", label: "My bookings", testId: "nav-bookings" },
  { to: "/approvals", label: "Approvals", testId: "nav-approvals" },
  { to: "/dashboard", label: "Dashboard", testId: "nav-dashboard" },
  { to: "/policy", label: "Travel policy", testId: "nav-policy" },
  { to: "/help", label: "Help", testId: "nav-help" },
] as const;

function PendingCount() {
  const { bookings } = useAppState();
  const count = bookings.filter((b) => b.status === "pending_approval").length;
  if (count === 0) return null;
  return (
    <span
      className="ml-1.5 inline-flex min-w-5 items-center justify-center rounded-full bg-ochre/25 px-1.5 text-[11px] font-semibold text-sand-foreground"
      aria-label={`${count} awaiting approval`}
      data-testid="nav-approvals-count"
    >
      {count}
    </span>
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="container-page flex h-16 items-center gap-6">
        <Link
          to="/"
          className="flex shrink-0 items-center gap-2.5 rounded-md"
          aria-label="Kestrel Stays home"
          data-testid="nav-home"
        >
          <LogoMark className="size-8" />
          <span className="font-display text-xl font-semibold tracking-tight">Kestrel Stays</span>
        </Link>

        <nav aria-label="Main" className="hidden flex-1 items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              data-testid={item.testId}
              className="inline-flex items-center rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              activeProps={{ className: "bg-accent text-accent-foreground" }}
            >
              {item.label}
              {item.to === "/approvals" ? <PendingCount /> : null}
            </Link>
          ))}
        </nav>

        <div
          className="ml-auto hidden items-center gap-2 text-sm text-muted-foreground sm:flex lg:ml-0"
          data-testid="company-label"
        >
          <Building2 className="size-4" aria-hidden="true" />
          Northwind Labs
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="ml-auto sm:ml-0 lg:hidden"
              aria-label="Open menu"
              data-testid="nav-menu-button"
            >
              <Menu />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <SheetHeader>
              <SheetTitle className="font-display text-lg">Kestrel Stays</SheetTitle>
            </SheetHeader>
            <nav aria-label="Mobile" className="mt-2 flex flex-col gap-1 px-3">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  data-testid={`mobile-${item.testId}`}
                  className="flex items-center rounded-md px-3 py-2.5 text-sm font-medium text-foreground hover:bg-accent"
                  activeProps={{ className: "bg-accent" }}
                >
                  {item.label}
                  {item.to === "/approvals" ? <PendingCount /> : null}
                </Link>
              ))}
            </nav>
            <p className="mt-auto flex items-center gap-2 px-6 pb-6 text-sm text-muted-foreground">
              <Building2 className="size-4" aria-hidden="true" />
              Northwind Labs
            </p>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
