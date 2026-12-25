"use client";

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { Eye, EyeOff, MapPinned, ShieldCheck, WifiOff } from 'lucide-react';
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
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      // ProtectedRoute handles onboarding/pending-approval/dashboard routing
      // Go back to the page the user wanted, but only to a path on this site.
      const wanted = new URLSearchParams(window.location.search).get('callbackUrl');
      // Parsing against our own origin turns tricks like "/\\evil.com" into another origin, which we reject.
      const target = new URL(wanted || '/dashboard', window.location.origin);
      window.location.assign(target.origin === window.location.origin ? target.pathname + target.search + target.hash : '/dashboard');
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
          <h1 className="text-2xl tracking-tight text-foreground">Sign in</h1>
          <p className="text-sm text-muted-foreground">Use the email you registered with.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="email" className="font-mono text-xs font-semibold text-muted-foreground">Email</Label>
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
            <Label htmlFor="password" className="font-mono text-xs font-semibold text-muted-foreground">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="h-11 pr-12 text-base md:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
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
