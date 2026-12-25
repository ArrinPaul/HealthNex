"use client";

import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
import { X, Send, Activity, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "./ui/button";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "sonner";
import { isEmergencyText, EMERGENCY_ADVICE } from "@/lib/emergency";

interface SymptomCheckerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onComplete: () => void;
  forceOnboarding?: boolean; // If true, hide the close button until completed
}

export default function SymptomCheckerModal({ isOpen, onClose, onComplete, forceOnboarding = false }: SymptomCheckerModalProps) {
  const { token } = useAuth();
  const saveAssessment = useMutation(api.healthAssessments.saveAssessment as any);
  
  const [messages, setMessages] = useState<{role: "user" | "assistant", content: string}[]>([
    { role: "assistant", content: "Hello! I'm the HealthNex AI Triage Assistant. To help figure out what might be wrong, could you tell me what symptoms you are experiencing right now?" }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [showEmergency, setShowEmergency] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading, result]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const newMessages = [...messages, { role: "user" as const, content: input }];
    setMessages(newMessages);
    setInput("");
    setIsLoading(true);
    if (isEmergencyText(input)) setShowEmergency(true);

    try {
      const res = await fetch("/api/ai/symptom-checker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages })
      });
      const data = await res.json();
      
      if (data.emergency) setShowEmergency(true);
      if (!res.ok) throw new Error(data.error);

      // Check if it's a JSON prediction
      try {
        const jsonMatch = data.reply.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const prediction = JSON.parse(jsonMatch[0]);
          if (prediction.prediction) {
            // No real probability exists, so none is shown; 0 is stored only because the saved record requires a number.
            const sanitizedPrediction = {
              ...prediction,
              disclaimer: prediction.disclaimer || "This is an automated educational assessment, not a clinical diagnosis. Always consult a healthcare professional."
            };
            setResult(sanitizedPrediction);
            // Save to DB
            await saveAssessment({
              token: token || "",
              predictedDisease: String(prediction.prediction).slice(0, 150),
              predictionScore: 0,
              symptomsProvided: Array.isArray(prediction.symptoms) ? prediction.symptoms.slice(0, 10) : [],
              notes: prediction.reasoning ? String(prediction.reasoning).slice(0, 500) : undefined
            });
            toast.success("Health assessment saved successfully!");
            setIsLoading(false);
            return;
          }
        }
      } catch (e) {
        // Not JSON, continue chatting
      }

      setMessages([...newMessages, { role: "assistant", content: data.reply }]);
    } catch (err: any) {
      // Do not invite a retry loop: the AI is down, so point to a doctor.
      toast.error("The AI service is not available right now.");
      setMessages([...newMessages, { role: "assistant", content: "The AI service is not available right now, so I cannot assess your symptoms. Please speak to a doctor or visit your nearest health centre. If it is an emergency, call 108 or 112." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent showCloseButton={false} className="w-full max-w-lg bg-card border-2 border-border shadow-[8px_8px_0_color-mix(in_oklab,var(--foreground)_22%,transparent)] rounded-md overflow-hidden flex flex-col gap-0 p-0 max-h-[85vh]">
        <DialogDescription className="sr-only">Describe your symptoms and the assistant suggests what to discuss with a doctor.</DialogDescription>
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-border">
          <div className="flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" />
            <DialogTitle className="text-xs font-mono font-semibold text-muted-foreground">AI Symptom Assessor</DialogTitle>
          </div>
          <button
            onClick={onClose}
            aria-label={forceOnboarding ? "Skip symptom check" : "Close"}
            title={forceOnboarding ? "Skip for now" : "Close"}
            className="p-1.5 max-md:p-3 rounded-md hover:bg-accent text-muted-foreground transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {forceOnboarding && (
          <div className="bg-warning/10 border-b border-border p-3 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <div className="text-xs text-foreground">
              <strong className="block mb-0.5">Welcome to HealthNex!</strong>
              As a new community user, please complete this brief symptom check to personalize your experience.
            </div>
          </div>
        )}

        {showEmergency && (
          <div role="alert" className="bg-destructive/10 border-b border-destructive/30 p-3 text-xs font-semibold text-destructive">
            {EMERGENCY_ADVICE}
          </div>
        )}

        {result ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-center space-y-4">
            <div className="w-12 h-12 border-2 border-success text-success rounded-full flex items-center justify-center mb-2">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-2xl">Assessment complete</h3>
            <div className="p-4 rounded-md border-2 border-border w-full text-left">
              <div className="text-xs font-mono font-semibold text-muted-foreground mb-1">Possible Condition (For Discussion with Doctor)</div>
              <div className="text-lg font-semibold text-primary">{result.prediction}</div>
              
            </div>
            {result.reasoning && (
              <p className="text-xs text-muted-foreground text-left w-full">
                {result.reasoning}
              </p>
            )}

            {/* Clinical Disclaimer */}
            <div className="p-3 border border-warning/50 rounded-md text-left text-xs text-foreground w-full space-y-1">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-warning" />
                <div>
                  <strong className="block font-semibold">Clinical Disclaimer</strong>
                  This automated assessment is provided for educational and triage guidance only. It is not a clinical diagnosis or treatment plan. Always consult a qualified medical professional for diagnosis. If you are experiencing severe symptoms or an emergency, call 108 immediately.
                </div>
              </div>
            </div>

            <Button onClick={() => { onClose(); onComplete(); }} className="w-full mt-4">
              {forceOnboarding ? "Continue to Dashboard" : "Close"}
            </Button>
          </div>
        ) : (
          <>
            <div className="flex-1 p-4 overflow-y-auto space-y-4 scrollbar-thin flex flex-col h-[400px]">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === "user" ? "ml-auto max-w-[85%]" : ""}`}>
                  <div className={`p-3 text-sm min-w-0 break-words ${
 msg.role === "assistant" ? "border-l-2 border-border pl-4 text-foreground" : "rounded-md border border-border bg-card text-foreground"
                  }`}>
                    {msg.content}
                  </div>
                </div>
              ))}
              {isLoading && (
                <div className="flex">
                  <div className="p-3 border-l-2 border-border pl-4 flex gap-1.5 items-center">
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/70 " style={{ animationDelay: '0ms', animationDuration: '1s' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/70 " style={{ animationDelay: '200ms', animationDuration: '1s' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-primary/70 " style={{ animationDelay: '400ms', animationDuration: '1s' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSubmit} className="p-4 border-t-2 border-border flex gap-2">
              <input 
                type="text" 
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Type your response..."
                className="flex-1 bg-card border border-border px-4 min-h-11 rounded-md text-base md:text-sm focus:outline-none focus:ring-2 focus:ring-ring text-foreground placeholder:text-muted-foreground"
              />
              <Button type="submit" disabled={!input.trim() || isLoading} className="h-11 w-11 shrink-0 flex items-center justify-center p-0">
                <Send className="w-4 h-4" />
              </Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
