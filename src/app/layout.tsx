import type { Metadata } from 'next';
import './globals.css';
import { WorkloadProvider } from '@/context/WorkloadContext';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'CloudWise — Cloud Service Model & Cost Advisor',
  description:
    'ABES Cloud Hackathon 2026 Problem 2: Recommend cloud service & deployment models, compare ABES Cloud Rate Card costs, and simulate 24-hour elasticity.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <WorkloadProvider>
          <AppShell>{children}</AppShell>
        </WorkloadProvider>
      </body>
    </html>
  );
}
