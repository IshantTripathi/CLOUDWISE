'use client';

import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { DEFAULT_WORKLOAD } from '@/config/cloudwise.config';
import { runFullEstimate } from '@/lib/estimator';
import { EstimateResponse, WorkloadInput } from '@/types/cloudwise';

interface WorkloadContextValue {
  workload: WorkloadInput;
  setWorkload: React.Dispatch<React.SetStateAction<WorkloadInput>>;
  estimate: EstimateResponse;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const initialWorkload: WorkloadInput = {
  name: DEFAULT_WORKLOAD.name,
  description: DEFAULT_WORKLOAD.description,
  users: DEFAULT_WORKLOAD.users,
  avgRps:
    Math.round(
      (DEFAULT_WORKLOAD.hourlyTraffic.reduce((s, v) => s + v, 0) / 24) * 100
    ) / 100,
  storageGb: DEFAULT_WORKLOAD.storageGb,
  dataTransferOutGb: DEFAULT_WORKLOAD.dataTransferOutGb,
  needsOsControl: DEFAULT_WORKLOAD.needsOsControl,
  dataOnCampus: DEFAULT_WORKLOAD.dataOnCampus,
  workloadType: DEFAULT_WORKLOAD.workloadType,
  preferredVmSize: DEFAULT_WORKLOAD.preferredVmSize,
  hourlyTraffic: [...DEFAULT_WORKLOAD.hourlyTraffic],
};

const WorkloadContext = createContext<WorkloadContextValue | undefined>(undefined);

export function WorkloadProvider({ children }: { children: React.ReactNode }) {
  const [workload, setWorkload] = useState<WorkloadInput>(initialWorkload);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('cw-theme') : null;
    if (stored === 'dark' || stored === 'light') {
      setTheme(stored);
      document.documentElement.classList.toggle('dark', stored === 'dark');
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('cw-theme', next);
        document.documentElement.classList.toggle('dark', next === 'dark');
      }
      return next;
    });
  };

  const estimate = useMemo(() => runFullEstimate(workload), [workload]);

  return (
    <WorkloadContext.Provider value={{ workload, setWorkload, estimate, theme, toggleTheme }}>
      {children}
    </WorkloadContext.Provider>
  );
}

export function useWorkload() {
  const ctx = useContext(WorkloadContext);
  if (!ctx) {
    throw new Error('useWorkload must be used within WorkloadProvider');
  }
  return ctx;
}
