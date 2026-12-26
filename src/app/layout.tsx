import type { Metadata } from 'next';
import './globals.css';
import { WorkloadProvider } from '@/components/WorkloadContext';
import { AppShell } from '@/components/AppShell';

export const metadata: Metadata = {
  title: 'CloudWise – Smart Cloud Service Recommendation & Cost Optimization',
  description:
    'Select optimal cloud service and deployment models, compare monthly ABES Cloud Rate Card costs, and simulate 24-hour elastic scaling.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        <WorkloadProvider>
          <AppShell>{children}</AppShell>
        </WorkloadProvider>
      </body>
    </html>
  );
}
