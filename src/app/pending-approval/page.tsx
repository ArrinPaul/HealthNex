"use client";

import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { ShieldCheck, Mail, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';

export default function PendingApprovalPage() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  if (user?.verificationStatus === 'rejected') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="sheet w-full max-w-md space-y-6 bg-card p-6 sm:p-8">
          <div>
            <h1 className="text-2xl tracking-tight">Your health worker request was not approved</h1>
            <p className="text-sm text-muted-foreground mt-2">
              Your health worker request was not approved. You can keep using HealthNex as a citizen. Contact support if you think this is a mistake.
            </p>
            {user.verificationNote && <p className="text-sm mt-3 border-l-2 pl-3">Reason given: {user.verificationNote}</p>}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <Button className="sm:flex-1" onClick={() => router.push('/dashboard')}>Continue as a citizen</Button>
            <Button variant="outline" className="sm:flex-1 gap-2" onClick={handleLogout}><LogOut className="w-4 h-4" /> Sign out</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="sheet w-full max-w-md space-y-6 bg-card p-6 sm:p-8">
        <div>
          <h1 className="text-2xl tracking-tight">Your account is waiting for approval</h1>
          <p className="text-sm text-muted-foreground mt-2">
            Thanks{user?.name ? `, ${user.name}` : ''}. An administrator needs to check your details before you can use the dashboard. This usually takes one to two days.
          </p>
        </div>
        <ul className="space-y-4 border-y border-dashed py-5 text-sm">
          <li className="flex gap-3"><ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" /><span>{user?.hasVerificationDoc ? 'We review your role and the documents you uploaded.' : 'We will review your request.'}</span></li>
          <li className="flex gap-3"><Mail className="w-4 h-4 mt-0.5 shrink-0 text-muted-foreground" /><span>Once approved, you can report cases, view alerts and use community reports. Until then, health education is open to you.</span></li>
        </ul>
        <div className="flex flex-col sm:flex-row gap-2">
          <Button className="sm:flex-1" onClick={() => router.push('/education')}>Open health education</Button>
          <Button variant="outline" className="sm:flex-1 gap-2" onClick={handleLogout}><LogOut className="w-4 h-4" /> Sign out</Button>
        </div>
      </div>
    </div>
  );
}
