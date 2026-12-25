import { useState } from "react";
import { pageHref } from "@/config/site";
import { logOut } from "@/features/auth/auth";

/** Ends the session and goes back to the log-in page. */
export function LogOutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setBusy(true);
        void logOut().then(() =>
          window.location.assign(pageHref("auth", { from: "dashboard", query: "?mode=login" })),
        );
      }}
      className="inline-flex h-10 items-center rounded-lg px-4 text-[0.875rem] font-medium text-muted transition-colors hover:bg-surface hover:text-ink disabled:opacity-60"
    >
      {busy ? "Logging out…" : "Log out"}
    </button>
  );
}
