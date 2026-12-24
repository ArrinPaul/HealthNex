"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { ShieldAlert, X } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { pickAlert, readDismissed, writeDismissed } from "@/lib/hudAlert";

export default function GlobalHUDAlert() {
  const alerts = useQuery(api.alerts.getActiveAlerts);
  const [dismissed, setDismissed] = useState<string[]>([]);
  const [expanded, setExpanded] = useState(false);

  // sessionStorage is not available during server render, so read it after mount.
  useEffect(() => setDismissed(readDismissed()), []);

  const picked = pickAlert(alerts as any, dismissed);
  if (!picked) return null;
  const { alert, more } = picked;
  const urgent = alert.severity === "critical" || alert.severity === "high";

  const dismiss = () => {
    const next = [...dismissed, alert._id];
    setDismissed(next);
    setExpanded(false);
    writeDismissed(next);
  };

  return (
    <div
      role={urgent ? "alert" : undefined}
      aria-live={urgent ? undefined : "polite"}
      className={`mb-6 flex items-start gap-3 rounded-xl border p-4 text-white ${
        alert.severity === "critical" ? "bg-rose-700 border-rose-500" : alert.severity === "high" ? "bg-orange-700 border-orange-500" : "bg-primary border-primary/40"
      }`}
    >
      <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-semibold break-words">{alert.title}</p>
        <p className={`text-sm break-words ${expanded ? "" : "line-clamp-2"}`}>{alert.message}</p>
        <div className="flex flex-wrap items-center gap-3 text-sm">
          {alert.message.length > 120 && (
            <Button variant="link" className="h-auto p-0 text-white underline" aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
              {expanded ? "Show less" : "Show full message"}
            </Button>
          )}
          {more > 0 && <span>+{more} more</span>}
        </div>
      </div>
      <button type="button" onClick={dismiss} aria-label="Dismiss alert" className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10">
        <X className="size-5" />
      </button>
    </div>
  );
}
