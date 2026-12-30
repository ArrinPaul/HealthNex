"use client";

import { useQuery, useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { friendlyError } from "@/lib/friendlyError";
import { format } from "date-fns";
import { 
  Shield, User as UserIcon, Activity, Globe, Loader2, 
  Search, Users, UserCheck, AlertTriangle, Key, Calendar, Mail,
  CheckCircle, ArrowUpRight, BarChart3, Fingerprint, Lock, FileText
} from "lucide-react";
import { useState } from "react";
import { ROLE_HIERARCHY, ROLES } from "../../../convex/roles";
import type { UserRole } from "../../../convex/roles";
import { motion, AnimatePresence } from "framer-motion";

export default function UserManagement() {
  const { user: currentUser, token } = useAuth();
  const users = useQuery(api.users.getAllUsers, token ? { token } : "skip");
  const updateUserRole = useMutation(api.users.updateUserRole);
  const verifyUser = useMutation(api.users.verifyUser);
  const setUserActive = useMutation(api.users.setUserActive);
  
  // UI states
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [viewingDocId, setViewingDocId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  // Inline confirmation: which user and which action is waiting for Confirm / Cancel.
  const [confirming, setConfirming] = useState<{ id: string; kind: 'approve' | 'reject' | 'disable' | 'enable' } | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  if (!currentUser) return null;

  if (currentUser.role !== ROLES.ADMIN) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border border-border/60 rounded-2xl bg-secondary/20">
        <Shield className="w-10 h-10 text-muted-foreground mb-3" />
        <h3 className="text-base font-semibold text-foreground">Access Restricted</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Administrator privileges are required to view and manage network personnel.
        </p>
      </div>
    );
  }

  if (users === undefined) {
    return (
      <div className="flex flex-col items-center justify-center p-24">
        <Loader2 className="w-10 h-10 animate-spin text-primary mb-4" />
        <p className="text-sm text-muted-foreground">Loading users…</p>
      </div>
    );
  }

  const handleRoleChange = async (targetUserId: string, newRole: string) => {
    if (!token) {
      toast.error("Auth Error", { description: "Your session token is missing. Please re-login." });
      return;
    }

    setLoadingId(targetUserId);
    
    try {
      await (updateUserRole as any)({
        token,
        targetUserId: targetUserId,
        newRole
      });
      toast.success("Role updated");
    } catch (error: any) {
      console.error("Role update failed:", error);
      toast.error("Update Failed", { description: friendlyError(error, "Failed to update user role.") });
    } finally {
      setLoadingId(null);
    }
  };

  const handleVerifyStatus = async (targetUserId: string, status: 'verified' | 'rejected', adminNotes?: string) => {
    if (!token) return;
    setLoadingId(targetUserId);
    try {
      await (verifyUser as any)({
        token,
        targetUserId,
        status,
        ...(adminNotes ? { adminNotes } : {}),
      });
      toast.success(status === 'verified' ? 'Request approved' : 'Request rejected');
    } catch (err: any) {
      toast.error('Could not update the request', { description: friendlyError(err, 'Please try again.') });
    } finally {
      setLoadingId(null);
      setConfirming(null);
      setRejectReason("");
    }
  };

  const handleSetActive = async (targetUserId: string, active: boolean) => {
    if (!token) return;
    setLoadingId(targetUserId);
    try {
      await (setUserActive as any)({ token, targetUserId, active });
      toast.success(active ? 'Account enabled' : 'Account disabled');
    } catch (err: any) {
      toast.error(active ? 'Could not enable the account' : 'Could not disable the account', { description: friendlyError(err, 'Please try again.') });
    } finally {
      setLoadingId(null);
      setConfirming(null);
    }
  };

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
        if (data.url) {
          window.open(data.url, '_blank', 'noopener,noreferrer');
          return;
        }
        throw new Error(data.error || 'Failed to retrieve credential document');
      }

      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      toast.error('Document Retrieval Failed', { description: err.message });
    } finally {
      setViewingDocId(null);
    }
  };

  const getAvailableRoles = (targetUser: any) => {
    // Admin is the top tier — an admin can reassign anyone, including other admins.
    if (currentUser.role === ROLES.ADMIN) {
      return Object.values(ROLES);
    }

    const currentUserLevel = ROLE_HIERARCHY[currentUser.role as UserRole] || 0;

    return Object.entries(ROLE_HIERARCHY)
      .filter(([, level]) => level < currentUserLevel)
      .map(([role]) => role);
  };

  const getRoleIcon = (role: string) => {
    switch(role) {
      case ROLES.ADMIN: return <Shield className="w-4 h-4 text-foreground" />;
      case ROLES.HEALTH_WORKER: return <Activity className="w-4 h-4 text-emerald-500" />;
      case ROLES.PUBLIC_USER: return <UserIcon className="w-4 h-4 text-sky-400" />;
      default: return <Globe className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getRoleBadgeStyle = (role: string) => {
    switch(role) {
      case ROLES.ADMIN: return 'bg-secondary text-foreground border-border';
      case ROLES.HEALTH_WORKER: return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case ROLES.PUBLIC_USER: return 'bg-sky-500/10 text-sky-400 border-sky-500/30';
      default: return 'bg-secondary text-muted-foreground border-border/80';
    }
  };

  // Metric aggregates
  const totalUsers = users.length;
  const adminCount = users.filter((u: any) => u.role === ROLES.ADMIN).length;
  const workerCount = users.filter((u: any) => u.role === ROLES.HEALTH_WORKER).length;
  const communityCount = users.filter((u: any) => u.role === ROLES.PUBLIC_USER).length;
  // Same rule as the Verification tab: only requests still waiting (not rejected or approved).
  const isPendingRequest = (u: any): boolean => !!u.requestedRole && u.requestedRole !== u.role && u.verificationStatus === 'pending';
  const pendingRequests = users.filter(isPendingRequest).length;

  const adminPercent = totalUsers ? (adminCount / totalUsers) * 100 : 0;
  const workerPercent = totalUsers ? (workerCount / totalUsers) * 100 : 0;
  const communityPercent = totalUsers ? (communityCount / totalUsers) * 100 : 0;

  // Filtered list
  const filteredUsers = users.filter((u: any) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchesRole = roleFilter === "all" || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-6 text-left relative">
      {pendingRequests > 0 && (
        <div className="border-2 border-border bg-card px-4 py-3 text-sm">
          <strong className="font-semibold">{pendingRequests}</strong> {pendingRequests === 1 ? 'person has' : 'people have'} asked to become a health worker. Check their documents in the Verification tab.
        </div>
      )}

      <dl className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-dashed divide-border border-y-2 border-border">
        {[['Registered users', totalUsers], ['Administrators', adminCount], ['Health workers', workerCount], ['Community members', communityCount]].map(([label, n]) => (
          <div key={label as string} className="py-4 px-4">
            <dt className="text-xs font-mono font-semibold text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-mono font-semibold tabular-nums mt-1">{n}</dd>
          </div>
        ))}
      </dl>

      <section className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by role">
            {([['all', 'All', totalUsers], [ROLES.ADMIN, 'Admins', adminCount], [ROLES.HEALTH_WORKER, 'Health workers', workerCount], [ROLES.PUBLIC_USER, 'Community', communityCount]] as const).map(([val, label, n]) => (
              <Button key={val} size="sm" variant={roleFilter === val ? 'default' : 'outline'} aria-pressed={roleFilter === val} onClick={() => setRoleFilter(val as any)}>
                {label} <span className="tabular-nums opacity-80">{n}</span>
              </Button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input aria-label="Search users" placeholder="Search by name or email" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 h-10" />
          </div>
        </div>

        <ul className="divide-y divide-dashed divide-border border-y-2 border-border">
          {filteredUsers.map((u: any) => {
            const availableRoles = getAvailableRoles(u);
            const canEdit = availableRoles.length > 0 && u._id !== currentUser.id;
            const hasPendingRequest = isPendingRequest(u);
            return (
              <li key={u._id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <p className="font-medium">{u.name} <span className="font-normal text-sm text-muted-foreground capitalize">· {u.role.replace('-', ' ')}</span>{u.isActive === false && <span className="ml-2 text-xs font-mono font-semibold text-destructive">Disabled</span>}</p>
                  <p className="text-xs font-mono text-muted-foreground break-all">{u.email} · joined {format(u.createdAt, 'd MMM yyyy')}</p>
                  {hasPendingRequest && <p className="text-sm">Asked to become {u.requestedRole.replace('-', ' ')}</p>}
                  {(hasPendingRequest || u.verificationStatus === 'pending') && (
                    confirming && confirming.id === u._id && (confirming.kind === 'approve' || confirming.kind === 'reject') ? (
                      <div className="space-y-2 pt-2 mt-1 border-t border-dashed border-border" role="group" aria-label="Confirm">
                        <p className="text-sm font-medium">{confirming.kind === 'approve' ? `Approve ${u.name} as health worker?` : `Reject ${u.name}'s request?`}</p>
                        {confirming.kind === 'reject' && (
                          <Input aria-label="Reason (optional)" placeholder="Reason (optional)" title="The reason is shown to the user" maxLength={200} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="h-11 max-w-sm" />
                        )}
                        <div className="flex gap-2">
                          <Button size="sm" className="min-h-11" disabled={loadingId === u._id} onClick={() => handleVerifyStatus(u._id, confirming!.kind === 'approve' ? 'verified' : 'rejected', confirming!.kind === 'reject' ? rejectReason : undefined)}>Confirm</Button>
                          <Button size="sm" variant="outline" className="min-h-11" onClick={() => { setConfirming(null); setRejectReason(""); }}>Cancel</Button>
                        </div>
                      </div>
                    ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <Button variant="outline" size="sm" className="min-h-11" onClick={() => handleViewCredential(u._id, u.name)} disabled={viewingDocId === u._id}>
                        {viewingDocId === u._id ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />} View document
                      </Button>
                      <Button size="sm" className="min-h-11" onClick={() => setConfirming({ id: u._id, kind: 'approve' })} disabled={loadingId === u._id}><CheckCircle className="w-4 h-4" /> Approve</Button>
                      <Button variant="outline" size="sm" className="text-destructive min-h-11" onClick={() => setConfirming({ id: u._id, kind: 'reject' })} disabled={loadingId === u._id}>Reject</Button>
                    </div>
                    )
                  )}
                </div>
                <div className="shrink-0 flex flex-wrap items-center gap-2">
                  {u._id !== currentUser.id && (
                    confirming && confirming.id === u._id && (confirming.kind === 'disable' || confirming.kind === 'enable') ? (
                      <span className="flex items-center gap-2" role="group" aria-label="Confirm">
                        <span className="text-sm">{confirming.kind === 'disable' ? `Disable ${u.name}?` : `Enable ${u.name}?`}</span>
                        <Button size="sm" className="min-h-11" disabled={loadingId === u._id} onClick={() => handleSetActive(u._id, confirming!.kind === 'enable')}>Confirm</Button>
                        <Button size="sm" variant="outline" className="min-h-11" onClick={() => setConfirming(null)}>Cancel</Button>
                      </span>
                    ) : (
                      <Button size="sm" variant="outline" className="min-h-11" disabled={loadingId === u._id} onClick={() => setConfirming({ id: u._id, kind: u.isActive === false ? 'enable' : 'disable' })}>
                        {u.isActive === false ? 'Enable account' : 'Disable account'}
                      </Button>
                    )
                  )}
                  {canEdit ? (
                    <>
                      <label htmlFor={`role-${u._id}`} className="text-xs font-mono font-semibold text-muted-foreground">Role</label>
                      <select
                        id={`role-${u._id}`}
                        disabled={loadingId === u._id}
                        value={u.role}
                        onChange={(e) => handleRoleChange(u._id, e.target.value)}
                        className="h-11 border-2 border-border bg-background px-3 text-sm font-mono capitalize"
                      >
                        <option value={u.role} disabled>{u.role.replace('-', ' ')}</option>
                        {availableRoles.map(r => <option key={r} value={r}>{r.replace('-', ' ')}</option>)}
                      </select>
                      {loadingId === u._id && <Loader2 className="w-4 h-4 animate-spin" />}
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">{u._id === currentUser.id ? 'This is you' : 'Role cannot be changed'}</span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        {filteredUsers.length === 0 && <p className="py-10 text-sm text-muted-foreground">No users match your search.</p>}
      </section>
    </div>
  );
}
