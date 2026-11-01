"use client";

import { useState } from 'react';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Stethoscope, MapPin, CheckCircle2, Upload, FileText, ShieldAlert, Radio } from 'lucide-react';
import ThemeToggle from '@/components/layout/ThemeToggle';
import Logo from '@/components/layout/Logo';
import { PasswordInput } from '@/components/ui/PasswordInput';
import PasswordStrengthIndicator from '@/components/ui/PasswordStrengthIndicator';
import { validatePassword } from '@/lib/passwordValidation';
import { toast } from 'sonner';

export default function RegisterPage() {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('public-user');
  const [location, setLocation] = useState('');
  const [verificationFile, setVerificationFile] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const router = useRouter();

  const handleNext = () => {
    if (step === 2 && role === 'health-worker') {
      setStep(3);
    } else {
      setStep(step + 1);
    }
  };
  const handleBack = () => setStep(step - 1);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (role === 'health-worker' && !verificationFile) {
      toast.error('Verification credentials required', { description: 'Please upload verification documents for Health Professional registration.' });
      return;
    }

    const { isValid } = validatePassword(password);
    if (!isValid) {
      toast.error('Weak password', { description: 'Password does not meet the security criteria.' });
      return;
    }
    
    if (password !== confirmPassword) {
      toast.error('Password mismatch', { description: 'Passwords do not match.' });
      return;
    }

    setLoading(true);
    try {
      await register(name, email, password, role, location, verificationFile || undefined);
      if (role === 'health-worker' && selectedFile) {
        try {
          const credData = new FormData();
          credData.append('file', selectedFile);
          await fetch('/api/user/credentials', {
            method: 'POST',
            body: credData,
          });
        } catch (uploadErr) {
          console.warn('Initial credential upload deferred:', uploadErr);
        }
      }
      router.push('/education');
    } catch (error: any) {
      console.error('Registration failed:', error);
      toast.error('Registration Failed', { description: error?.message || 'Could not create account. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { value: 'public-user', label: 'Public Citizen Access', icon: Users, desc: 'Decentralized symptom logging, water alerts, and local triage' },
    { value: 'health-worker', label: 'Field Health Worker', icon: Stethoscope, desc: 'Clinical verification, outbreak escalation, and sensory nodes' }
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background overflow-hidden relative">
      {/* Swiss Editorial Institutional Side */}
      <div className="hidden md:flex flex-1 relative flex-col justify-between p-12 lg:p-16 bg-zinc-950 border-r border-border/40 text-zinc-100">
        <div className="space-y-12 max-w-lg">
          <Logo size="xl" className="text-white" />

          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-zinc-900 border border-zinc-800 text-[11px] font-medium text-zinc-400">
              Community Health Infrastructure
            </div>
            <h2 className="text-3xl lg:text-4xl font-semibold tracking-tight text-white leading-tight">
              Join the regional surveillance network.
            </h2>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Every citizen and clinician acts as an observational sensor node. Help protect communities through coordinated ground reporting.
            </p>
          </div>

          <div className="space-y-4 pt-4 border-t border-zinc-800/80">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 mt-0.5 text-zinc-300">
                <Radio className="w-4 h-4 text-sky-400" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-zinc-200">Decentralized Triage</h4>
                <p className="text-[11px] text-zinc-400 leading-normal">
                  Community-level water quality reports and cluster alerts processed instantly via zero-latency cloud queries.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 mt-0.5 text-zinc-300">
                <ShieldAlert className="w-4 h-4 text-emerald-400" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-zinc-200">Institutional Credential Gating</h4>
                <p className="text-[11px] text-zinc-400 leading-normal">
                  Health Professional tier requires institutional credential verification reviewed by registered public health admins.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 mt-0.5 text-zinc-300">
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-zinc-200">Zero-Leakage Privacy Policy</h4>
                <p className="text-[11px] text-zinc-400 leading-normal">
                  Credential storage strictly authenticated via server-side streaming proxies with no public blob URLs.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-zinc-900 flex items-center justify-between text-[11px] text-zinc-500 font-mono">
          <span>Identity Verification Protocol · v2.4</span>
          <span>Convex Zero-Trust</span>
        </div>
      </div>

      {/* Form Side */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-12 lg:p-24 relative overflow-y-auto bg-background">
        <div className="absolute top-8 right-8 flex items-center gap-6">
          <ThemeToggle />
          <Button asChild variant="ghost" className="text-xs font-medium">
            <Link href="/">Back to Home</Link>
          </Button>
        </div>

        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md space-y-6 py-8"
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-secondary text-secondary-foreground">
                Step {step} of {role === 'health-worker' ? 3 : 2}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {step === 1 ? 'Create Account' : step === 2 ? 'Profile & Tier' : 'Professional Verification'}
            </h1>
            <p className="text-xs text-muted-foreground">
              {step === 1 ? 'Provide your baseline account credentials.' : step === 2 ? 'Select your operational role and location.' : 'Upload official institutional or medical accreditation.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6 p-6 rounded-xl border border-border/70 bg-card/50 shadow-sm">
            <AnimatePresence mode="wait">
              {step === 1 && (
                <motion.div 
                  key="step1"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 12 }}
                  className="space-y-4"
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-xs font-medium">Full Name</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Jane Doe"
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-xs font-medium">Email Address</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="jane@organization.org"
                      className="h-10 rounded-lg text-xs"
                    />
                  </div>
                  <div className="text-right pt-2">
                    <Button type="button" onClick={handleNext} className="h-9 px-5 rounded-lg text-xs font-medium">
                      Continue to Role
                    </Button>
                  </div>
                </motion.div>
              )}

              {step === 2 && (
                <motion.div 
                  key="step2"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  className="space-y-4"
                >
                  <div className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="password" className="text-xs font-medium">Password</Label>
                      <PasswordInput
                        id="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="h-10 rounded-lg text-xs"
                      />
                      <PasswordStrengthIndicator password={password} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="confirm" className="text-xs font-medium">Confirm Password</Label>
                      <Input
                        id="confirm"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        placeholder="••••••••••••"
                        className="h-10 rounded-lg text-xs"
                      />
                    </div>
                    <div className="space-y-2 pt-1">
                      <Label className="text-xs font-medium">Select Operational Role</Label>
                      <div className="grid gap-2">
                        {roles.map((r) => (
                          <button
                            key={r.value}
                            type="button"
                            onClick={() => setRole(r.value as UserRole)}
                            className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                              role === r.value 
                                ? 'bg-primary/5 border-primary shadow-xs' 
                                : 'bg-background border-border/80 hover:border-border'
                            }`}
                          >
                            <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${role === r.value ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                              <r.icon className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="font-semibold text-xs text-foreground">{r.label}</div>
                              <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{r.desc}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <Label htmlFor="location" className="text-xs font-medium">Operational Location / District</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="location"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          required
                          placeholder="District / Zone (e.g. Pune Rural, Maharashtra)"
                          className="h-10 pl-9 rounded-lg text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-3 border-t border-border/50">
                    <button type="button" onClick={handleBack} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                      Back
                    </button>
                    {role === 'health-worker' ? (
                      <Button type="button" onClick={handleNext} className="h-9 px-5 rounded-lg text-xs font-medium">
                        Continue to Credentialing
                      </Button>
                    ) : (
                      <Button 
                        type="submit" 
                        className="h-9 px-5 rounded-lg text-xs font-medium" 
                        disabled={loading}
                      >
                        {loading ? 'Registering...' : 'Create Citizen Account'}
                      </Button>
                    )}
                  </div>
                </motion.div>
              )}

              {step === 3 && role === 'health-worker' && (
                <motion.div 
                  key="step3"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  className="space-y-4"
                >
                  <div className="space-y-3">
                    <div className="p-6 rounded-lg border border-dashed border-border bg-muted/20 text-center space-y-2 hover:border-primary/60 transition-colors cursor-pointer relative group">
                      <input 
                        type="file" 
                        className="absolute inset-0 opacity-0 cursor-pointer" 
                        onChange={(e) => {
                          const file = e.target.files?.[0] || null;
                          setSelectedFile(file);
                          setVerificationFile(file ? file.name : null);
                        }}
                      />
                      <Upload className="w-7 h-7 text-primary mx-auto" />
                      <div>
                        <h4 className="font-medium text-xs text-foreground">Upload Clinical Credentials</h4>
                        <p className="text-[11px] text-muted-foreground">Medical Registration, State Health Council ID, or Institutional Authorization</p>
                      </div>
                      {verificationFile && (
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-md text-emerald-600 dark:text-emerald-400 text-xs mt-2">
                          <FileText className="w-3.5 h-3.5" />
                          <span className="truncate max-w-xs">{verificationFile}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="p-3 rounded-lg bg-muted/30 border border-border/60 text-[11px] text-muted-foreground leading-relaxed">
                      All submitted credentials are encrypted and subjected to institutional verification. Health Professional privileges will be granted upon administrator sign-off.
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 pt-3 border-t border-border/50">
                    <button type="button" onClick={handleBack} className="text-xs text-muted-foreground hover:text-foreground transition-colors">
                      Back
                    </button>
                    <Button 
                      type="submit" 
                      className="h-9 px-5 rounded-lg text-xs font-medium" 
                      disabled={loading}
                    >
                      {loading ? 'Submitting Credentials...' : 'Submit for Verification'}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          <div className="pt-2 text-center">
            <p className="text-xs text-muted-foreground">
              Already registered?{' '}
              <Link href="/login" className="text-primary font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
