"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Check, Loader2 } from 'lucide-react';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import PasswordStrengthIndicator from '@/components/ui/PasswordStrengthIndicator';
import { validatePassword } from '@/lib/passwordValidation';
import { toast } from 'sonner';
import { ensureOnline } from '@/lib/offline';
import { friendlyError } from '@/lib/friendlyError';
import { phoneError } from '../../../convex/lib/onboardingValidation';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const editing = true;
  const [loading, setLoading] = useState(false);
  const [phoneErr, setPhoneErr] = useState('');
  const [pwErr, setPwErr] = useState('');
  
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    location: user?.location || '',
    phone: '',
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: user.name || '',
        email: user.email || '',
        location: user.location || '',
        phone: user.phone || '',
      }));
    }
  }, [user]);

  const dirty =
    !!user &&
    (formData.name !== (user.name || '') ||
      formData.location !== (user.location || '') ||
      formData.phone !== (user.phone || '') ||
      !!formData.currentPassword ||
      !!formData.newPassword ||
      !!formData.confirmPassword);

  // Warn before closing or reloading the tab only while there are unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const handleSave = async () => {
    setPwErr('');
    const phoneProblem = formData.phone.trim() ? phoneError(formData.phone.trim()) : null;
    setPhoneErr(phoneProblem || '');
    if (phoneProblem) return;
    if (!ensureOnline()) return;
    setLoading(true);
    
    if (formData.newPassword) {
      const { isValid, requirements } = validatePassword(formData.newPassword);
      if (!isValid) {
        const unmet = requirements.filter(r => !r.met).map(r => r.label);
        toast.error(unmet[0] || 'Password does not meet the required criteria.');
        setLoading(false);
        return;
      }
      
      if (formData.newPassword !== formData.confirmPassword) {
        toast.error('Passwords do not match.');
        setLoading(false);
        return;
      }
    }
    
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: formData.name,
          location: formData.location,
          phone: formData.phone.trim(),
          newPassword: formData.newPassword || undefined,
          currentPassword: formData.newPassword ? formData.currentPassword : undefined,
        })
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (res.status === 403 && /current password/i.test(String(data.error))) {
          setPwErr('Current password is incorrect.');
        }
        throw new Error(data.error || 'Failed to update profile.');
      }

      if (data.reauth) {
        toast.success('Password changed. Please sign in again.');
        setFormData(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
        // Short pause so the message can be read before the redirect.
        setTimeout(() => { window.location.href = '/login'; }, 1500);
        return;
      }
      await refreshUser();
      setFormData(prev => ({ ...prev, currentPassword: '', newPassword: '', confirmPassword: '' }));
      toast.success('Profile updated successfully!');
    } catch (err: any) {
      toast.error('Update Failed', { description: err?.message && !/fetch|network/i.test(err.message) ? err.message : friendlyError(err, 'Could not save profile changes.') });
    } finally {
      setLoading(false);
    }
  };

  const getRoleBadge = () => {
    switch (user?.role) {
      case 'admin':
        return <Badge className="bg-secondary text-foreground border border-border text-xs font-medium ">Admin</Badge>;
      case 'health-worker':
        return <Badge className="bg-secondary text-foreground border border-border text-xs font-medium ">Health worker</Badge>;
      case 'public-user':
        return <Badge className="bg-secondary text-foreground border border-border text-xs font-medium ">Community member</Badge>;
      default:
        return <Badge className="bg-muted text-muted-foreground border border-border text-xs font-semibold ">User</Badge>;
    }
  };

  return (
    <ProtectedRoute>
      <div className="space-y-8 max-w-5xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-semibold tracking-tight break-words">{user?.name}</h1>
            <p className="text-sm text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">{user?.email} {getRoleBadge()}</p>
          </div>
          <div className="flex gap-2">
            <Button onClick={handleSave} disabled={loading}>{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} {loading ? 'Saving…' : 'Save changes'}</Button>
          </div>
        </header>

        <div className="grid lg:grid-cols-2 gap-x-12 gap-y-8 items-start">
        <section className="space-y-4">
          <h2 className="text-base font-semibold">Your details</h2>
          <div className="grid gap-4">
            <div className="space-y-1.5"><Label htmlFor="name" className="text-sm font-medium">Full name</Label><Input id="name"  value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className="h-11"  /></div>
            <div className="space-y-1.5"><Label htmlFor="email" className="text-sm font-medium">Email (cannot be changed)</Label><Input id="email" type="email" value={formData.email} disabled className="h-11" /></div>
            <div className="space-y-1.5"><Label htmlFor="location" className="text-sm font-medium">Location</Label><Input id="location" placeholder="Town or district (optional)" value={formData.location} onChange={(e) => setFormData({ ...formData, location: e.target.value })} className="h-11"  /></div>
            <div className="space-y-1.5"><Label htmlFor="phone" className="text-sm font-medium">Phone number</Label><Input id="phone" type="tel" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} className="h-11" placeholder="Optional" maxLength={20} aria-invalid={!!phoneErr} />{phoneErr && <p role="alert" className="text-sm text-destructive">{phoneErr}</p>}</div>
          </div>
        </section>

        {editing && (
          <section className="space-y-4">
            <h2 className="text-base font-semibold">Change password</h2>
            <p className="text-sm text-muted-foreground">Leave these empty to keep your current password.</p>
            <div className="space-y-4 max-w-sm">
              <div className="space-y-1.5"><Label htmlFor="currentPassword" className="text-sm font-medium">Current password</Label><Input id="currentPassword" type="password" autoComplete="current-password" value={formData.currentPassword} onChange={(e) => { setPwErr(''); setFormData({ ...formData, currentPassword: e.target.value }); }} className="h-11" aria-invalid={!!pwErr} />{pwErr && <p role="alert" className="text-sm text-destructive">{pwErr}</p>}</div>
              <div className="space-y-1.5"><Label htmlFor="newPassword" className="text-sm font-medium">New password</Label><Input id="newPassword" type="password" autoComplete="new-password" value={formData.newPassword} onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })} className="h-11" /><PasswordStrengthIndicator password={formData.newPassword} /></div>
              <div className="space-y-1.5"><Label htmlFor="confirmPassword" className="text-sm font-medium">Confirm new password</Label><Input id="confirmPassword" type="password" autoComplete="new-password" value={formData.confirmPassword} onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })} className="h-11" /></div>
            </div>
          </section>
        )}
        <div className="lg:col-span-2">
          <Button onClick={handleSave} disabled={loading} size="lg">{loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} {loading ? 'Saving…' : 'Save changes'}</Button>
        </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
