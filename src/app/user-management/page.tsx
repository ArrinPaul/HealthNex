"use client";

import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { PageHeader } from '@/components/ui/page-header';
import UserManagement from '@/components/admin/UserManagement';

export default function UserManagementPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <div className="space-y-6">
        <PageHeader eyebrow="Admin" title="Access Management" description="Monitor and assign roles across the HealthNex network." />

        <UserManagement />
      </div>
    </ProtectedRoute>
  );
}
