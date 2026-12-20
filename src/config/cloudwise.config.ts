export type VmSizeKey = 'small' | 'medium' | 'large';
export type WorkloadType =
  | 'custom_web_app'
  | 'erp_portal'
  | 'delivery_realtime'
  | 'ready_made_saas'
  | 'campus_research'
  | 'high_security_system';

export interface VmSpec {
  key: VmSizeKey;
  label: string;
  vcpu: number;
  ramGb: number;
  hourlyRateInr: number;
  capacityRps: number;
}

export interface WorkloadTemplate {
  id: string;
  name: string;
  description: string;
  workloadType: WorkloadType;
  users: number;
  storageGb: number;
  dataTransferOutGb: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
  preferredVmSize: VmSizeKey;
  hourlyTraffic: number[];
}

/**
 * ABES Cloud Hackathon 2026 — Problem 2 (CloudWise)
 * Single source of truth for all System Parameters and Rate Card values.
 * Changing any value here automatically updates calculations, UI, and API outputs.
 */
export const SYSTEM_PARAMETERS = {
  targetUtilization: 0.7, // 70% per instance
  minInstances: 1, // Minimum 1 instance at every hour
  scaleUpDelayHours: 1, // 1 hour: new instances serve traffic only from the next hour
  daysPerMonth: 30,
  hoursPerDay: 24,
  hoursPerMonth: 720, // 30 * 24
} as const;

export const ABES_RATE_CARD = {
  currency: 'INR',
  currencySymbol: '₹',
  iaas: {
    small: {
      key: 'small',
      label: 'IaaS VM Small (2 vCPU, 4 GB)',
      vcpu: 2,
      ramGb: 4,
      hourlyRateInr: 4,
      capacityRps: 100,
    },
    medium: {
      key: 'medium',
      label: 'IaaS VM Medium (4 vCPU, 8 GB)',
      vcpu: 4,
      ramGb: 8,
      hourlyRateInr: 8,
      capacityRps: 200,
    },
    large: {
      key: 'large',
      label: 'IaaS VM Large (8 vCPU, 16 GB)',
      vcpu: 8,
      ramGb: 16,
      hourlyRateInr: 16,
      capacityRps: 400,
    },
  } as Record<VmSizeKey, VmSpec>,
  reservedDiscountRate: 0.4, // 40% off, charged for all 720 hours of the month
  paas: {
    label: 'PaaS App Instance',
    hourlyRateInr: 6,
    capacityRps: 150,
  },
  saas: {
    label: 'SaaS Subscription',
    monthlyRatePerUserInr: 150,
  },
  onPremise: {
    label: 'On-Premise Server (= VM Large)',
    upfrontCostInr: 240000, // ₹2,40,000 one-time
    amortizationMonths: 36, // over 36 months
    monthlyUpkeepInr: 3000, // ₹3,000/month power & upkeep
    capacityRps: 400,
  },
  storagePerGbMonthInr: 2, // ₹2 per GB-month
  dataTransferOutPerGbInr: 5, // ₹5 per GB
} as const;

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: 'college-erp',
    name: 'College ERP Portal',
    description:
      'Academic attendance, exam results, and fee management peaking sharply during college hours (9 AM – 5 PM).',
    workloadType: 'erp_portal',
    users: 1200,
    storageGb: 300,
    dataTransferOutGb: 250,
    needsOsControl: false,
    dataOnCampus: true,
    preferredVmSize: 'medium',
    hourlyTraffic: [
      15, 10, 8, 8, 10, 18, 35, 70, 140, 260, 340, 380,
      320, 290, 350, 310, 220, 150, 95, 75, 65, 50, 35, 22,
    ],
  },
  {
    id: 'food-delivery',
    name: 'Campus Food Delivery App',
    description:
      'Startup ordering platform with sharp lunch (12–2 PM) and dinner (7–10 PM) traffic spikes.',
    workloadType: 'delivery_realtime',
    users: 800,
    storageGb: 180,
    dataTransferOutGb: 420,
    needsOsControl: false,
    dataOnCampus: false,
    preferredVmSize: 'small',
    hourlyTraffic: [
      20, 12, 8, 6, 6, 10, 25, 65, 110, 90, 85, 190,
      360, 410, 240, 110, 95, 140, 290, 460, 490, 340, 170, 60,
    ],
  },
  {
    id: 'startup-saas',
    name: 'Startup CRM & Helpdesk (SaaS)',
    description:
      'Standard business workflow tool for a growing 80-person incubation startup needing zero infrastructure ops.',
    workloadType: 'ready_made_saas',
    users: 80,
    storageGb: 60,
    dataTransferOutGb: 90,
    needsOsControl: false,
    dataOnCampus: false,
    preferredVmSize: 'small',
    hourlyTraffic: [
      5, 4, 4, 4, 5, 8, 15, 30, 55, 85, 110, 120,
      105, 115, 110, 95, 80, 50, 30, 20, 15, 12, 8, 6,
    ],
  },
  {
    id: 'campus-research',
    name: 'Campus AI & Systems Lab',
    description:
      'Custom Linux kernel & containerized ML lab workloads requiring full root OS control and campus data residency.',
    workloadType: 'campus_research',
    users: 250,
    storageGb: 800,
    dataTransferOutGb: 150,
    needsOsControl: true,
    dataOnCampus: true,
    preferredVmSize: 'large',
    hourlyTraffic: [
      40, 35, 30, 30, 35, 45, 60, 90, 160, 240, 310, 350,
      330, 340, 380, 360, 320, 250, 190, 150, 120, 95, 70, 50,
    ],
  },
  {
    id: 'elearning-portal',
    name: 'E-Learning & Exam Platform',
    description:
      'Online video & quiz portal with evening study peaks and sudden quiz submission surges.',
    workloadType: 'custom_web_app',
    users: 2500,
    storageGb: 500,
    dataTransferOutGb: 900,
    needsOsControl: false,
    dataOnCampus: false,
    preferredVmSize: 'medium',
    hourlyTraffic: [
      30, 20, 15, 12, 15, 25, 50, 95, 160, 210, 240, 230,
      200, 195, 220, 260, 310, 390, 480, 560, 610, 520, 300, 110,
    ],
  },
];

export const DEFAULT_WORKLOAD = WORKLOAD_TEMPLATES[0];
