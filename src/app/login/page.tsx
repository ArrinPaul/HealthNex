"use client";

import { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Lock, Mail, ShieldCheck, Database, WifiOff } from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import Logo from '@/components/layout/Logo';
import { toast } from 'sonner';

export default function LoginPage() {
  const [email, setEmail] = useState('admin@test.com');
  const [password, setPassword] = useState('password');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(email, password);
      // ProtectedRoute handles onboarding/pending-approval/dashboard routing
      window.location.href = '/dashboard';
    } catch (error: any) {
      console.error('Login failed:', error);
      toast.error('Authentication Failed', { description: error?.message || 'Invalid email or password.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background overflow-hidden relative">
      {/* Swiss Editorial Institutional Side */}
      <div className="hidden md:flex flex-1 relative flex-col justify-between p-12 lg:p-16 bg-zinc-950 border-r border-border/40 text-zinc-100">
        <div className="space-y-12 max-w-lg">
          <Logo size="xl" className="text-white" />

          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400">
              Institutional Epidemiological Architecture
            </div>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-white leading-tight">
              Decentralized health surveillance &amp; coordinated emergency defense.
            </h2>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Standardizing ground-level community reporting, laboratory diagnostics, and regional outbreak intervention through real-time telemetry.
            </p>
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-800/80">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 mt-0.5 text-zinc-300">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-zinc-200">Edge Role-Based Access Control</h4>
                <p className="text-[11px] text-zinc-400 leading-normal">
                  Strictly partitioned privilege tiers for citizens, certified clinical field staff, and public health directors.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 mt-0.5 text-zinc-300">
                <Database className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-zinc-200">Convex Real-Time Synchronized State</h4>
                <p className="text-[11px] text-zinc-400 leading-normal">
                  Covering indexing across 13 schemas with verifiable audit chains and zero sensitive blob leakage.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 mt-0.5 text-zinc-300">
                <WifiOff className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-zinc-200">Serwist Offline Resilience</h4>
                <p className="text-[11px] text-zinc-400 leading-normal">
                  Precached application shells and deterministic offline fallbacks engineered for low-connectivity field operations.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-zinc-900 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>HealthNex Security Gateway · Online</span>
          </div>
          <span>v2.4.0</span>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 lg:p-24 relative bg-background">
        <div className="absolute top-8 right-8 flex items-center gap-6">
          <ThemeToggle />
          <Button asChild variant="ghost" className="text-xs font-medium hidden sm:flex">
            <Link href="/">Back to Home</Link>
          </Button>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md space-y-6"
        >
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">Sign In</h1>
            <p className="text-xs text-muted-foreground">Access your health surveillance and response portal.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 p-6 rounded-xl border border-border/70 bg-card/50 shadow-sm">
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-xs font-medium text-foreground">Institutional or Citizen Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="name@organization.org"
                    className="h-10 pl-9 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between items-center">
                  <Label htmlFor="password" className="text-xs font-medium text-foreground">Password</Label>
                  <Link href="#" className="text-[11px] text-primary hover:underline">Forgot password?</Link>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="••••••••••••"
                    className="h-10 pl-9 rounded-lg text-xs"
                  />
                </div>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-10 rounded-lg text-xs font-medium mt-2" 
              disabled={loading}
            >
              {loading ? 'Authenticating...' : 'Sign In'}
            </Button>
          </form>

          <div className="pt-2 text-center">
            <p className="text-xs text-muted-foreground">
              New to HealthNex?{' '}
              <Link href="/register" className="text-primary font-medium hover:underline">
                Register account
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
