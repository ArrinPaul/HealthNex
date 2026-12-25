"use client";

import { useState } from 'react';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  Radio, 
  Send, 
  ShieldAlert, 
  Zap, 
  Globe, 
  MapPin, 
  Loader2, 
  Heart, 
  Droplet, 
  CloudRain, 
  Check, 
  X,
  Pencil
} from 'lucide-react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { friendlyError } from '@/lib/friendlyError';
import { ensureOnline } from '@/lib/offline';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';

// Arrow keys move the selection inside a radiogroup (roving tabindex: only the selected radio is a tab stop).
function onRadioKeys(e: React.KeyboardEvent<HTMLDivElement>, ids: string[], current: string, pick: (id: string) => void) {
  const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
  if (!step) return;
  e.preventDefault();
  const next = ids[(ids.indexOf(current) + step + ids.length) % ids.length];
  pick(next);
  (e.currentTarget.querySelector(`[data-id="${next}"]`) as HTMLElement | null)?.focus();
}

const DEFAULT_RADIUS_KM = 10;

export default function AlertBroadcastPage() {
  const { token } = useAuth();
  const broadcastAlert = useMutation(api.alerts.broadcastAlert);
  const deactivateAlert = useMutation(api.alerts.deactivateAlert);
  const updateAlert = useMutation(api.alerts.updateAlert);
  const reactivateAlert = useMutation(api.alerts.reactivateAlert);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const activeAlerts = useQuery(api.alerts.getActiveAlerts);
  const allAlerts = useQuery(api.alerts.getAllAlerts);
  const [showAllAlerts, setShowAllAlerts] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState('');
  const [deactivatingId, setDeactivatingId] = useState<string | null>(null);
  const [editingAlertId, setEditingAlertId] = useState<string | null>(null);

  const alertsToDisplay = showAllAlerts ? allAlerts : activeAlerts;


  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'health_alert' as 'health_alert' | 'outbreak' | 'water_quality' | 'weather_warning',
    severity: 'medium' as 'low' | 'medium' | 'high' | 'critical',
    radius: 10
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      toast.error("Sign in to send alerts");
      return;
    }

    const title = formData.title.trim();
    const message = formData.message.trim();
    const problem =
      title.length < 3 || title.length > 100 ? 'Headline must be 3 to 100 characters' :
      message.length < 3 || message.length > 1000 ? 'Message must be 3 to 1000 characters' : '';
    if (problem) {
      setFormError(problem);
      return;
    }
    setFormError('');
    if (!ensureOnline()) return;

    setLoading(true);
    try {
      if (editingAlertId) {
        await (updateAlert as any)({
          token,
          alertId: editingAlertId,
          title,
          message,
          type: formData.type,
          severity: formData.severity,
          radius: DEFAULT_RADIUS_KM // not enforced; keeps the stored shape valid
        });
        toast.success("Alert updated");
        setEditingAlertId(null);
      } else {
        await (broadcastAlert as any)({
          token,
          title,
          message,
          type: formData.type,
          severity: formData.severity,
          radius: DEFAULT_RADIUS_KM
        });
        toast.success("Alert sent", { description: "Everyone signed in to HealthNex will see it." });
      }
      setFormData({ title: '', message: '', type: 'health_alert', severity: 'medium', radius: 10 });
    } catch (error: any) {
      setFormError(friendlyError(error, "Please try again."));
      toast.error("Could not send the alert", { description: friendlyError(error, "Please try again.") });
    } finally {
      setLoading(false);
    }
  };

  const handleReactivate = async (alertId: any) => {
    if (!token) return;
    setDeactivatingId(alertId);
    try {
      await (reactivateAlert as any)({ token, alertId });
      toast.success("Alert is active again");
    } catch (error: any) {
      toast.error("Could not reactivate the alert", { description: friendlyError(error, "Please try again.") });
    } finally {
      setDeactivatingId(null);
    }
  };

  const handleDeactivate = async (alertId: any) => {
    if (!token) return;
    setConfirmingId(null);
    setDeactivatingId(alertId);
    try {
      await (deactivateAlert as any)({ token, alertId });
      toast.success("Alert marked as resolved");
    } catch (error: any) {
      toast.error("Could not resolve the alert", { description: friendlyError(error, "Please try again.") });
    } finally {
      setDeactivatingId(null);
    }
  };

  const alertTypes = [
    { id: 'health_alert', label: 'Health alert', icon: Heart },
    { id: 'outbreak', label: 'Outbreak', icon: ShieldAlert },
    { id: 'water_quality', label: 'Water safety', icon: Droplet },
    { id: 'weather_warning', label: 'Weather', icon: CloudRain },
  ];

  // Colour carries meaning only here: how serious the alert is.
  const severityLevels = [
    { id: 'low', label: 'Low', dot: 'bg-success' },
    { id: 'medium', label: 'Medium', dot: 'bg-warning' },
    { id: 'high', label: 'High', dot: 'bg-orange-700 dark:bg-orange-400' },
    { id: 'critical', label: 'Critical', dot: 'bg-destructive' },
  ];
  const edgeFor = (sev: string) => ({ low: 'border-l-success', medium: 'border-l-warning', high: 'border-l-orange-700 dark:border-l-orange-400', critical: 'border-l-destructive' } as Record<string, string>)[sev] ?? 'border-l-muted-foreground';
  const dotFor = (sev: string) => severityLevels.find(l => l.id === sev)?.dot ?? 'bg-muted-foreground';
  const typeLabel = (t: string) => alertTypes.find(x => x.id === t)?.label ?? t.replace('_', ' ');

  return (
    <ProtectedRoute allowedRoles={['admin', 'health-worker']}>
      <div className="flex flex-col gap-8 relative text-left">
        <PageHeader eyebrow="Broadcast" title="Send an alert" description="Alerts are shown to everyone signed in to HealthNex." />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <section className="lg:col-span-7 min-w-0" aria-labelledby="compose-heading">
            <Card className="sheet dark:!shadow-[8px_8px_0_color-mix(in_oklab,var(--foreground)_22%,transparent)] dark:!shadow-[8px_8px_0_color-mix(in_oklab,var(--foreground)_22%,transparent)] gap-0 py-0 rounded-md">
              <CardHeader className="border-b-2 border-border py-3 px-6">
                <CardTitle id="compose-heading" className="text-xs font-mono font-semibold text-muted-foreground">
                  {editingAlertId ? 'Edit alert' : 'New alert'}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-mono font-semibold text-muted-foreground mb-2">Type</legend>
                    <div role="radiogroup" aria-label="Alert type" className="grid grid-cols-2 sm:grid-cols-4 gap-2" onKeyDown={(e) => onRadioKeys(e, alertTypes.map(t => t.id), formData.type, (id) => setFormData({ ...formData, type: id as any }))}>
                      {alertTypes.map(t => {
                        const isSelected = formData.type === t.id;
                        const Icon = t.icon;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            data-id={t.id}
                            tabIndex={isSelected ? 0 : -1}
                            onClick={() => setFormData({ ...formData, type: t.id as any })}
                            className={`h-12 px-3 rounded-lg border text-sm flex items-center justify-center gap-2 transition-colors ${
                              isSelected ? 'border-primary bg-primary/5 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                          >
                            <Icon className={`w-4 h-4 shrink-0 ${isSelected ? 'text-primary' : ''}`} strokeWidth={1.5} />
                            {t.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="space-y-2">
                    <legend className="text-xs font-mono font-semibold text-muted-foreground mb-2">Severity</legend>
                    <div role="radiogroup" aria-label="Severity" className="grid grid-cols-2 sm:grid-cols-4 gap-2" onKeyDown={(e) => onRadioKeys(e, severityLevels.map(l => l.id), formData.severity, (id) => setFormData({ ...formData, severity: id as any }))}>
                      {severityLevels.map(l => {
                        const isSelected = formData.severity === l.id;
                        return (
                          <button
                            key={l.id}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            data-id={l.id}
                            tabIndex={isSelected ? 0 : -1}
                            onClick={() => setFormData({ ...formData, severity: l.id as any })}
                            className={`h-11 px-3 rounded-lg border text-sm flex items-center justify-center gap-2 transition-colors ${
                              isSelected ? 'border-foreground bg-accent text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                            }`}
                          >
                            <span className={`w-2 h-2 rounded-full ${l.dot}`} aria-hidden />
                            {l.label}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>

                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-xs font-mono font-semibold text-muted-foreground">Headline</Label>
                    <Input
                      id="title"
                      placeholder="e.g. Waterborne illness reported in Ward 4"
                      value={formData.title}
                      onChange={(e) => setFormData({...formData, title: e.target.value})}
                      required
                      maxLength={100}
                      className="h-11 text-base md:text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message" className="text-xs font-mono font-semibold text-muted-foreground">Message</Label>
                    <Textarea
                      id="message"
                      placeholder="What is happening, who is affected and what people should do."
                      value={formData.message}
                      onChange={(e) => setFormData({...formData, message: e.target.value})}
                      required
                      maxLength={1000}
                      className="min-h-[120px] text-base md:text-sm resize-y"
                    />
                  </div>

                  {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}

                  <div className="flex gap-3 pt-2">
                    {editingAlertId && (
                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={() => {
                          setEditingAlertId(null);
                          setFormData({ title: '', message: '', type: 'health_alert', severity: 'medium', radius: 10 });
                          toast.info("Edit cancelled");
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                    <Button
                      type="submit"
                      size="lg"
                      disabled={loading}
                      variant={formData.severity === 'critical' ? 'destructive' : 'default'}
                      className="flex-1"
                    >
                      {loading ? <Loader2 className="animate-spin" /> : <Send />}
                      {editingAlertId ? 'Save changes' : formData.severity === 'critical' ? 'Send critical alert' : 'Send alert'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </section>

          <section className="lg:col-span-5 space-y-4 min-w-0" aria-labelledby="history-heading">
            <div className="flex items-center justify-between gap-3">
              <h2 id="history-heading" className="text-xs font-mono font-semibold text-muted-foreground">Sent alerts</h2>
              <div className="flex gap-1" role="group" aria-label="Show">
                {[['Active', false], ['All', true]].map(([label, all]) => (
                  <button
                    key={String(label)}
                    type="button"
                    aria-pressed={showAllAlerts === all}
                    onClick={() => setShowAllAlerts(all as boolean)}
                    className={`h-8 px-3 rounded-md text-sm transition-colors ${
                      showAllAlerts === all ? 'bg-foreground text-background' : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                    }`}
                  >
                    {label as string}
                  </button>
                ))}
              </div>
            </div>

            <ul className="divide-y divide-dashed divide-border border-y border-border">
              {alertsToDisplay?.map((alert) => (
                <li key={alert._id} className={`min-w-0 py-4 pl-4 border-l-4 space-y-2 ${alert.isActive ? edgeFor(alert.severity) : 'border-l-muted-foreground/30'} ${!alert.isActive ? 'opacity-70' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                                            <div className="min-w-0">
                        <h3 className="text-base font-medium text-foreground break-words">{alert.title}</h3>
                        <p className="text-xs font-mono font-semibold text-muted-foreground uppercase">
                          {alert.severity}{!alert.isActive ? ' · resolved' : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-11"
                        aria-label={`Edit alert: ${alert.title}`}
                        onClick={() => {
                          setEditingAlertId(alert._id);
                          setFormData({
                            title: alert.title,
                            message: alert.message,
                            type: alert.type as any,
                            severity: alert.severity as any,
                            radius: DEFAULT_RADIUS_KM
                          });
                          toast.info(`Editing: ${alert.title}`);
                        }}
                      >
                        <Pencil />
                      </Button>
                      {!alert.isActive && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="max-md:h-11"
                          onClick={() => handleReactivate(alert._id)}
                          disabled={deactivatingId === alert._id}
                        >
                          Reactivate
                        </Button>
                      )}
                      {alert.isActive && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-11"
                          aria-label={`Mark resolved: ${alert.title}`}
                          onClick={() => setConfirmingId(alert._id)}
                          disabled={deactivatingId === alert._id}
                        >
                          {deactivatingId === alert._id ? <Loader2 className="animate-spin" /> : <Check />}
                        </Button>
                      )}
                    </div>
                  </div>
                  {confirmingId === alert._id && (
                    <div role="alertdialog" aria-label="Confirm resolve" className=" flex flex-wrap items-center gap-2 text-sm">
                      <span>Mark this alert as resolved? It will disappear for everyone.</span>
                      <Button type="button" size="sm" className="max-md:h-11" onClick={() => handleDeactivate(alert._id)}>Yes, resolve</Button>
                      <Button type="button" size="sm" variant="outline" className="max-md:h-11" onClick={() => setConfirmingId(null)}>Cancel</Button>
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground leading-relaxed break-words">{alert.message}</p>
                  <p className="text-xs font-mono text-muted-foreground tabular-nums">
                    {typeLabel(alert.type)} · {format(alert.createdAt, 'd MMM, HH:mm')}
                  </p>
                </li>
              ))}
            </ul>

            {alertsToDisplay?.length === 0 && (
              <p className="py-8 text-center text-base text-muted-foreground">
                {showAllAlerts ? 'No alerts have been sent yet.' : 'No alert is active. When you send one, it appears here and at the top of every signed-in page.'}
              </p>
            )}
          </section>
        </div>
      </div>
    </ProtectedRoute>
  );
}
