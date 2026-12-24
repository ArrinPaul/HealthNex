"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Droplet, AlertCircle, ArrowLeft, MapPin, Calendar, Info, Image as ImageIcon, Download, Lock, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { ensureOnline } from '@/lib/offline';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ROLES } from '../../../../convex/roles';

export default function CommunityReportDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { token, user } = useAuth();
  // A malformed id would fail Convex's validator and crash the page; treat it as not found.
  const idOk = typeof params.id === 'string' && /^[a-z0-9]{20,40}$/.test(params.id);
  const report = useQuery(api.communityReports.getReportById, idOk ? { reportId: params.id as any, ...(token ? { token } : {}) } : 'skip');

  const updateStatus = useMutation(api.communityReports.updateReportStatus as any);
  const deleteReport = useMutation(api.communityReports.deleteReport as any);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [busy, setBusy] = useState(false);

  const [attachmentBlobUrl, setAttachmentBlobUrl] = useState<string | null>(null);
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    if (report?.hasAttachment && token) {
      setAttachmentLoading(true);
      setAttachmentError(null);

      fetch(`/api/community-reports/${params.id}/attachment`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })
        .then(async (res) => {
          if (!active) return;
          if (res.status === 403) {
            setAttachmentError('Access restricted to report author and health authorities.');
            setAttachmentLoading(false);
            return;
          }
          if (res.status === 404) {
            setAttachmentError('Attachment is unavailable or has been removed.');
            setAttachmentLoading(false);
            return;
          }
          if (!res.ok) {
            setAttachmentError('Could not load attachment file.');
            setAttachmentLoading(false);
            return;
          }
          const blob = await res.blob();
          if (!active) return;
          createdUrl = URL.createObjectURL(blob);
          setAttachmentBlobUrl(createdUrl);
          setAttachmentLoading(false);
        })
        .catch((err) => {
          if (!active) return;
          console.warn('Failed to load attachment:', err);
          setAttachmentError('Failed to load attachment.');
          setAttachmentLoading(false);
        });
    }

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [report?.hasAttachment, params.id, token]);

  if (idOk && report === undefined) {
    return <div className="p-12 text-center text-muted-foreground">Loading report details...</div>;
  }

  if (!idOk || !report) {
    return (
      <div className="p-12 text-center space-y-4">
        <h2 className="text-2xl font-semibold">This report could not be found</h2>
        <Button onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  const isStaff = user?.role === ROLES.ADMIN || user?.role === ROLES.HEALTH_WORKER;
  const canDelete = user?.role === ROLES.ADMIN || (report as any).isMine === true;

  const changeStatus = async (status: string) => {
    if (!ensureOnline()) return;
    setBusy(true);
    try {
      await updateStatus({ token, reportId: report._id, status });
      toast.success('Status updated');
    } catch {
      toast.error('Could not update the status. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const removeReport = async () => {
    if (!ensureOnline()) return;
    setBusy(true);
    try {
      await deleteReport({ token, reportId: report._id });
      toast.success('Report deleted');
      router.push('/community-reports');
    } catch {
      toast.error('Could not delete the report. Please try again.');
      setBusy(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="max-w-4xl mx-auto space-y-8">
        <Button variant="ghost" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Feed
        </Button>

        <Card className="backdrop-blur-xl bg-card/60 border border-[var(--border-soft)] shadow-2xl overflow-hidden">
          <CardHeader className="bg-primary/5 border-b border-[var(--border-soft)] p-8 md:p-12">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex min-w-0 items-center gap-6">
                 <div className={`shrink-0 p-5 rounded-2xl ${report.category === 'water' ? 'bg-sky-500/20 text-sky-400' : 'bg-amber-500/20 text-amber-400'}`}>
                    {report.category === 'water' ? <Droplet className="w-10 h-10" /> : <AlertCircle className="w-10 h-10" />}
                 </div>
                 <div className="min-w-0">
                    <h1 className="text-2xl md:text-3xl font-semibold tracking-tight">{report.category === 'water' ? 'Unsafe Water Source' : 'Health Report'}</h1>
                    <p className="text-muted-foreground font-semibold text-xs mt-2">Reference: {report._id.slice(-8).toUpperCase()}</p>
                 </div>
              </div>
              <Badge variant={report.status === 'resolved' ? 'default' : 'secondary'} className="h-10 px-6 rounded-full text-sm font-semibold ">
                {report.status}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="p-8 md:p-12 space-y-12">
             <div className="grid md:grid-cols-2 gap-12">
                <div className="min-w-0 space-y-8">
                   <div className="space-y-4">
                      <div className="flex items-center gap-3 text-primary font-semibold text-xs ">
                         <Info className="w-4 h-4" /> Description
                      </div>
                      <p className="text-lg leading-relaxed break-words">{report.description}</p>
                   </div>

                   <div className="grid grid-cols-2 gap-6">
                      <div className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border-soft)]">
                         <div className="flex items-center gap-3 text-muted-foreground mb-2">
                            <MapPin className="w-4 h-4" />
                            <span className="text-xs font-semibold ">Location</span>
                         </div>
                         <p className="font-semibold text-sm break-words">{report.location.address}</p>
                      </div>
                      <div className="p-5 rounded-2xl bg-[var(--surface-2)] border border-[var(--border-soft)]">
                         <div className="flex items-center gap-3 text-muted-foreground mb-2">
                            <Calendar className="w-4 h-4" />
                            <span className="text-xs font-semibold ">Submitted</span>
                         </div>
                         <p className="font-semibold text-sm">{format(report.createdAt, 'MMM d, p')}</p>
                      </div>
                   </div>

                   {/* Attached Evidence Section */}
                   {report.hasAttachment && (
                     <div className="space-y-3">
                       <div className="flex items-center gap-2 text-primary font-semibold text-xs ">
                         <ImageIcon className="w-4 h-4" /> Photographic Evidence
                       </div>

                       {attachmentLoading && (
                         <div className="p-6 border rounded-2xl bg-surface-2/30 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                           <Loader2 className="w-4 h-4 animate-spin" /> Retrieving verified attachment...
                         </div>
                       )}

                       {attachmentError && (
                         <div className="p-4 border border-amber-500/30 rounded-2xl bg-amber-500/10 flex items-center gap-3 text-xs text-amber-600 dark:text-amber-400">
                           <Lock className="w-4 h-4 shrink-0" />
                           <span>{attachmentError}</span>
                         </div>
                       )}

                       {attachmentBlobUrl && (
                         <div className="border rounded-2xl overflow-hidden bg-card/40 space-y-3 p-3">
                           <img
                             src={attachmentBlobUrl}
                             alt="Report Evidence"
                             className="w-full max-h-80 object-cover rounded-xl"
                           />
                           <div className="flex items-center justify-between px-1">
                             <span className="text-xs text-muted-foreground font-mono truncate max-w-[200px]">
                               {report.attachmentName || 'evidence.jpg'}
                             </span>
                             <a
                               href={attachmentBlobUrl}
                               download={report.attachmentName || 'evidence.jpg'}
                               className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
                             >
                               <Download className="w-3.5 h-3.5" /> Download
                             </a>
                           </div>
                         </div>
                       )}
                     </div>
                   )}
                </div>

                <div className="space-y-8">
                   <div className="p-8 rounded-2xl bg-primary/5 border border-primary/20">
                      <h4 className="font-semibold tracking-tight text-lg mb-4">Report Details</h4>
                      <div className="space-y-4">
                         <div className="flex justify-between items-center py-3 border-b border-white/5">
                            <span className="text-sm text-muted-foreground">Severity Level</span>
                            <Badge className="bg-primary/20 text-primary border-0">{report.severity} / 5</Badge>
                         </div>
                         <div className="flex justify-between items-center py-3 border-b border-white/5">
                            <span className="text-sm text-muted-foreground">Verification Support</span>
                            <span className="text-sm font-semibold">{report.upvotes} Consensus</span>
                         </div>
                         <div className="flex justify-between items-center py-3 border-b border-white/5">
                            <span className="text-sm text-muted-foreground">Has Attachment</span>
                            <span className="text-xs font-semibold ">{report.hasAttachment ? 'Yes (Photo)' : 'None'}</span>
                         </div>
                         <div className="flex justify-between items-center py-3">
                            <span className="text-sm text-muted-foreground">Encryption Mode</span>
                            <span className="text-xs font-semibold text-emerald-500">Active</span>
                         </div>
                      </div>
                   </div>

                   {(isStaff || canDelete) && (
                     <div className="p-6 rounded-2xl border border-[var(--border-soft)] space-y-4">
                       <h4 className="font-semibold tracking-tight text-lg">Manage report</h4>
                       {isStaff && (
                         <div className="space-y-2">
                           <label id="report-status-label" className="text-sm text-muted-foreground">Status</label>
                           <Select value={report.status} onValueChange={changeStatus} disabled={busy}>
                             <SelectTrigger aria-labelledby="report-status-label" className="h-11"><SelectValue /></SelectTrigger>
                             <SelectContent>
                               <SelectItem value="open">Open</SelectItem>
                               <SelectItem value="investigating">Investigating</SelectItem>
                               <SelectItem value="resolved">Resolved</SelectItem>
                             </SelectContent>
                           </Select>
                         </div>
                       )}
                       {canDelete && (confirmingDelete ? (
                         <div role="alert" className="space-y-3">
                           <p className="text-sm">Delete this report for good? This cannot be undone.</p>
                           <div className="flex gap-2">
                             <Button variant="destructive" onClick={removeReport} disabled={busy}>Yes, delete</Button>
                             <Button variant="outline" onClick={() => setConfirmingDelete(false)} disabled={busy}>Cancel</Button>
                           </div>
                         </div>
                       ) : (
                         <Button variant="outline" className="text-destructive" onClick={() => setConfirmingDelete(true)}>Delete report</Button>
                       ))}
                     </div>
                   )}
                </div>
             </div>

             <div className="pt-10 border-t border-[var(--border-soft)] text-center">
                <p className="text-xs text-muted-foreground font-semibold ">Verified Community Health Report — For District Health Authority Use</p>
             </div>
          </CardContent>
        </Card>
      </div>
    </ProtectedRoute>
  );
}
