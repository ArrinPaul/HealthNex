"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from '@/contexts/AuthContext';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { friendlyError } from "@/lib/friendlyError";
import { toast } from "sonner";
import { Check, X, Loader2, User, FileText } from "lucide-react";
import { useState } from "react";

export default function VerificationQueue() {
  const { user: currentUser, token } = useAuth();
  // Use specialized query for pending verifications
  const pendingUsers = useQuery(api.users.getPendingVerifications, token ? { token } : "skip");
  const verifyUser = useMutation(api.users.verifyUser);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [viewingDocId, setViewingDocId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<{ id: string; kind: 'approve' | 'reject' } | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const handleViewCredential = async (targetUserId: string, userName: string) => {
    if (!token) return;
    setViewingDocId(targetUserId);
    try {
      const res = await fetch(`/api/admin/users/${targetUserId}/credential?stream=true`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        if (errorJson.isLegacy) {
          toast.info(`Older registration: ${userName}`, {
            description: `Only the file name was recorded (${errorJson.fileName}). The document itself was not stored.`
          });
          return;
        }
        if (res.status === 404 && /No document/i.test(String(errorJson.error))) {
          toast.info('No document was uploaded with this request');
          return;
        }
        throw new Error(errorJson.error || 'Failed to retrieve credential document');
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        if (data.isLegacy) {
          toast.info(`Older registration: ${userName}`, {
            description: `Only the file name was recorded (${data.fileName}). The document itself was not stored.`
          });
          return;
        }
      }

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      window.open(objectUrl, '_blank', 'noopener,noreferrer');
      toast.success("Credential Opened", {
        description: `Verified document opened in secure viewer.`
      });
    } catch (err: any) {
      toast.error("Credential Retrieval Failed", {
        description: err.message || "Failed to stream credential document"
      });
    } finally {
      setViewingDocId(null);
    }
  };

  if (!currentUser) return null;

  if (pendingUsers === undefined) {
    return <div className="p-12 text-center flex flex-col items-center">
      <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary mb-2" />
      <p className="text-sm text-muted-foreground">Fetching pending requests...</p>
    </div>;
  }

  const handleApprove = async (userId: string) => {
    if (!token) {
      toast.error("Auth Error", { description: "Session token missing." });
      return;
    }
    setLoadingId(userId);
    try {
      await (verifyUser as any)({
        token,
        targetUserId: userId,
        status: "verified",
      });
      toast.success("Request approved", { description: "The user now has the role they asked for." });
    } catch (error: any) {
      console.error("Verification failed:", error);
      toast.error("Could not approve", { description: friendlyError(error, 'Please try again.') });
    } finally {
      setLoadingId(null);
      setConfirming(null);
    }
  };

  const handleReject = async (userId: string) => {
    if (!token) {
      toast.error("Auth Error", { description: "Session token missing." });
      return;
    }
    setLoadingId(userId);
    try {
      await (verifyUser as any)({
        token,
        targetUserId: userId,
        status: "rejected",
        ...(rejectReason.trim() ? { adminNotes: rejectReason.trim() } : {}),
      });
      toast.info("Request rejected");
    } catch (error: any) {
      console.error("Rejection failed:", error);
      toast.error("Could not reject", { description: friendlyError(error, 'Please try again.') });
    } finally {
      setLoadingId(null);
      setConfirming(null);
      setRejectReason('');
    }
  };

  if (pendingUsers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-12 bg-secondary/30 border border-dashed border-border rounded-2xl">
         <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center mb-4">
            <Check className="w-6 h-6 text-muted-foreground" />
         </div>
         <h3 className="text-sm font-semibold">Queue Clear</h3>
         <p className="text-xs text-muted-foreground mt-1">No pending verification requests at this time.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
         <h2 className="text-lg font-semibold">Pending Verifications</h2>
         <span className="text-xs bg-amber-500/10 text-amber-600 px-2 py-0.5 rounded-full font-medium">{pendingUsers.length}</span>
      </div>

      <div className="grid gap-4">
        {pendingUsers.map((u: any) => (
          <div key={u._id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-xl bg-card border border-border hover:border-primary/40 transition-colors">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                <User className="w-6 h-6" />
              </div>
              <div>
                <h4 className="font-semibold">{u.name}</h4>
                <p className="text-sm text-muted-foreground">{u.email}</p>
                <span className="text-xs text-amber-600 mt-1 inline-block">
                  Requesting: {u.requestedRole.replace('-', ' ')}
                </span>
              </div>
            </div>

            {confirming && confirming.id === u._id ? (
              <div className="space-y-2" role="group" aria-label="Confirm">
                <p className="text-sm font-medium">{confirming.kind === 'approve' ? `Approve ${u.name} as health worker?` : `Reject ${u.name}'s request?`}</p>
                {confirming.kind === 'reject' && (
                  <Input aria-label="Reason (optional)" placeholder="Reason (optional, shown to the user)" maxLength={200} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="h-11" />
                )}
                <div className="flex gap-2">
                  <Button size="sm" className="min-h-11" disabled={loadingId === u._id} onClick={() => (confirming!.kind === 'approve' ? handleApprove(u._id) : handleReject(u._id))}>Confirm</Button>
                  <Button size="sm" variant="outline" className="min-h-11" onClick={() => { setConfirming(null); setRejectReason(''); }}>Cancel</Button>
                </div>
              </div>
            ) : (
            <div className="flex flex-wrap items-center gap-2">
               <Button
                  variant="outline"
                  size="sm"
                  disabled={viewingDocId === u._id}
                  onClick={() => handleViewCredential(u._id, u.name)}
                  className="text-xs flex items-center gap-1 min-h-11"
               >
                  {viewingDocId === u._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                  View document
               </Button>
               <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-rose-500 min-h-11" onClick={() => setConfirming({ id: u._id, kind: 'reject' })}>
                  <X className="w-4 h-4 mr-1" />
                  Reject
               </Button>
               <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 min-h-11" onClick={() => setConfirming({ id: u._id, kind: 'approve' })}>
                  <Check className="w-4 h-4 mr-1" />
                  Approve
               </Button>
            </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
