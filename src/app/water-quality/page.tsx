"use client";

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useAuth } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import WaterSearch from '@/components/water/WaterSearch';
import WaterResults from '@/components/water/WaterResults';
import { motion } from 'framer-motion';

export default function WaterQualityPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const trackUsage = useMutation(api.usage.trackUsage as any);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);

  const handleResults = (data: any) => {
    setResults(data);
    if (data && token) {
      trackUsage({ token, feature: 'water_quality', status: 'success' }).catch(() => {});
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin', 'health-worker']}>
      <div className="flex flex-col gap-6 animate-in fade-in duration-500 relative">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Water quality</h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">Enter a place to estimate water contamination risk from current rain, humidity and temperature (Open-Meteo). This is an estimate, not a lab test of the water.</p>
        </header>

        {/* Search */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <WaterSearch
            onResults={handleResults}
            loading={loading}
            setLoading={setLoading}
          />
        </motion.div>

        {/* Dynamic Results */}
        {results && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col gap-4"
          >
            <WaterResults results={results} />
          </motion.div>
        )}

      </div>
    </ProtectedRoute>
  );
}
