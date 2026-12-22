import { Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { resetDemoData } from "@/lib/store";

import { LogoMark } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-secondary/50">
      <div className="container-page flex flex-col gap-6 py-10 pb-24 text-sm md:pr-28 md:pb-10 text-muted-foreground md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-7" />
          <span>Kestrel Stays · Corporate accommodation for Northwind Labs</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
          <Link to="/help" className="hover:text-foreground" data-testid="footer-help">
            Help center
          </Link>
          <Link to="/policy" className="hover:text-foreground" data-testid="footer-policy">
            Travel policy
          </Link>
          <button
            type="button"
            className="cursor-pointer underline-offset-4 hover:text-foreground hover:underline"
            data-testid="reset-demo-data"
            onClick={() => {
              resetDemoData();
              toast.success("Demo data reset", {
                description: "Bookings, approvals and policy are back to their starting state.",
              });
            }}
          >
            Reset demo data
          </button>
        </div>
      </div>
    </footer>
  );
}
