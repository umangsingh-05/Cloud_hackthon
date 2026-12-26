import type { WorkloadTemplate } from './types';

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: 'college-erp',
    name: 'College ERP',
    tagline: 'Academic portal with strict campus residency',
    description:
      'Attendance, exam results, fee payments, and student records concentrated during daytime college hours with on-campus data sovereignty.',
    color: 'from-blue-600 to-indigo-600',
    workload: {
      name: 'ABES College ERP Portal',
      description:
        'Campus academic portal serving students, faculty, and administration during working hours.',
      applicationType: 'College ERP',
      users: 800,
      // 24h req/s curve: quiet nights, daytime classes 08:00-17:00
      hourlyTraffic: [
        15, 10, 8, 8, 12, 20, 40, 75, 130, 165, 180, 170, 140, 155, 160, 145,
        115, 85, 65, 55, 45, 35, 25, 18,
      ],
      storageGb: 500,
      dataTransferOutGb: 300,
      needsOsControl: false,
      keepDataOnCampus: true,
      iaasTier: 'medium',
    },
  },
  {
    id: 'food-delivery',
    name: 'Food Delivery',
    tagline: 'Bimodal meal-time surges across the city',
    description:
      'Consumer ordering APIs with sharp lunch (12:00–14:00) and dinner (19:00–22:00) spikes requiring fast elastic scaling.',
    color: 'from-indigo-600 to-purple-600',
    workload: {
      name: 'CampusBite Food Delivery',
      description:
        'Hyperlocal food delivery backend with sharp lunch and dinner traffic spikes.',
      applicationType: 'Food Delivery',
      users: 5000,
      // 24h req/s curve: quiet mornings, sharp lunch + dinner peaks
      hourlyTraffic: [
        30, 18, 12, 10, 12, 18, 35, 55, 70, 85, 120, 210, 285, 240, 110, 80,
        95, 150, 260, 320, 295, 190, 95, 48,
      ],
      storageGb: 400,
      dataTransferOutGb: 900,
      needsOsControl: false,
      keepDataOnCampus: false,
      iaasTier: 'medium',
    },
  },
  {
    id: 'e-commerce',
    name: 'E-commerce',
    tagline: 'Evening shopping & flash-sale bursts',
    description:
      'High-conversion storefront with custom checkout services, search indexing, and strong evening peak demand.',
    color: 'from-violet-600 to-fuchsia-600',
    workload: {
      name: 'CraftKart E-commerce',
      description:
        'D2C storefront with custom payment/search services and evening flash-sale traffic bursts.',
      applicationType: 'E-commerce',
      users: 12000,
      // 24h req/s curve: moderate daytime, steep evening flash sale
      hourlyTraffic: [
        55, 40, 30, 25, 30, 45, 75, 110, 145, 175, 195, 220, 235, 210, 200,
        215, 260, 340, 440, 520, 495, 360, 190, 95,
      ],
      storageGb: 1200,
      dataTransferOutGb: 2500,
      needsOsControl: true,
      keepDataOnCampus: false,
      iaasTier: 'large',
    },
  },
  {
    id: 'video-streaming',
    name: 'Video Streaming',
    tagline: 'Bandwidth-heavy prime-time entertainment',
    description:
      'Adaptive bitrate media platform requiring transcoding pipelines, massive egress, and low-level OS optimization.',
    color: 'from-sky-600 to-blue-700',
    workload: {
      name: 'StreamNova Video Platform',
      description:
        'On-demand HD lecture and entertainment streaming service with heavy prime-time egress.',
      applicationType: 'Video Streaming',
      users: 20000,
      // 24h req/s curve: heavy evening prime-time streaming surge
      hourlyTraffic: [
        140, 85, 50, 35, 30, 45, 80, 130, 180, 210, 240, 270, 310, 290, 300,
        340, 420, 550, 690, 780, 740, 590, 370, 210,
      ],
      storageGb: 4000,
      dataTransferOutGb: 6000,
      needsOsControl: true,
      keepDataOnCampus: false,
      iaasTier: 'large',
    },
  },
];

export const DEFAULT_TEMPLATE = WORKLOAD_TEMPLATES[0];

export const TRAFFIC_PRESETS: Record<string, { label: string; values: number[] }> = {
  flat: {
    label: 'Steady Flat (100 req/s)',
    values: Array(24).fill(100),
  },
  office: {
    label: 'Office Hours',
    values: [
      15, 10, 8, 8, 12, 20, 40, 75, 130, 165, 180, 170, 140, 155, 160, 145,
      115, 85, 65, 55, 45, 35, 25, 18,
    ],
  },
  spiky: {
    label: 'Flash-Sale Spike',
    values: [
      20, 15, 12, 10, 12, 18, 30, 45, 65, 80, 95, 110, 120, 100, 90, 140, 290,
      460, 520, 380, 190, 90, 45, 25,
    ],
  },
  bimodal: {
    label: 'Lunch & Dinner Peaks',
    values: [
      25, 15, 10, 10, 12, 18, 30, 50, 65, 80, 115, 205, 280, 235, 105, 75, 90,
      145, 255, 315, 290, 185, 90, 45,
    ],
  },
};
