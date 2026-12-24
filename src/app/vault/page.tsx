"use client";

import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { 
  Activity, Droplet, Heart, 
  Plus, TrendingUp, Lock, 
  FileText, Calendar, ChevronRight, Zap,
  Pencil, Shield, MapPin, Loader2, User, Trash2
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { friendlyError } from '@/lib/friendlyError';
import { ensureOnline } from '@/lib/offline';
import { cleanHealthData, commonHealthError, MAX_NOTES } from '../../../convex/lib/healthValidation';

const MetricCard = ({ label, value, unit, subtext }: any) => (
  <div className="py-4 sm:px-5 first:sm:pl-0">
    <dt className="text-sm text-muted-foreground">{label}</dt>
    <dd className="mt-1 text-2xl font-semibold tabular-nums">{value} <span className="text-sm font-normal text-muted-foreground">{value !== '—' ? unit : ''}</span></dd>
    <p className="text-sm text-muted-foreground">{subtext}</p>
  </div>
);

export default function HealthVaultPage() {
  const { user, token } = useAuth();
  const isAdmin = user && user.role === 'admin';

  // Convex endpoints
  const healthRecords = useQuery(api.healthData.getAllHealthData, token ? { token } : "skip");
  const addHealthData = useMutation(api.healthData.addHealthData);
  const updateHealthData = useMutation(api.healthData.updateHealthData);
  const deleteHealthData = useMutation(api.healthData.deleteHealthData);

  const handleDeleteRecord = async (recordId: string) => {
    if (!token) return;
    if (!window.confirm("Are you sure you want to delete this health record?")) return;
    try {
      await (deleteHealthData as any)({ token, id: recordId });
      toast.success("Health record deleted successfully");
    } catch (err: any) {
      toast.error("Delete Failed", { description: friendlyError(err, "Could not delete the record, please try again") });
    }
  };

  const handleExportRecords = () => {
    if (!healthRecords || healthRecords.length === 0) {
      toast.info("No records to export", { description: "Log your clinical records before exporting." });
      return;
    }
    const exportPayload = {
      patientName: user?.name || "Anonymous",
      exportedAt: new Date().toISOString(),
      recordCount: healthRecords.length,
      records: healthRecords.map((r: any) => ({
        type: r.type,
        timestamp: r.timestamp ? new Date(r.timestamp).toISOString() : undefined,
        address: r.location?.address,
        severity: r.severity,
        notes: r.notes,
        data: r.data,
      }))
    };
    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `healthnex-vault-records-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Health records exported successfully");
  };

  // Modal Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const requestClose = () => { if (dirty) setConfirmDiscard(true); else setIsDialogOpen(false); };

  // Form states
  const [formType, setFormType] = useState<'vitals' | 'symptom' | 'medication' | 'water_test'>('vitals');
  const [notes, setNotes] = useState('');
  const [severity, setSeverity] = useState(5);
  const [address, setAddress] = useState('');
  const [formError, setFormError] = useState('');
  const [editingLocation, setEditingLocation] = useState<any>(undefined);

  // Type-specific form fields
  const [bp, setBp] = useState('120/80');
  const [hr, setHr] = useState('72');
  const [bs, setBs] = useState('98');
  const [hydration, setHydration] = useState('2.4');

  const [patientName, setPatientName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState('');

  const [medName, setMedName] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');

  const [ph, setPh] = useState('7.2');
  const [turbidity, setTurbidity] = useState('1.5');
  const [waterSource, setWaterSource] = useState('Well');

  // Compute Vitals summary based on the latest logged vitals
  const latestVitals = healthRecords?.find((r: any) => r.type === 'vitals');
  const latestVitalsData = latestVitals?.data || {};

  const handleOpenAddDialog = () => {
    setEditingRecordId(null);
    setFormType('vitals');
    setNotes('');
    setSeverity(5);
    setAddress('');
    setFormError('');
    setEditingLocation(undefined);
    
    // reset form fields
    setBp('120/80');
    setHr('72');
    setBs('98');
    setHydration('2.4');
    setPatientName(user?.name || '');
    setAge('');
    setGender('');
    setMedName('');
    setDosage('');
    setFrequency('');
    setPh('7.2');
    setTurbidity('1.5');
    setWaterSource('Well');

    setDirty(false);
    setConfirmDiscard(false);
    setIsDialogOpen(true);
  };

  const handleOpenEditDialog = (record: any) => {
    setEditingRecordId(record._id);
    setFormType(record.type);
    setNotes(record.notes || '');
    setSeverity(Math.min(10, Math.max(1, Math.round(record.severity ?? 5))));
    setAddress(record.location?.address || '');
    setEditingLocation(record.location);
    setFormError('');

    // Populate type-specific states
    if (record.type === 'vitals') {
      setBp(record.data?.bloodPressure ?? '');
      setHr(String(record.data?.heartRate ?? ''));
      setBs(String(record.data?.bloodSugar ?? ''));
      setHydration(String(record.data?.hydration ?? ''));
    } else if (record.type === 'symptom') {
      setPatientName(record.data?.patientName || '');
      setAge(String(record.data?.age ?? ''));
      setGender(record.data?.gender || '');
    } else if (record.type === 'medication') {
      setMedName(record.data?.name || '');
      setDosage(record.data?.dosage || '');
      setFrequency(record.data?.frequency || '');
    } else if (record.type === 'water_test') {
      setPh(String(record.data?.pH ?? ''));
      setTurbidity(String(record.data?.turbidity ?? ''));
      setWaterSource(record.data?.source || '');
    }

    setDirty(false);
    setConfirmDiscard(false);
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast.error("Authentication required");
      return;
    }

    let data: any = {};
    {
      if (formType === 'vitals') {
        data = {
          bloodPressure: bp,
          heartRate: hr,
          bloodSugar: bs,
          hydration
        };
      } else if (formType === 'symptom') {
        data = {
          patientName,
          age,
          gender
        };
      } else if (formType === 'medication') {
        data = {
          name: medName,
          dosage,
          frequency
        };
      } else if (formType === 'water_test') {
        data = {
          pH: ph,
          turbidity,
          source: waterSource
        };
      }

    }
    const addr = address.trim();
    const cleaned = cleanHealthData(formType, data);
    const problem = cleaned.error || commonHealthError({ severity, notes, location: addr ? { latitude: 0, longitude: 0, address: addr } : undefined });
    if (problem) {
      setFormError(problem);
      return;
    }
    setFormError('');
    if (!ensureOnline()) return;
    data = cleaned.data;
    setLoading(true);
    try {
      const locationPayload = addr ? {
        latitude: editingLocation?.latitude ?? 0,
        longitude: editingLocation?.longitude ?? 0,
        address: addr
      } : undefined;

      if (editingRecordId) {
        // Edit record
        await (updateHealthData as any)({
          token,
          id: editingRecordId,
          type: formType,
          data,
          severity,
          notes,
          ...(locationPayload ? { location: locationPayload } : {})
        });
        toast.success("Health record updated successfully");
      } else {
        // Add new record
        await (addHealthData as any)({
          token,
          type: formType,
          data,
          location: locationPayload,
          severity,
          notes
        });
        toast.success("Health record logged successfully");
      }

      setDirty(false);
      setIsDialogOpen(false);
    } catch (err: any) {
      setFormError(friendlyError(err));
      toast.error("Could not save", { description: friendlyError(err) });
    } finally {
      setLoading(false);
    }
  };

  // Helper to get relative record details for rendering
  const getRecordDetails = (record: any) => {
    if (record.type === 'vitals') {
      return `BP: ${record.data?.bloodPressure || '—'} mmHg | HR: ${record.data?.heartRate || '—'} BPM | Sugar: ${record.data?.bloodSugar || '—'} mg/dL | Hydration: ${record.data?.hydration || '—'} L${record.notes ? ` | ${record.notes}` : ''}`;
    }
    if (record.type === 'symptom') {
      return `Patient: ${record.data?.patientName || 'Anonymous'} (${record.data?.age || '—'}y, ${record.data?.gender || '—'}) | Notes: ${record.notes || 'No description'}`;
    }
    if (record.type === 'medication') {
      return `Med: ${record.data?.name || '—'} | Dose: ${record.data?.dosage || '—'} | Freq: ${record.data?.frequency || '—'} | ${record.notes || ''}`;
    }
    if (record.type === 'water_test') {
      return `pH: ${record.data?.pH || '—'} | Turbidity: ${record.data?.turbidity || '—'} NTU | Source: ${record.data?.source || '—'} | ${record.notes || ''}`;
    }
    return record.notes || 'No further data logged';
  };

  return (
    <ProtectedRoute>
      <div className="space-y-6 pb-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{isAdmin ? 'All health records' : 'My health records'}</h1>
            <p className="text-sm text-muted-foreground mt-1">{isAdmin ? "You are seeing every user's records as an administrator." : 'Log vitals, symptoms and test results. Only you and administrators can see them.'}</p>
          </div>
          <Button onClick={handleOpenAddDialog}><Plus className="w-4 h-4" /> Add a record</Button>
        </header>

        {latestVitals && <dl className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 border-y">
          <MetricCard label="Blood pressure" value={latestVitalsData.bloodPressure || "—"} unit="mmHg" subtext={latestVitals ? format(latestVitals.timestamp, 'd MMM yyyy') : 'Not logged yet'} />
          <MetricCard label="Heart rate" value={latestVitalsData.heartRate !== undefined ? String(latestVitalsData.heartRate) : "—"} unit="bpm" subtext={latestVitals ? format(latestVitals.timestamp, 'd MMM yyyy') : 'Not logged yet'} />
          <MetricCard label="Blood sugar" value={latestVitalsData.bloodSugar !== undefined ? String(latestVitalsData.bloodSugar) : "—"} unit="mg/dL" subtext={latestVitals ? format(latestVitals.timestamp, 'd MMM yyyy') : 'Not logged yet'} />
          <MetricCard label="Water intake" value={latestVitalsData.hydration !== undefined ? String(latestVitalsData.hydration) : "—"} unit="L" subtext={latestVitals ? format(latestVitals.timestamp, 'd MMM yyyy') : 'Not logged yet'} />
        </dl>}

        <section>
          <div className="flex items-baseline justify-between gap-3 mb-2">
            <h2 className="text-base font-semibold">Record history</h2>
            <p className="text-sm text-muted-foreground">{isAdmin ? 'All users' : 'Your records'}</p>
          </div>
          <ul className="divide-y border-y">
            {healthRecords?.map((record: any) => {
              const canEdit = record.userId === user?.id || isAdmin;
              return (
                <li key={record._id} className="py-3 flex items-start justify-between gap-3 min-w-0">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium capitalize break-words">
                      {record.type.replace('_', ' ')}
                      {isAdmin && <span className="font-normal text-muted-foreground"> · {record.userName || 'User'}</span>}
                      {record.severity !== undefined && <span className="font-normal text-muted-foreground"> · severity {record.severity}/10</span>}
                    </p>
                    <p className="text-sm text-muted-foreground break-words">{getRecordDetails(record)}</p>
                    {record.location?.address && <p className="text-sm text-muted-foreground flex items-start gap-1 min-w-0"><MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" /><span className="min-w-0 break-words">{record.location.address}</span></p>}
                    <p className="text-sm text-muted-foreground tabular-nums">{format(record.timestamp, 'd MMM yyyy, h:mm a')}</p>
                  </div>
                  {canEdit && (
                    <div className="flex shrink-0 gap-2">
                      <Button variant="ghost" size="icon" aria-label="Edit record" className="max-md:size-11" onClick={() => handleOpenEditDialog(record)}><Pencil className="w-4 h-4" /></Button>
                      <Button variant="ghost" size="icon" aria-label="Delete record" className="max-md:size-11 text-muted-foreground hover:text-red-600 hover:bg-red-500/10" onClick={() => handleDeleteRecord(record._id)}><Trash2 className="w-4 h-4" /></Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {healthRecords?.length === 0 && <p className="py-10 text-sm text-muted-foreground">No records yet. Use “Add a record” to log your first one.</p>}
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <p>Records are stored on your account behind your sign-in. They are not end-to-end encrypted.</p>
          <Button variant="outline" size="sm" onClick={handleExportRecords}>Download as JSON</Button>
        </section>
      </div>

      {/* Unified Log/Edit Modal Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => (open ? setIsDialogOpen(true) : requestClose())}>
        <DialogContent className="max-w-md bg-card/95 border border-border backdrop-blur-xl text-left rounded-2xl shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold tracking-tight text-foreground ">
              {editingRecordId ? "Update Health Record" : "Log Health Record"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {editingRecordId ? 'Change the details of this record and save.' : 'Fill in the details of this record and save. It will appear in your list straight away.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} onChange={() => setDirty(true)} className="space-y-4 pt-2">
            {/* Record type chooser (Only on creation, read-only on edit to avoid schema pollution) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">Record Type</Label>
              {editingRecordId ? (
                <div className="p-3 bg-secondary/60 rounded-xl text-xs font-semibold border border-border/60">
                  {formType.replace('_', ' ')}
                </div>
              ) : (
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as any)}
                  className="w-full h-11 rounded-xl bg-secondary/50 border border-border px-3 py-2 text-xs font-semibold text-foreground focus:ring-1 focus:ring-primary outline-none"
                >
                  <option value="vitals">Vitals (BP, HR, Blood Sugar, Hydration)</option>
                  <option value="symptom">Symptom Snapshot</option>
                  <option value="medication">Medication Log</option>
                  <option value="water_test">Water Quality Test</option>
                </select>
              )}
            </div>

            {/* Type-Specific Input Fields */}
            {formType === 'vitals' && (
              <div className="grid grid-cols-2 gap-3.5">
                <div className="space-y-1">
                  <Label htmlFor="bp" className="text-xs font-semibold text-muted-foreground">Blood Pressure</Label>
                  <Input
                    id="bp"
                    placeholder="e.g. 120/80"
                    value={bp}
                    onChange={(e) => setBp(e.target.value)}
                    required
                    className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground placeholder:text-muted-foreground/60"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="hr" className="text-xs font-semibold text-muted-foreground">Heart Rate (BPM)</Label>
                  <Input
                    id="hr"
                    type="number"
                    placeholder="e.g. 72"
                    value={hr}
                    onChange={(e) => setHr(e.target.value)}
                    required
                    className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="bs" className="text-xs font-semibold text-muted-foreground">Blood Sugar (mg/dL)</Label>
                  <Input
                    id="bs"
                    type="number"
                    placeholder="e.g. 98"
                    value={bs}
                    onChange={(e) => setBs(e.target.value)}
                    required
                    className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="hydration" className="text-xs font-semibold text-muted-foreground">Hydration (Liters)</Label>
                  <Input
                    id="hydration"
                    type="number"
                    step="0.1"
                    placeholder="e.g. 2.4"
                    value={hydration}
                    onChange={(e) => setHydration(e.target.value)}
                    required
                    className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                  />
                </div>
              </div>
            )}

            {formType === 'symptom' && (
              <div className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1 col-span-2">
                    <Label htmlFor="pName" className="text-xs font-semibold text-muted-foreground">Patient Name</Label>
                    <Input
                      id="pName"
                      placeholder="e.g. Jane Doe"
                      value={patientName}
                      onChange={(e) => setPatientName(e.target.value)}
                      required
                      className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="age" className="text-xs font-semibold text-muted-foreground">Age</Label>
                    <Input
                      id="age"
                      type="number"
                      placeholder="e.g. 28"
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      required
                      className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="gender" className="text-xs font-semibold text-muted-foreground">Gender</Label>
                    <Input
                      id="gender"
                      placeholder="e.g. Female"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      required
                      className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                    />
                  </div>
                </div>
              </div>
            )}

            {formType === 'medication' && (
              <div className="space-y-3">
                <div className="space-y-1">
                  <Label htmlFor="medName" className="text-xs font-semibold text-muted-foreground">Medication Name</Label>
                  <Input
                    id="medName"
                    placeholder="e.g. Paracetamol"
                    value={medName}
                    onChange={(e) => setMedName(e.target.value)}
                    required
                    className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <Label htmlFor="dosage" className="text-xs font-semibold text-muted-foreground">Dosage</Label>
                    <Input
                      id="dosage"
                      placeholder="e.g. 500mg"
                      value={dosage}
                      onChange={(e) => setDosage(e.target.value)}
                      required
                      className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="freq" className="text-xs font-semibold text-muted-foreground">Frequency</Label>
                    <Input
                      id="freq"
                      placeholder="e.g. Twice Daily"
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value)}
                      required
                      className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                    />
                  </div>
                </div>
              </div>
            )}

            {formType === 'water_test' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <Label htmlFor="ph" className="text-xs font-semibold text-muted-foreground">pH Level</Label>
                    <Input
                      id="ph"
                      type="number"
                      step="0.1"
                      placeholder="e.g. 7.2"
                      value={ph}
                      onChange={(e) => setPh(e.target.value)}
                      required
                      className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="turbidity" className="text-xs font-semibold text-muted-foreground">Turbidity (NTU)</Label>
                    <Input
                      id="turbidity"
                      type="number"
                      step="0.1"
                      placeholder="e.g. 1.5"
                      value={turbidity}
                      onChange={(e) => setTurbidity(e.target.value)}
                      required
                      className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="waterSource" className="text-xs font-semibold text-muted-foreground">Water Source</Label>
                  <Input
                    id="waterSource"
                    placeholder="e.g. River Inlet, Well, Tube-well"
                    value={waterSource}
                    onChange={(e) => setWaterSource(e.target.value)}
                    required
                    className="h-10 rounded-xl bg-secondary/30 border-border text-xs font-semibold text-foreground"
                  />
                </div>
              </div>
            )}

            {/* Common fields: Notes, Severity, Address */}
            <div className="space-y-1.5">
              <Label htmlFor="notes" className="text-xs font-semibold text-muted-foreground">Description Notes</Label>
              <Textarea
                id="notes"
                placeholder="Add any other details..."
                value={notes}
                maxLength={MAX_NOTES}
                onChange={(e) => setNotes(e.target.value)}
                className="min-h-[70px] rounded-xl bg-secondary/30 border-border text-xs text-foreground placeholder:text-muted-foreground/60 resize-none focus:ring-1 focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-xs font-semibold text-muted-foreground ">
                <span>How serious is it?</span>
                <span className="font-mono text-primary">{severity} / 10</span>
              </div>
              <input
                type="range"
                min="1"
                max="10"
                step="1"
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value))}
                className="w-full accent-primary h-1 bg-secondary rounded-lg appearance-none cursor-pointer"
              />
            </div>

            {(
              <div className="space-y-1.5">
                <Label htmlFor="address" className="text-xs font-semibold text-muted-foreground">Place (optional)</Label>
                <Input
                  id="address"
                  placeholder="e.g. District A, Sector-3"
                  value={address}
                  maxLength={200}
                  onChange={(e) => setAddress(e.target.value)}
                  className="h-10 rounded-xl bg-secondary/30 border-border text-xs text-foreground"
                />
              </div>
            )}

            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}

            {confirmDiscard && (
              <div role="alert" className="rounded-xl border border-border p-3 space-y-2">
                <p className="text-sm font-medium">Discard what you typed?</p>
                <div className="flex gap-2">
                  <Button type="button" size="sm" variant="destructive" onClick={() => { setConfirmDiscard(false); setDirty(false); setIsDialogOpen(false); }}>Discard</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => setConfirmDiscard(false)}>Keep editing</Button>
                </div>
              </div>
            )}

            <DialogFooter className="pt-3 gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={requestClose}
                className="h-11 rounded-xl text-xs font-semibold border-border"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="h-11 rounded-xl text-xs font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg shadow-primary/10 flex-1 flex items-center justify-center gap-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                {editingRecordId ? "Update Record" : "Save Record"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  );
}
