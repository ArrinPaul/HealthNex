"use client";

import { PageHeader } from '@/components/ui/page-header';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import UsageStats from '@/components/admin/UsageStats';
import SupportTicketsList from '@/components/admin/SupportTicketsList';
import VerificationQueue from '@/components/admin/VerificationQueue';
import UserManagement from '@/components/admin/UserManagement';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart3, Users, ShieldCheck, MessageSquare } from 'lucide-react';

export default function AdminPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <div className="space-y-6 min-w-0">
        <PageHeader eyebrow="Admin" title="Administration" description="Manage users, verification requests, and system activity." />

        <Tabs defaultValue="overview" className="space-y-6 min-w-0">
          <TabsList className="w-full justify-start overflow-x-auto h-auto bg-transparent p-0 rounded-none border-b-2 border-border gap-0">
            <TabsTrigger value="overview" className="gap-2 min-h-11 rounded-none font-mono -mb-0.5 border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary">
              <BarChart3 className="w-4 h-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="users" className="gap-2 min-h-11 rounded-none font-mono -mb-0.5 border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary">
              <Users className="w-4 h-4" />
              Users
            </TabsTrigger>
            <TabsTrigger value="verification" className="gap-2 min-h-11 rounded-none font-mono -mb-0.5 border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary">
              <ShieldCheck className="w-4 h-4" />
              Verification
            </TabsTrigger>
            <TabsTrigger value="tickets" className="gap-2 min-h-11 rounded-none font-mono -mb-0.5 border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary">
              <MessageSquare className="w-4 h-4" />
              Tickets
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview">
            <UsageStats />
          </TabsContent>

          <TabsContent value="users">
            <UserManagement />
          </TabsContent>

          <TabsContent value="verification">
            <VerificationQueue />
          </TabsContent>

          <TabsContent value="tickets">
            <SupportTicketsList />
          </TabsContent>
        </Tabs>
      </div>
    </ProtectedRoute>
  );
}
