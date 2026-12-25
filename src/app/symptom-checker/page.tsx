"use client";

import { useState } from "react";
import ProtectedRoute from "@/components/layout/ProtectedRoute";
import SymptomCheckerModal from "@/components/SymptomCheckerModal";
import { PageHeader } from "@/components/ui/page-header";
import { Button } from "@/components/ui/button";
import { Stethoscope } from "lucide-react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from "@/contexts/AuthContext";

export default function SymptomCheckerPage() {
  const { user, token } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Use query directly because we can't use our hook properly due to the `any` workaround.
  // Wait, I can just use getAssessmentStatus or similar.
  const assessments = useQuery(
    api.healthAssessments.getUserAssessments as any,
    token ? { token } : "skip"
  );

  return (
    <ProtectedRoute allowedRoles={["admin", "health-worker", "public-user"]}>
      <div className="space-y-8">
        <PageHeader
          eyebrow="Symptom checker"
          title="Check your symptoms"
          description="Answer a few questions to see which conditions your symptoms may match, and when to see a doctor."
          actions={<Button size="lg" onClick={() => setIsModalOpen(true)}><Stethoscope className="w-5 h-5" /> Start a check</Button>}
        />

        <p className="text-base border-l-4 border-destructive pl-4 py-1 max-w-2xl">
          <strong className="font-semibold">Feeling very unwell? Call 108 now.</strong> <span className="text-muted-foreground">This check is general guidance, not a diagnosis.</span>
        </p>

        <section aria-labelledby="past-heading" className="sheet dark:!shadow-[8px_8px_0_color-mix(in_oklab,var(--foreground)_22%,transparent)] bg-card rounded-md">
          <h2 id="past-heading" className="font-mono text-xs font-semibold text-muted-foreground border-b-2 border-border px-6 py-3">Your past checks</h2>
          {assessments === undefined ? (
            <p className="text-sm text-muted-foreground p-6">Loading…</p>
          ) : assessments.length === 0 ? (
            <p className="text-sm text-muted-foreground p-6">You have not done a check yet.</p>
          ) : (
            <ul className="divide-y divide-dashed divide-border px-6">
              {assessments.map((record: any) => (
                <li key={record._id} className="py-4 space-y-1 min-w-0">
                  <p className="text-base font-medium break-words">{record.predictedDisease}</p>
                  <p className="text-sm text-muted-foreground break-words">Symptoms: {record.symptomsProvided.join(', ') || 'none listed'}</p>
                  {record.notes && <p className="text-sm text-muted-foreground break-words">Note: {record.notes}</p>}
                  <p className="text-xs font-mono text-muted-foreground tabular-nums">{new Date(record.timestamp).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

        <SymptomCheckerModal 
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onComplete={() => setIsModalOpen(false)}
        />
    </ProtectedRoute>
  );
}
