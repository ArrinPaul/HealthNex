"use client";

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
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
      <div className="max-w-4xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Feed
        </Button>

        <PageHeader
          eyebrow={`Reference ${report._id.slice(-8).toUpperCase()}`}
          title={report.category === 'water' ? 'Unsafe Water Source' : 'Health Report'}
          actions={<Badge variant={report.status === 'resolved' ? 'default' : 'secondary'} className="h-9 px-4 rounded-sm text-xs font-mono font-semibold">{report.status}</Badge>}
        />

        <div className="grid md:grid-cols-2 gap-8 items-start">
          <div className="min-w-0 space-y-6">
            <section className="sheet dark:!shadow-[8px_8px_0_color-mix(in_oklab,var(--foreground)_22%,transparent)]">
              <p className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground border-b-2 border-border px-5 py-3"><Info className="w-4 h-4" /> Description</p>
              <p className="px-5 py-4 text-base leading-relaxed break-words">{report.description}</p>
              <dl className="divide-y divide-dashed divide-border border-t border-border">
                <div className="px-5 py-3">
                  <dt className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground"><MapPin className="w-4 h-4" /> Location</dt>
                  <dd className="text-sm break-words mt-1">{report.location.address}</dd>
                </div>
                <div className="px-5 py-3">
                  <dt className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground"><Calendar className="w-4 h-4" /> Submitted</dt>
                  <dd className="text-sm font-mono tabular-nums mt-1">{format(report.createdAt, 'MMM d, p')}</dd>
                </div>
              </dl>
            </section>
                   {/* Attached Evidence Section */}
                   {report.hasAttachment && (
                     <div className="space-y-3">
                       <div className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground ">
                         <ImageIcon className="w-4 h-4" /> Photographic Evidence
                       </div>

                       {attachmentLoading && (
                         <div className="p-6 border rounded-md bg-surface-2/30 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                           <Loader2 className="w-4 h-4 animate-spin" /> Retrieving verified attachment...
                         </div>
                       )}

                       {attachmentError && (
                         <div className="p-4 border border-warning/40 rounded-md bg-warning/10 flex items-center gap-3 text-xs text-warning">
                           <Lock className="w-4 h-4 shrink-0" />
                           <span>{attachmentError}</span>
                         </div>
                       )}

                       {attachmentBlobUrl && (
                         <div className="border rounded-md overflow-hidden bg-card/40 space-y-3 p-3">
                           <img
                             src={attachmentBlobUrl}
                             alt="Report Evidence"
                             className="w-full max-h-80 object-cover rounded-md"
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

          <div className="space-y-6">
            <section className="border border-border bg-card">
              <h4 className="text-xs font-mono font-semibold text-muted-foreground border-b-2 border-border px-5 py-3">Report Details</h4>
              <dl className="divide-y divide-dashed divide-border">
                <div className="flex justify-between items-center px-5 py-3"><dt className="text-sm text-muted-foreground">Severity Level</dt><dd className="font-mono font-semibold text-sm tabular-nums">{report.severity} / 5</dd></div>
                <div className="flex justify-between items-center px-5 py-3"><dt className="text-sm text-muted-foreground">Verification Support</dt><dd className="font-mono text-sm font-semibold tabular-nums">{report.upvotes} Consensus</dd></div>
                <div className="flex justify-between items-center px-5 py-3"><dt className="text-sm text-muted-foreground">Has Attachment</dt><dd className="font-mono text-xs font-semibold">{report.hasAttachment ? 'Yes (Photo)' : 'None'}</dd></div>
                <div className="flex justify-between items-center px-5 py-3"><dt className="text-sm text-muted-foreground">Encryption Mode</dt><dd className="font-mono text-xs font-semibold text-success">Active</dd></div>
              </dl>
            </section>
                   {(isStaff || canDelete) && (
                     <div className="border border-border bg-card p-5 space-y-4">
                       <h4 className="text-xs font-mono font-semibold text-muted-foreground border-b-2 border-border pb-2">Manage report</h4>
                       {isStaff && (
                         <div className="space-y-2">
                           <label id="report-status-label" className="text-xs font-mono font-semibold text-muted-foreground">Status</label>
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

        <p className="pt-4 border-t border-dashed border-border text-center text-xs font-mono text-muted-foreground">Verified Community Health Report — For District Health Authority Use</p>
      </div>
    </ProtectedRoute>
  );
}
