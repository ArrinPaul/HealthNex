"use client";

import { useState } from "react";
import ProtectedRoute from "@/components/layout/ProtectedRoute";
import SymptomCheckerModal from "@/components/SymptomCheckerModal";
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
      <div className="space-y-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Symptom checker</h1>
            <p className="text-sm text-muted-foreground mt-1 max-w-2xl">Answer a few questions to see which conditions your symptoms may match, and when to see a doctor.</p>
          </div>
        </header>
        <Button size="lg" onClick={() => setIsModalOpen(true)}><Stethoscope className="w-5 h-5" /> Start a check</Button>

        <p className="text-base border-l-4 border-destructive pl-4 py-1 max-w-2xl">
          <strong className="font-semibold">Feeling very unwell? Call 108 now.</strong> <span className="text-muted-foreground">This check is general guidance, not a diagnosis.</span>
        </p>

        <section>
          <h2 className="text-base font-semibold pb-2 border-b">Your past checks</h2>
          {assessments === undefined ? (
            <p className="text-sm text-muted-foreground py-6">Loading…</p>
          ) : assessments.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6">You have not done a check yet.</p>
          ) : (
            <ul className="divide-y">
              {assessments.map((record: any) => (
                <li key={record._id} className="py-3">
                  <p className="font-medium">{record.predictedDisease} <span className="font-normal text-sm text-muted-foreground tabular-nums">· {record.predictionScore}% match</span></p>
                  <p className="text-sm text-muted-foreground">Symptoms: {record.symptomsProvided.join(', ') || 'none listed'}</p>
                  {record.notes && <p className="text-sm text-muted-foreground">Note: {record.notes}</p>}
                  <p className="text-sm text-muted-foreground tabular-nums">{new Date(record.timestamp).toLocaleString()}</p>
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
