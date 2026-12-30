"use client";

import { useState } from 'react';
import { useAuth, UserRole } from '@/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, Stethoscope, MapPin, Upload, FileText, Lock, BellRing, ClipboardCheck } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import { PasswordInput } from '@/components/ui/PasswordInput';
import PasswordStrengthIndicator from '@/components/ui/PasswordStrengthIndicator';
import { validatePassword } from '@/lib/passwordValidation';
import { toast } from 'sonner';
import { validateAccountStep } from '@/lib/registerValidation';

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

  const [formError, setFormError] = useState<string | null>(null);

  const handleNext = () => {
    if (step === 1) {
      const problem = validateAccountStep(name, email);
      setFormError(problem);
      if (problem) return;
    }
    if (step === 2 && role === 'health-worker') {
      setStep(3);
    } else {
      setStep(step + 1);
    }
  };
  const handleBack = () => { setFormError(null); setStep(step - 1); };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Enter on step 1 (or step 2 for health workers) moves to the next step instead of submitting.
    if (step === 1 || (step === 2 && role === 'health-worker')) { handleNext(); return; }
    setFormError(null);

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
      const msg = error?.message || 'Could not create account. Please try again.';
      setFormError(msg);
      toast.error('Registration Failed', { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { value: 'public-user', label: 'Citizen', icon: Users, desc: 'Report water and health problems and get alerts for your area.' },
    { value: 'health-worker', label: 'Health worker', icon: Stethoscope, desc: 'Check reports and send alerts. An administrator must approve your credentials first.' }
  ];

  return (
    <AuthShell
      headline="Join your region's health network."
      lead="Every report from a citizen or a health worker helps the people who respond."
      points={[
        { icon: BellRing, title: 'Get alerts for your area', text: 'Hear about outbreaks and unsafe water near you as soon as health workers confirm them.' },
        { icon: ClipboardCheck, title: 'Health workers are verified', text: 'Health worker access starts after an administrator reviews your credentials.' },
        { icon: Lock, title: 'Your documents stay private', text: 'Credential files are stored privately and can only be opened by administrators.' },
      ]}
    >
        <div className="w-full space-y-8">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground tabular-nums">Step {step} of {role === 'health-worker' ? 3 : 2}</p>
            <h1 className="text-2xl tracking-tight text-foreground">
              {step === 1 ? 'Create your account' : step === 2 ? 'Choose your role' : 'Verify your credentials'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {step === 1 ? 'Your name and email address.' : step === 2 ? 'Set a password, pick a role and tell us where you are.' : 'Upload proof that you work in health care.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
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
                    <Label htmlFor="name" className="font-mono text-xs font-semibold text-muted-foreground">Full name</Label>
                    <Input
                      id="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                      placeholder="Your full name"
                      className="h-11 text-base md:text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="font-mono text-xs font-semibold text-muted-foreground">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="name@example.org"
                      className="h-11 text-base md:text-sm"
                    />
                  </div>
                  <div className="pt-2">
                    {formError && <p role="alert" className="mb-3 text-sm text-destructive">{formError}</p>}
                    <Button type="button" onClick={handleNext} className="h-11 w-full text-sm">
                      Continue
                    </Button>
                    <p className="mt-3 text-sm text-muted-foreground">
                      By creating an account you agree to how we use your data, explained in our{' '}
                      <Link href="?legal=privacy" scroll={false} className="underline underline-offset-2">privacy policy</Link>.
                    </p>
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
                      <Label htmlFor="password" className="font-mono text-xs font-semibold text-muted-foreground">Password</Label>
                      <PasswordInput
                        id="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                        className="h-11 text-base md:text-sm"
                      />
                      <PasswordStrengthIndicator password={password} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="confirm" className="font-mono text-xs font-semibold text-muted-foreground">Confirm password</Label>
                      <Input
                        id="confirm"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                        placeholder="••••••••••••"
                        className="h-11 text-base md:text-sm"
                      />
                    </div>
                    <div className="space-y-2 pt-1">
                      <Label className="font-mono text-xs font-semibold text-muted-foreground">Role</Label>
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
                              <div className="font-medium text-sm text-foreground">{r.label}</div>
                              <p className="text-sm text-muted-foreground mt-0.5 leading-snug">{r.desc}</p>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5 pt-1">
                      <Label htmlFor="location" className="font-mono text-xs font-semibold text-muted-foreground">District or area</Label>
                      <div className="relative">
                        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                        <Input
                          id="location"
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          required
                          placeholder="e.g. Pune Rural, Maharashtra"
                          className="h-11 pl-9 text-base md:text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {formError && <p role="alert" className="text-sm text-destructive break-words">{formError}</p>}
                  <div className="flex items-center justify-between gap-4 pt-3 border-t border-border/50">
                    <button type="button" onClick={handleBack} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      Back
                    </button>
                    {role === 'health-worker' ? (
                      <Button type="button" onClick={handleNext} className="h-11 px-6 text-sm">
                        Continue
                      </Button>
                    ) : (
                      <Button 
                        type="submit" 
                        className="h-11 px-6 text-sm" 
                        disabled={loading}
                      >
                        {loading ? 'Creating account…' : 'Create account'}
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
                        <h4 className="font-medium text-sm text-foreground">Upload your credentials</h4>
                        <p className="text-sm text-muted-foreground">Medical registration, state health council ID or a letter from your institution</p>
                      </div>
                      {verificationFile && (
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/20 rounded-md text-emerald-600 dark:text-emerald-400 text-xs mt-2">
                          <FileText className="w-3.5 h-3.5" />
                          <span className="truncate max-w-xs">{verificationFile}</span>
                        </div>
                      )}
                    </div>
                    
                    <div className="text-sm text-muted-foreground leading-relaxed">
                      Your documents are stored privately. You get health worker access after an administrator approves them.
                    </div>
                  </div>

 {formError && <p role="alert" className="text-sm text-destructive break-words">{formError}</p>}
                  <div className="flex items-center justify-between gap-4 pt-3 border-t border-border/50">
                    <button type="button" onClick={handleBack} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      Back
                    </button>
                    <Button 
                      type="submit" 
                      className="h-11 px-6 text-sm" 
                      disabled={loading}
                    >
                      {loading ? 'Submitting…' : 'Submit for review'}
                    </Button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </form>

          <p className="text-sm text-muted-foreground">
            Already registered?{' '}
            <Link href="/login" className="text-primary font-medium hover:underline">Sign in</Link>.
          </p>
        </div>
    </AuthShell>
  );
}
