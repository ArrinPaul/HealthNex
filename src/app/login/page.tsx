"use client";

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { MapPinned, ShieldCheck, WifiOff } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import { toast } from 'sonner';

const POINTS = [
  { icon: MapPinned, title: 'Report problems early', text: 'Tell health workers about unsafe water, illness or an outbreak near you, with your location.' },
  { icon: ShieldCheck, title: 'Checked by health workers', text: 'Verified health workers review reports before an alert goes out to your area.' },
  { icon: WifiOff, title: 'Works on weak connections', text: 'Pages you have already opened stay available when your connection drops.' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      // ProtectedRoute handles onboarding/pending-approval/dashboard routing
      window.location.href = '/dashboard';
    } catch (error: any) {
      console.error('Login failed:', error);
      setError(error?.message || 'Check your email and password and try again.');
      toast.error('Could not sign in', { description: error?.message || 'Check your email and password and try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      headline="Local health signals, checked and acted on."
      lead="HealthNex connects citizens, health workers and health officials in one place."
      points={POINTS}
    >
      <div className="space-y-8">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Sign in</h1>
          <p className="text-sm text-muted-foreground">Use the email you registered with.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium text-foreground">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="name@example.org"
              className="h-11 text-base md:text-sm"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password" className="text-sm font-medium text-foreground">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="h-11 text-base md:text-sm"
            />
          </div>
          {error && <p role="alert" className="text-sm text-destructive break-words">{error}</p>}
          <Button type="submit" className="w-full h-11 text-sm" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>

        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            Forgot your password? <Link href="/help" className="text-primary font-medium hover:underline">Contact support</Link>.
          </p>
          <p>
            New here? <Link href="/register" className="text-primary font-medium hover:underline">Create an account</Link>.
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
