"use client";

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Upload, Loader2, MapPin } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { toast } from 'sonner';
import { ensureOnline } from '@/lib/offline';
import { friendlyError } from '@/lib/friendlyError';
import { cleanHealthData, commonHealthError, MAX_NOTES } from '../../../convex/lib/healthValidation';

export default function HealthReportForm() {
  const { t } = useTranslation();
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [locating, setLocating] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const addReport = useMutation(api.healthData.addHealthData);

  const handleDetectGPS = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation Unavailable', { description: 'GPS is not supported by your browser.' });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
        toast.success('Location Tagged', {
          description: `GPS coordinates (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}) attached to report.`
        });
        setLocating(false);
      },
      (err) => {
        console.warn('GPS location error:', err.message);
        toast.info('Location Note', {
          description: 'Could not access GPS. Default regional coordinates will be used.'
        });
        setLocating(false);
      },
      { timeout: 8000 }
    );
  };

  const [formData, setFormData] = useState({
    patientName: '',
    symptoms: '',
    location: '',
    date: '',
    age: '',
    gender: '',
    severity: ''
  });
  const [error, setError] = useState('');
  const today = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD in local time

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setProcessing(true);
    const body = new FormData();
    body.append('image', file);

    try {
      const res = await fetch('/api/ai/process-report', {
        method: 'POST',
        body
      });
      const result = await res.json();
      if (res.ok && result.data) {
        setFormData(prev => ({
          ...prev,
          patientName: result.data.patientName || prev.patientName,
          age: result.data.age != null ? String(result.data.age) : prev.age,
          gender: (['Male', 'Female', 'Other', 'Prefer not to say'].find(g => g.toLowerCase() === String(result.data.gender || '').trim().toLowerCase()) ?? prev.gender),
          symptoms: result.data.symptoms || prev.symptoms,
        }));
        toast.success('Document Analyzed', { description: 'Patient details and symptoms successfully extracted.' });
      } else {
        toast.error('Document Analysis Failed', { description: result.error || 'Could not extract data. Please fill in details manually.' });
      }
    } catch (err: any) {
      console.error(err);
      toast.error('Upload Error', { description: err.message || 'Failed to analyze document.' });
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return toast.error("Authentication Required", { description: "Please login to submit a report" });
    
    const symptoms = formData.symptoms.trim();
    const place = formData.location.trim();
    // The date the worker typed is the record date (today keeps the current time).
    const timestamp = !formData.date ? undefined : formData.date === today ? Date.now() : new Date(`${formData.date}T00:00:00`).getTime();
    const severity = formData.severity ? Number(formData.severity) : undefined;
    const cleaned = cleanHealthData('symptom', { patientName: formData.patientName, age: formData.age, gender: formData.gender });
    const problem =
      cleaned.error ||
      (!symptoms ? 'Describe the symptoms' : '') ||
      (symptoms.length > MAX_NOTES ? `Symptoms are too long (max ${MAX_NOTES} characters)` : '') ||
      (!place ? 'Enter a location' : '') ||
      commonHealthError({ severity, timestamp });
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    if (!ensureOnline()) return;

    setLoading(true);
    try {
      await (addReport as any)({
        token,
        type: "symptom",
        data: cleaned.data,
        location: {
          latitude: coords?.lat || 20.5937,
          longitude: coords?.lng || 78.9629,
          address: place
        },
        severity,
        notes: symptoms,
        timestamp
      });
      toast.success(t('reportSuccess', 'Health report submitted successfully!'));
      setFormData({
        patientName: '',
        symptoms: '',
        location: '',
        date: '',
        age: '',
        gender: '',
        severity: ''
      });
      setCoords(null);
    } catch (err) {
      console.error(err);
      setError(friendlyError(err, t('reportError', 'Failed to submit report.')));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="backdrop-blur-xl bg-card/60 border-border/50 shadow-xl overflow-hidden relative">
      {/* Decorative gradient blob */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />
      
      <CardHeader className="border-b border-border/40 bg-muted/20 pb-6">
        <CardTitle className="text-xl flex items-center gap-2">
          <Upload className="w-5 h-5 text-primary" />
          {t('submitReport')}
        </CardTitle>
        <p className="text-sm text-muted-foreground">Upload a medical report or enter details manually.</p>
      </CardHeader>
      
      <CardContent className="pt-8">
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* AI Upload Section - Prominently featured */}
          <div className="bg-secondary/20 rounded-xl p-1 border border-border/50">
            <div className="relative border-2 border-dashed border-primary/20 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/5 transition-all cursor-pointer group overflow-hidden">
              <input 
                id="upload"
                type="file" 
                accept="image/*" 
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer z-10"
              />
              
              {/* Animated scanning line effect when processing */}
              {processing && (
                <div className="absolute top-0 left-0 w-full h-1 bg-primary/40 animate-[scan_2s_ease-in-out_infinite]" />
              )}
              
              {processing ? (
                <div className="flex flex-col items-center justify-center space-y-4">
                  <div className="relative">
                    
                    <Loader2 className="w-12 h-12 animate-spin text-primary relative z-10" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-base font-semibold text-foreground tracking-tight">Reading the report…</p>
                    <p className="text-sm text-muted-foreground">This takes a few seconds.</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center space-y-2">
                  <Upload className="w-6 h-6 text-primary" />
                  <div>
                    <p className="text-base font-medium text-foreground">
                      Fill in from a photo of the report
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Tap to choose a photo. You can check and change every value before saving.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="h-px bg-border flex-1" />
            <span className="text-xs font-medium text-muted-foreground ">Or type it in</span>
            <div className="h-px bg-border flex-1" />
          </div>

          <div className="grid md:grid-cols-2 gap-x-6 gap-y-6">
            <div className="space-y-2 group">
              <Label htmlFor="patientName" className="text-sm font-medium text-muted-foreground group-focus-within:text-foreground transition-colors">
                {t('patientName')}
              </Label>
              <Input
                id="patientName"
                value={formData.patientName}
                onChange={(e) => setFormData({ ...formData, patientName: e.target.value })}
                maxLength={100}
                required
                className="bg-background/50 focus:bg-background transition-colors h-11"
                placeholder="Full name of the patient"
              />
            </div>

            <div className="space-y-2 group">
              <div className="flex items-center justify-between">
                <Label htmlFor="location" className="text-sm font-medium text-muted-foreground group-focus-within:text-foreground transition-colors">
                  {t('location')}
                </Label>
                <button
                  type="button"
                  onClick={handleDetectGPS}
                  disabled={locating}
                  className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                >
                  <MapPin className="w-3 h-3" />
                  {locating ? 'Detecting...' : coords ? `GPS Tagged (${coords.lat.toFixed(2)}, ${coords.lng.toFixed(2)})` : 'Attach GPS'}
                </button>
              </div>
              <Input
                id="location"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                maxLength={200}
                required
                className="bg-background/50 focus:bg-background transition-colors h-11"
                placeholder="District or City"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 group">
                <Label htmlFor="age" className="text-sm font-medium text-muted-foreground group-focus-within:text-foreground transition-colors">
                  {t('age', 'Age')}
                </Label>
                <Input
                  id="age"
                  type="number"
                  min={0}
                  max={120}
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  required
                  className="bg-background/50 focus:bg-background transition-colors h-11"
                  placeholder="34"
                />
              </div>

              <div className="space-y-2 group">
                <Label htmlFor="gender" className="text-sm font-medium text-muted-foreground group-focus-within:text-foreground transition-colors">
                  {t('gender', 'Gender')}
                </Label>
                <select
                  id="gender"
                  value={formData.gender}
                  onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                  required
                  className="w-full h-11 rounded-md border border-input bg-background/50 px-3 text-sm"
                >
                  <option value="">Select</option>
                  {['Male', 'Female', 'Other', 'Prefer not to say'].map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
              </div>
            </div>

            <div className="space-y-2 group">
              <Label htmlFor="date" className="text-sm font-medium text-muted-foreground group-focus-within:text-foreground transition-colors">
                {t('date')}
              </Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                max={today}
                required
                className="bg-background/50 focus:bg-background transition-colors h-11"
              />
            </div>
          </div>

          <div className="space-y-2 group">
            <Label htmlFor="symptoms" className="text-sm font-medium text-muted-foreground group-focus-within:text-foreground transition-colors">
              {t('symptoms')}
            </Label>
            <Textarea
              id="symptoms"
              value={formData.symptoms}
              onChange={(e) => setFormData({ ...formData, symptoms: e.target.value })}
              maxLength={MAX_NOTES + 1}
              aria-describedby="symptoms-count"
              required
              className="bg-background/50 focus:bg-background transition-colors min-h-[120px] resize-none"
              placeholder="Describe symptoms in detail..."
            />
            <p id="symptoms-count" className={`text-xs ${formData.symptoms.length > MAX_NOTES ? 'text-destructive' : 'text-muted-foreground'}`}>
              {formData.symptoms.length}/{MAX_NOTES}{formData.symptoms.length > MAX_NOTES ? ` · Symptoms are too long (max ${MAX_NOTES} characters)` : ''}
            </p>
          </div>

          <div className="space-y-2 group">
            <Label htmlFor="severity" className="text-sm font-medium text-muted-foreground">Severity (optional)</Label>
            <select
              id="severity"
              value={formData.severity}
              onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
              className="w-full h-11 rounded-md border border-input bg-background/50 px-3 text-sm"
            >
              <option value="">Not rated</option>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>{n} ({n <= 3 ? 'low' : n <= 7 ? 'medium' : 'high'})</option>
              ))}
            </select>
          </div>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          <div className="pt-2">
            <Button 
              type="submit" 
              disabled={loading || processing} 
              className="w-full h-12 text-base font-medium shadow-lg hover:shadow-primary/25 transition-all"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <Loader2 className="w-5 h-5 animate-spin" /> Saving…
                </span>
              ) : 'Save report'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
