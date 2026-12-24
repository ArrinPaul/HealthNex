"use client";

import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Droplet, AlertCircle, ChevronRight } from 'lucide-react';
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from '@/contexts/AuthContext';

import Link from 'next/link';

export default function ReportsList({ personalOnly = false }: { personalOnly?: boolean }) {
  const { t } = useTranslation();
  const { user, token } = useAuth();
  const allReports = useQuery(api.communityReports.getReports, token ? { token } : {});
  
  const reports = personalOnly && user 
    ? allReports?.filter((r: any) => r.isMine)
    : allReports;

  return (
    <Card className="backdrop-blur-xl bg-card/60 border border-[var(--border-soft)]">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-7">
        <CardTitle className="text-xl font-semibold tracking-tight">{personalOnly ? 'My Submissions' : 'Global Intelligence Feed'}</CardTitle>
        <Badge variant="outline" className="px-4 py-1.5 rounded-full border-primary/30 text-primary font-mono text-sm">
          {reports?.length ?? 0} {personalOnly ? 'Contributions' : 'Reports Found'}
        </Badge>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {reports?.map((report: any) => (
            <Link key={report._id} href={`/community-reports/${report._id}`} className="block min-w-0">
              <Card className="backdrop-blur-xl bg-[var(--surface-1)]/70 border border-[var(--border-soft)] hover:border-primary/40 transition-all cursor-pointer group mb-4">
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    <div className={`p-3 rounded-lg transition-colors ${
 report.category === 'water' ? 'bg-sky-500/15 group-hover:bg-sky-500/25' : 'bg-amber-500/15 group-hover:bg-amber-500/25'
 }`}>
                      {report.category === 'water' ? (
                        <Droplet className="w-6 h-6 text-sky-400" />
                      ) : (
                        <AlertCircle className="w-6 h-6 text-amber-400" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <div className="min-w-0">
                          <h3 className="font-semibold group-hover:text-primary transition-colors">
                            {report.category === 'water' ? t('unsafeWaterSource') : t('healthIssue')}
                          </h3>
                          <p className="text-sm text-muted-foreground mt-1 break-words">
                            Reported • {report.location?.address}
                          </p>
                        </div>
                        <Badge
                          variant={
                            report.status === 'investigating' ? 'destructive' :
                            report.status === 'resolved' ? 'default' :
                            'secondary'
                          }
                        >
                          {({ open: 'Open', investigating: 'Investigating', resolved: 'Resolved' } as Record<string, string>)[report.status] ?? report.status}
                        </Badge>
                      </div>

                      <p className="text-muted-foreground mb-3 line-clamp-2 break-words">{report.description}</p>

                      <div className="flex items-center justify-between">
                         <div className="text-xs font-semibold text-muted-foreground">
                           {new Date(report.createdAt).toLocaleDateString()}
                         </div>
                         <div className="flex items-center gap-1 text-xs font-semibold text-primary opacity-0 group-hover:opacity-100 transition-opacity">
                            View Payload <ChevronRight className="w-3 h-3" />
                         </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
          {reports?.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No reports found in your community.
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
