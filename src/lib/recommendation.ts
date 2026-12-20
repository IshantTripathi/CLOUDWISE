import {
  AlternativeRecommendation,
  DeploymentModel,
  RecommendationResult,
  ServiceModel,
  TriggeredRule,
  WorkloadInput,
} from '@/types/cloudwise';

export interface RuleDocumentation {
  id: string;
  category: 'service' | 'deployment';
  priority: number;
  title: string;
  condition: string;
  outcome: string;
  rationale: string;
}

/**
 * Single source of truth for all recommendation rules.
 * Displayed directly on the "How We Decide" page and evaluated by recommendCloudModels().
 */
export const SERVICE_MODEL_RULES: RuleDocumentation[] = [
  {
    id: 'SM-1',
    category: 'service',
    priority: 1,
    title: 'OS-Level Control Override',
    condition: 'needsOsControl === true',
    outcome: 'IaaS',
    rationale:
      'When an application requires custom OS packages, kernel tuning, root SSH access, or specialized drivers, only IaaS provides full virtual machine control. This takes highest priority even if the workload is otherwise small or standard.',
  },
  {
    id: 'SM-2',
    category: 'service',
    priority: 2,
    title: 'Ready-to-Use Business Application',
    condition: 'workloadType === "ready_made_saas" && !needsOsControl && !dataOnCampus',
    outcome: 'SaaS',
    rationale:
      'For off-the-shelf workflows (CRM, helpdesk, collaboration) with no custom OS or campus-residency requirement, SaaS eliminates infrastructure management and delivers immediate time-to-value.',
  },
  {
    id: 'SM-3',
    category: 'service',
    priority: 3,
    title: 'Small-Team Turnkey Software Efficiency',
    condition: 'workloadType === "ready_made_saas" && dataOnCampus',
    outcome: 'PaaS (Conflict Resolution)',
    rationale:
      'Public SaaS cannot guarantee strict on-campus data residency. When ready-made SaaS conflicts with campus-only data rules, we fall back to PaaS (or self-hosted deployment) so data stays under institutional control.',
  },
  {
    id: 'SM-4',
    category: 'service',
    priority: 4,
    title: 'High-Throughput Custom Workload with Dedicated Scaling',
    condition: 'peakRps >= 600 && (workloadType === "high_security_system" || workloadType === "campus_research")',
    outcome: 'IaaS',
    rationale:
      'Heavy research or security-sensitive workloads exceeding 600 req/s benefit from VM-level network isolation, reserved instance discounts, and granular hardware sizing.',
  },
  {
    id: 'SM-5',
    category: 'service',
    priority: 5,
    title: 'Standard Custom Application (Default Cloud-Native)',
    condition: 'Custom web app, ERP, or delivery platform without OS-level control',
    outcome: 'PaaS',
    rationale:
      'For standard web/API applications where teams want to focus on code rather than patching servers, PaaS automates runtime scaling, OS updates, and deployments.',
  },
];

export const DEPLOYMENT_MODEL_RULES: RuleDocumentation[] = [
  {
    id: 'DM-1',
    category: 'deployment',
    priority: 1,
    title: 'Strict Campus Residency with Steady/Predictable Load',
    condition: 'dataOnCampus === true && peakToAvgRatio < 2.5 && users <= 1500',
    outcome: 'Private Cloud',
    rationale:
      'Sensitive institutional data must remain inside the campus network boundary, and because traffic spikes are moderate (< 2.5x average), a dedicated Private Cloud handles peak load without needing public cloud bursting.',
  },
  {
    id: 'DM-2',
    category: 'deployment',
    priority: 2,
    title: 'Campus Residency with High Burst Traffic or Large User Base',
    condition: 'dataOnCampus === true && (peakToAvgRatio >= 2.5 || users > 1500)',
    outcome: 'Hybrid Cloud',
    rationale:
      'Core databases and sensitive records stay on-campus (Private), while stateless frontend/API traffic bursts into Public Cloud during high-demand surges (e.g., exam results or registrations).',
  },
  {
    id: 'DM-3',
    category: 'deployment',
    priority: 3,
    title: 'Shared Academic / Research Consortium Workload',
    condition: 'dataOnCampus === false && (workloadType === "campus_research" || workloadType === "erp_portal") && users >= 200',
    outcome: 'Community Cloud',
    rationale:
      'Workloads shared across universities, academic departments, or educational consortiums with common compliance standards fit a Community Cloud where infrastructure costs and governance are shared.',
  },
  {
    id: 'DM-4',
    category: 'deployment',
    priority: 4,
    title: 'Elastic Startup / Internet-Facing Workload (Default)',
    condition: 'dataOnCampus === false',
    outcome: 'Public Cloud',
    rationale:
      'Startups and general internet applications gain maximum elasticity, pay-as-you-go pricing, zero upfront capital cost, and global reach on a Public Cloud.',
  },
];

