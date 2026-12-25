"use client";

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Search, Filter, ChevronRight, FileText } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useHealthData } from '@/services/healthDataService';
import Link from 'next/link';

export default function HealthReportsList() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const reports = useHealthData(token);

  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');

  const filteredReports = reports?.filter((report: any) => {
    const q = searchQuery.toLowerCase().trim();
    const patientMatch = !q || (report.data?.patientName || '').toLowerCase().includes(q);
    const symptomsMatch = !q || (report.notes || '').toLowerCase().includes(q);
    const locationMatch = !q || (report.location?.address || '').toLowerCase().includes(q);
    const matchesSearch = patientMatch || symptomsMatch || locationMatch;

    if (!matchesSearch) return false;
    if (severityFilter === 'all') return true;
    if (severityFilter === 'high') return report.severity > 7;
    if (severityFilter === 'medium') return report.severity > 4 && report.severity <= 7;
    if (severityFilter === 'low') return report.severity <= 4;
    return true;
  });

  return (
    <Card className="border-border overflow-hidden relative rounded-md">
      <CardHeader className="border-b-2 border-border pb-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
             <CardTitle className="text-sm font-mono font-semibold flex items-center gap-2">
               <FileText className="w-5 h-5 text-primary" />
               {t('healthReports', 'Clinical Health Reports')}
             </CardTitle>
             <p className="text-xs font-mono text-muted-foreground mt-1">Verified Clinical Records</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 relative z-10 w-full sm:w-auto">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                placeholder="Search patient, symptoms..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-9 text-xs border-border"
              />
            </div>
            <Select value={severityFilter} onValueChange={(val: any) => setSeverityFilter(val)}>
              <SelectTrigger className="h-9 text-xs border-border w-[130px]">
                <Filter className="w-3.5 h-3.5 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Severity" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Severities</SelectItem>
                <SelectItem value="high">High (8-10)</SelectItem>
                <SelectItem value="medium">Medium (5-7)</SelectItem>
                <SelectItem value="low">Low (1-4)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0 px-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border/40 hover:bg-transparent">
                <TableHead className=" text-xs font-semibold pl-6 h-12">{t('patient', 'Patient')}</TableHead>
                <TableHead className=" text-xs font-semibold h-12">{t('symptoms')}</TableHead>
                <TableHead className=" text-xs font-semibold h-12">{t('location')}</TableHead>
                <TableHead className=" text-xs font-semibold h-12">{t('date')}</TableHead>
                <TableHead className=" text-xs font-semibold h-12">{t('severity', 'Severity')}</TableHead>
                <TableHead className="w-16 h-12 pr-6"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReports?.map((report: any) => (
                <TableRow key={report._id} className="border-border/40 hover:bg-primary/5 transition-colors group">
                  <TableCell className="font-semibold pl-6 max-w-[220px] [overflow-wrap:anywhere]">
                    <div className="flex items-center gap-3 min-w-0">
                                            {report.data?.patientName || 'Anonymous'}
                    </div>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate text-muted-foreground font-medium">{report.notes || 'No symptoms reported'}</TableCell>
                  <TableCell className="text-sm font-medium max-w-[240px] [overflow-wrap:anywhere]">{report.location?.address || 'Unknown Location'}</TableCell>
                  <TableCell className="text-xs font-mono tabular-nums text-muted-foreground">{new Date(report.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</TableCell>
                  <TableCell>
                    <Badge
                      className="rounded-sm px-2 font-mono font-semibold"
                      variant={
                        report.severity > 7 ? 'destructive' :
                        report.severity > 4 ? 'default' :
                        'secondary'
                      }
                    >
                      {report.severity == null ? 'Not rated' : `Level ${report.severity}`}
                    </Badge>
                  </TableCell>
                  <TableCell className="pr-6">
                    <Link href={`/health-data/${report._id}`}>
                      <Button variant="ghost" size="icon" aria-label="View report" className="h-9 w-9 max-md:size-11 text-muted-foreground group-hover:text-primary transition-colors ml-auto">
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
              {filteredReports?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-24 text-muted-foreground font-medium">
                    <div className="flex flex-col items-center justify-center gap-3">
                                            <p>No health reports found matching your criteria.</p>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
