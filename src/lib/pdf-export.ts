import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { EstimateResponse } from '@/types/cloudwise';

function formatRs(amount: number): string {
  return `Rs. ${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function exportScenarioPdf(estimate: EstimateResponse, scenarioId?: string): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const { workload, recommendation, costComparison, elasticity } = estimate;

  // Header Banner
  doc.setFillColor(10, 22, 51); // Deep Navy
  doc.rect(0, 0, 210, 32, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('CloudWise — Cloud Service Model & Cost Report', 14, 15);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Scenario: ${workload.name}`, 14, 22);
  doc.text(
    `Generated: ${new Date(estimate.generatedAt).toLocaleString('en-IN')}${scenarioId ? `  |  ID: ${scenarioId.slice(0, 8)}` : ''}`,
    14,
    27
  );

  let y = 40;
  doc.setTextColor(15, 23, 42);

  // Section 1: Workload Overview
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Workload Profile', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Parameter', 'Value', 'Parameter', 'Value']],
    body: [
      [
        'Active Users',
        workload.users.toLocaleString('en-IN'),
        'Peak / Avg Traffic',
        `${costComparison.peakRps} / ${costComparison.avgRps} req/s`,
      ],
      [
        'Storage Required',
        `${workload.storageGb} GB`,
        'Data Transfer Out',
        `${workload.dataTransferOutGb} GB/mo`,
      ],
      [
        'OS-Level Control',
        workload.needsOsControl ? 'Required' : 'Not Required',
        'Campus Data Residency',
        workload.dataOnCampus ? 'Must Stay on Campus' : 'Cloud Allowed',
      ],
      [
        'Selected IaaS Tier',
        workload.preferredVmSize.toUpperCase(),
        'Workload Category',
        workload.workloadType.replace(/_/g, ' '),
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [29, 78, 216] },
    styles: { fontSize: 9 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = (doc as any).lastAutoTable.finalY + 10;

  // Section 2: Cloud Recommendations
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Recommended Architecture', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Dimension', 'Recommendation', 'Justification']],
    body: [
      ['Service Model', recommendation.serviceModel, recommendation.serviceReason],
      ['Deployment Model', recommendation.deploymentModel, recommendation.deploymentReason],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 37, 87] },
    styles: { fontSize: 9 },
    columnStyles: { 0: { cellWidth: 34 }, 1: { cellWidth: 32 } },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = (doc as any).lastAutoTable.finalY + 10;

  // Section 3: Monthly Cost Comparison
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('3. Monthly Cost Comparison (ABES Cloud Rate Card — 30 Days / 720 Hours)', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Option', 'Compute', 'Storage', 'Transfer', 'Monthly Total', 'vs Cheapest']],
    body: costComparison.options.map((o) => [
      o.name,
      formatRs(o.computeCostInr),
      formatRs(o.storageCostInr),
      formatRs(o.transferCostInr),
      formatRs(o.totalMonthlyCostInr),
      o.isCheapest ? 'CHEAPEST' : `+${o.percentMoreThanCheapest}%`,
    ]),
    theme: 'grid',
    headStyles: { fillColor: [29, 78, 216] },
    styles: { fontSize: 8.5 },
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  y = (doc as any).lastAutoTable.finalY + 8;

  // Bonus Mixed Plan & Break-Even Summary
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('Optimization & Break-Even Insights', 14, y);
  y += 5;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const mixedText = `Optimal Mixed IaaS Plan (${costComparison.mixedPlan.vmLabel}): ${costComparison.mixedPlan.reservedInstances} Reserved + On-Demand Peak = ${formatRs(costComparison.mixedPlan.totalMonthlyCostInr)}/mo (saves ${formatRs(costComparison.mixedPlan.savingsVsOnDemandInr)}/mo vs On-Demand).`;
  const splitMixed = doc.splitTextToSize(mixedText, 182);
  doc.text(splitMixed, 14, y);
  y += splitMixed.length * 4.5 + 2;

  const splitBreakEven = doc.splitTextToSize(`Break-Even Analysis: ${costComparison.breakEven.summary}`, 182);
  doc.text(splitBreakEven, 14, y);
  y += splitBreakEven.length * 4.5 + 6;

  // Section 4: Elasticity Simulation Summary
  if (y > 235) {
    doc.addPage();
    y = 20;
  }
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('4. 24-Hour Elasticity Simulation (70% Target Utilization, 1-Hr Scale-Up Delay)', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Metric', 'Result', 'Metric', 'Result']],
    body: [
      ['Simulated VM Tier', elasticity.vmLabel, 'Peak Required VMs', `${elasticity.peakRequiredInstances}`],
      [
        'Over-Provisioning Waste',
        `${elasticity.overProvisioningWastePct}%`,
        'Monthly Savings (Elastic)',
        formatRs(elasticity.monthlyMoneySavedInr),
      ],
      [
        'SLA Breach Hours',
        `${elasticity.slaBreachHoursCount} hr(s)`,
        'Breach Timestamps',
        elasticity.slaBreachHours.length > 0
          ? elasticity.slaBreachHours.map((h) => `${String(h).padStart(2, '0')}:00`).join(', ')
          : 'None',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 37, 87] },
    styles: { fontSize: 9 },
  });

  // Footer
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `CloudWise — ABES Engineering College Cloud Hackathon 2026 (Problem 2) | Page ${i} of ${pageCount}`,
      14,
      290
    );
  }

  const safeSlug = workload.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  doc.save(`cloudwise-report-${safeSlug || 'scenario'}.pdf`);
}
