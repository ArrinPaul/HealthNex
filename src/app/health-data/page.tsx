"use client";

import { useTranslation } from 'react-i18next';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import HealthReportForm from '@/components/health/HealthReportForm';
import HealthReportsList from '@/components/health/HealthReportsList';

import { motion } from 'framer-motion';
import { ActivitySquare, FileText, PlusCircle } from 'lucide-react';

export default function HealthDataPage() {
  const { t } = useTranslation();

  return (
    <ProtectedRoute allowedRoles={['admin', 'health-worker']}>
      <div className="space-y-8 pb-10">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">{t('healthData')}</h1>
          <p className="text-muted-foreground text-sm mt-1 max-w-2xl">
            Upload a patient report or type in the details. We read the values from the document and you check them before saving.
          </p>
        </header>

        <Tabs defaultValue="submit" className="space-y-8">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger 
              value="submit"
              className="rounded-lg px-6 h-9 transition-all flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              {t('submitReport')}
            </TabsTrigger>
            <TabsTrigger 
              value="reports"
              className="rounded-lg px-6 h-9 transition-all flex items-center gap-2"
            >
              <FileText className="w-4 h-4" />
              {t('viewReports')}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="submit" className="focus-visible:outline-none focus-visible:ring-0">
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }}>
              <HealthReportForm />
            </motion.div>
          </TabsContent>

          <TabsContent value="reports" className="focus-visible:outline-none focus-visible:ring-0">
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }}>
              <HealthReportsList />
            </motion.div>
          </TabsContent>
        </Tabs>
      </div>
    </ProtectedRoute>
  );
}