const SERVICE_PROS_CONS: Record<ServiceModel, { pros: string[]; cons: string[] }> = {
  IaaS: {
    pros: [
      'Full OS, kernel, networking, and runtime control',
      'Supports Reserved Instances (40% off) and Mixed plans for predictable base load',
      'Easy lift-and-shift for legacy or specialized Linux/Windows workloads',
    ],
    cons: [
      'Team must manage OS patching, security hardening, and scaling policies',
      '1-hour VM scale-up delay can cause brief SLA breaches during sudden spikes',
      'Higher operational effort for a small student or startup team',
    ],
  },
  PaaS: {
    pros: [
      'Zero server or OS maintenance — developers focus purely on application code',
      'Built-in scaling (150 req/s per instance at ₹6/hr) and managed runtimes',
      'Fastest deployment pipeline for web apps, APIs, and startup MVPs',
    ],
    cons: [
      'No root OS access or custom kernel modules',
      'Potential platform vendor lock-in for managed services',
      'Less granular VM right-sizing compared to IaaS Small/Medium/Large tiers',
    ],
  },
  SaaS: {
    pros: [
      'Instant availability with zero infrastructure setup or maintenance',
      'Predictable per-user subscription pricing (₹150/user/month) with unlimited traffic capacity',
      'Automatic upgrades, backups, and high availability included',
    ],
    cons: [
      'Minimal customization beyond vendor-exposed settings',
      'Per-user pricing becomes expensive as user count grows into thousands',
      'Data resides in the vendor’s multi-tenant cloud (not suitable for strict on-campus residency)',
    ],
  },
};

const DEPLOYMENT_PROS_CONS: Record<DeploymentModel, { pros: string[]; cons: string[] }> = {
  'Public Cloud': {
    pros: [
      'Zero upfront hardware CapEx; pure pay-as-you-go OpEx',
      'Rapid elasticity for unpredictable lunch/dinner or exam traffic spikes',
      'Ideal for startups and student teams launching quickly',
    ],
    cons: [
      'Ongoing monthly operational expenditure can exceed on-prem over multi-year steady loads',
      'Data is hosted outside campus premises (shared multi-tenant infrastructure)',
    ],
  },
  'Private Cloud': {
    pros: [
      'Complete data residency and physical security inside the campus perimeter',
      'Predictable performance with zero noisy-neighbor interference',
      'Strong compliance for sensitive academic, financial, or research records',
    ],
    cons: [
      'High upfront hardware investment (₹2,40,000 per server) and ongoing upkeep (₹3,000/month)',
      'Limited elasticity — scaling beyond local hardware requires purchasing new servers',
    ],
  },
  'Hybrid Cloud': {
    pros: [
      'Keeps sensitive data on campus while bursting stateless web/API load to public cloud',
      'Balances regulatory compliance with elastic peak handling',
      'Avoids over-buying on-premise hardware solely for rare traffic spikes',
    ],
    cons: [
      'Higher architectural complexity (VPN/private interconnect, split data sync)',
      'Requires managing security policies across both private and public environments',
    ],
  },
  'Community Cloud': {
    pros: [
      'Infrastructure cost is shared across partner colleges or academic institutions',
      'Tailored compliance and governance aligned to education/research standards',
      'Better isolation than generic public cloud without full private cloud cost',
    ],
    cons: [
      'Requires inter-institution governance agreements and shared quota planning',
      'Smaller service ecosystem than major public cloud providers',
    ],
  },
};

