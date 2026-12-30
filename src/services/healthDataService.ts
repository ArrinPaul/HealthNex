// Real-time health data service using Convex
// Standardized on Convex as the primary backend

import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useAuth, isAccountApproved } from "@/contexts/AuthContext";

const EMPTY_ARRAY: any[] = [];

// Convex-based hooks
export const useHealthData = (token: string | null) => {
  // Admins get every user's records; everyone else gets their own (rule lives in getAllHealthData).
  const data = useQuery(api.healthData.getAllHealthData, token ? { token } : "skip");
  return data || EMPTY_ARRAY;
};

export const useDiseaseData = (region?: string) => {
  // undefined while loading, so screens can tell "still loading" from "no records".
  return useQuery(api.diseases.getDiseaseOutbreaks, { region });
};

export const useAlerts = () => {
  const data = useQuery(api.alerts.getActiveAlerts, {});
  return data || EMPTY_ARRAY;
};

export const useDashboardAggregates = () => {
  const { token, user } = useAuth();
  // Mirrors stats.getDashboardAggregates: public users qualify immediately;
  // only an outstanding health-worker request holds access back. Querying
  // without qualifying makes Convex throw, surfacing a full-page exception.
  const canView = isAccountApproved(user);
  const data = useQuery(
    api.stats.getDashboardAggregates,
    token && canView ? { token } : "skip"
  );
  return data;
};

export const useGlobalInstitutionalData = (type: string = "outbreak_global") => {
  const data = useQuery(api.externalData.getGlobalStats, { type });
  return data;
};

export const useAddHealthData = () => {
  const addData = useMutation(api.healthData.addHealthData);
  return addData;
};

export const useDeleteHealthData = () => {
  const deleteData = useMutation(api.healthData.deleteHealthData);
  return deleteData;
};

export const useReportDisease = () => {
  const report = useMutation(api.diseases.reportDisease);
  return report;
};

export const usePendingOutbreaks = () => {
  const { token, user } = useAuth();
  const isStaff = user?.role === 'admin' || user?.role === 'health-worker';
  const data = useQuery(api.diseases.getPendingOutbreaks, token && isStaff ? { token } : "skip");
  return data || EMPTY_ARRAY;
};

export const useApprovePending = () => {
  const approve = useMutation(api.diseases.approvePendingOutbreak as any);
  return approve;
};