export function recommendCloudModels(input: WorkloadInput): RecommendationResult {
  const peakRps = Math.max(...input.hourlyTraffic, 0);
  const avgRps =
    input.hourlyTraffic.reduce((sum, val) => sum + val, 0) / Math.max(input.hourlyTraffic.length, 1);
  const peakToAvgRatio = avgRps > 0 ? peakRps / avgRps : 1;

  const triggeredRules: TriggeredRule[] = [];
  const conflictNotes: string[] = [];

  // 1. Evaluate Service Model Rules (strict priority order)
  let serviceModel: ServiceModel = 'PaaS';
  let serviceReason = '';

  if (input.needsOsControl) {
    serviceModel = 'IaaS';
    serviceReason =
      'OS-level control is required, so IaaS is recommended to give full VM, kernel, and runtime access.';
    triggeredRules.push({
      id: 'SM-1',
      category: 'service',
      title: 'OS-Level Control Override',
      condition: 'needsOsControl = true',
      effect: 'Selected IaaS',
      priority: 1,
    });
    if (input.workloadType === 'ready_made_saas') {
      conflictNotes.push(
        'Conflict resolved: Ready-made SaaS was selected, but OS-level control is required. OS control takes priority, so IaaS is recommended instead of SaaS.'
      );
    }
  } else if (input.workloadType === 'ready_made_saas' && !input.dataOnCampus) {
    serviceModel = 'SaaS';
    serviceReason = `This is a ready-to-use business application for ${input.users.toLocaleString('en-IN')} users without OS or campus-residency constraints, making SaaS the fastest zero-ops choice.`;
    triggeredRules.push({
      id: 'SM-2',
      category: 'service',
      title: 'Ready-to-Use Business Application',
      condition: 'workloadType = ready_made_saas, needsOsControl = false, dataOnCampus = false',
      effect: 'Selected SaaS',
      priority: 2,
    });
  } else if (input.workloadType === 'ready_made_saas' && input.dataOnCampus) {
    serviceModel = 'PaaS';
    serviceReason =
      'Although a ready-to-use SaaS app was requested, data must remain on campus. PaaS (self-managed on private/hybrid infrastructure) resolves this residency conflict while minimizing server maintenance.';
    triggeredRules.push({
      id: 'SM-3',
      category: 'service',
      title: 'Campus Residency Overrides Public SaaS',
      condition: 'workloadType = ready_made_saas AND dataOnCampus = true',
      effect: 'Selected PaaS',
      priority: 3,
    });
    conflictNotes.push(
      'Conflict resolved: Public SaaS conflicts with the campus-only data requirement. Recommending PaaS so data stays under campus control without full VM management.'
    );
  } else if (
    peakRps >= 600 &&
    (input.workloadType === 'high_security_system' || input.workloadType === 'campus_research')
  ) {
    serviceModel = 'IaaS';
    serviceReason = `High peak traffic (${peakRps} req/s) combined with a specialized ${input.workloadType.replace(/_/g, ' ')} workload favors IaaS for dedicated VM sizing and isolation.`;
    triggeredRules.push({
      id: 'SM-4',
      category: 'service',
      title: 'High-Throughput Specialized Workload',
      condition: `peakRps (${peakRps}) >= 600 AND specialized workload type`,
      effect: 'Selected IaaS',
      priority: 4,
    });
  } else {
    serviceModel = 'PaaS';
    serviceReason =
      'No OS-level control is needed for this custom application. PaaS provides managed scaling (150 req/s per instance) and lets your team focus on code instead of server operations.';
    triggeredRules.push({
      id: 'SM-5',
      category: 'service',
      title: 'Standard Custom Application (Default Cloud-Native)',
      condition: 'Custom application with needsOsControl = false',
      effect: 'Selected PaaS',
      priority: 5,
    });
  }

  // 2. Evaluate Deployment Model Rules (strict priority order)
  let deploymentModel: DeploymentModel = 'Public Cloud';
  let deploymentReason = '';

  if (input.dataOnCampus) {
    if (peakToAvgRatio >= 2.5 || input.users > 1500) {
      deploymentModel = 'Hybrid Cloud';
      deploymentReason = `Data must stay on campus, but your workload has high burstiness (${peakToAvgRatio.toFixed(1)}× peak-to-average ratio) or large scale (${input.users.toLocaleString('en-IN')} users). Hybrid Cloud keeps sensitive data on-campus while bursting peak web traffic to the public cloud.`;
      triggeredRules.push({
        id: 'DM-2',
        category: 'deployment',
        title: 'Campus Residency with High Burst / Scale',
        condition: `dataOnCampus = true AND (peakToAvg ${peakToAvgRatio.toFixed(2)} >= 2.5 OR users ${input.users} > 1500)`,
        effect: 'Selected Hybrid Cloud',
        priority: 2,
      });
    } else {
      deploymentModel = 'Private Cloud';
      deploymentReason = `Data must stay on campus and traffic is relatively steady (${peakToAvgRatio.toFixed(1)}× peak-to-average ratio, ${input.users.toLocaleString('en-IN')} users), making a dedicated Private Cloud the cleanest and most compliant fit.`;
      triggeredRules.push({
        id: 'DM-1',
        category: 'deployment',
        title: 'Strict Campus Residency with Steady Load',
        condition: `dataOnCampus = true AND peakToAvg ${peakToAvgRatio.toFixed(2)} < 2.5 AND users ${input.users} <= 1500`,
        effect: 'Selected Private Cloud',
        priority: 1,
      });
    }
  } else if (
    (input.workloadType === 'campus_research' || input.workloadType === 'erp_portal') &&
    input.users >= 200
  ) {
    deploymentModel = 'Community Cloud';
    deploymentReason = `An academic ${input.workloadType === 'erp_portal' ? 'ERP portal' : 'research lab'} serving ${input.users.toLocaleString('en-IN')} users without strict single-campus hardware isolation fits a shared university Community Cloud.`;
    triggeredRules.push({
      id: 'DM-3',
      category: 'deployment',
      title: 'Shared Academic / Research Consortium Workload',
      condition: `dataOnCampus = false AND academic workload AND users (${input.users}) >= 200`,
      effect: 'Selected Community Cloud',
      priority: 3,
    });
  } else {
    deploymentModel = 'Public Cloud';
    deploymentReason =
      'No campus data residency restriction applies. Public Cloud delivers maximum pay-as-you-go elasticity, zero upfront CapEx, and fastest launch for startups.';
    triggeredRules.push({
      id: 'DM-4',
      category: 'deployment',
      title: 'Elastic Startup / Internet-Facing Workload',
      condition: 'dataOnCampus = false (default internet-facing workload)',
      effect: 'Selected Public Cloud',
      priority: 4,
    });
  }

  // 3. Build Alternatives
  const alternatives: AlternativeRecommendation[] = [];
  if (serviceModel !== 'IaaS') {
    alternatives.push({
      model: 'IaaS',
      category: 'service',
      whenToChoose:
        'Choose IaaS if you later need custom Linux packages, GPU/kernel tuning, or Reserved/Mixed VM cost optimization.',
    });
  }
  if (serviceModel !== 'PaaS') {
    alternatives.push({
      model: 'PaaS',
      category: 'service',
      whenToChoose:
        'Choose PaaS if you can containerize the app and eliminate OS-level dependencies to reduce ops overhead.',
    });
  }
  if (serviceModel !== 'SaaS') {
    alternatives.push({
      model: 'SaaS',
      category: 'service',
      whenToChoose:
        'Choose SaaS if user count is small (< 150 users) and an off-the-shelf vendor product covers 90% of your needs.',
    });
  }

  if (deploymentModel !== 'Public Cloud' && !input.dataOnCampus) {
    alternatives.push({
      model: 'Public Cloud',
      category: 'deployment',
      whenToChoose: 'Choose Public Cloud if no multi-college consortium infrastructure is available.',
    });
  }
  if (deploymentModel === 'Private Cloud') {
    alternatives.push({
      model: 'Hybrid Cloud',
      category: 'deployment',
      whenToChoose:
        'Choose Hybrid Cloud if seasonal spikes (such as exam result days) exceed your on-campus server capacity.',
    });
  } else if (deploymentModel === 'Hybrid Cloud') {
    alternatives.push({
      model: 'Private Cloud',
      category: 'deployment',
      whenToChoose:
        'Choose Private Cloud if policy prohibits even anonymized or stateless traffic from leaving the campus network.',
    });
  } else if (deploymentModel === 'Public Cloud') {
    alternatives.push({
      model: 'Hybrid Cloud',
      category: 'deployment',
      whenToChoose:
        'Choose Hybrid Cloud if future compliance mandates keeping student or customer PII on local servers.',
    });
  }

  return {
    serviceModel,
    deploymentModel,
    serviceReason,
    deploymentReason,
    conflictNotes,
    servicePros: SERVICE_PROS_CONS[serviceModel].pros,
    serviceCons: SERVICE_PROS_CONS[serviceModel].cons,
    deploymentPros: DEPLOYMENT_PROS_CONS[deploymentModel].pros,
    deploymentCons: DEPLOYMENT_PROS_CONS[deploymentModel].cons,
    triggeredRules,
    alternatives,
  };
}
