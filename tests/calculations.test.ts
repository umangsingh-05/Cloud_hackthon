import assert from 'node:assert/strict';
import {
  calculateEstimate,
  computeRequiredInstances,
  optimizeMixedIaas,
  simulateElasticity,
} from '../src/lib/calculations';
import { WORKLOAD_TEMPLATES } from '../src/lib/templates';
import { workloadInputSchema } from '../src/lib/validation';

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`✅ PASS: ${name}`);
  } catch (err) {
    console.error(`❌ FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

runTest('computeRequiredInstances uses 70% target utilization and min 1', () => {
  assert.equal(computeRequiredInstances(0, 100), 1); // min 1 even at 0 req/s
  assert.equal(computeRequiredInstances(70, 100), 1); // exact 70% boundary
  assert.equal(computeRequiredInstances(71, 100), 2); // exceeds 70%
  assert.equal(computeRequiredInstances(140, 200), 1); // IaaS Medium 70% = 140
  assert.equal(computeRequiredInstances(141, 200), 2);
  assert.equal(computeRequiredInstances(105, 150), 1); // PaaS 70% = 105
  assert.equal(computeRequiredInstances(106, 150), 2);
  assert.equal(computeRequiredInstances(280, 400), 1); // IaaS Large 70% = 280
  assert.equal(computeRequiredInstances(560, 400), 2);
});

runTest('simulateElasticity models 1-hour scale-up delay and immediate scale-down', () => {
  // Traffic designed to yield required = [1, 3, 3, 2, 1, 1, ...]
  // With IaaS Small (effective 70 req/s): 50->1, 200->3, 200->3, 120->2, 50->1
  const traffic = [50, 200, 200, 120, 50, ...Array(19).fill(50)];
  const sim = simulateElasticity(traffic, 100, 4, 'IaaS Small');

  assert.equal(sim.hours[0].requiredInstances, 1);
  assert.equal(sim.hours[0].actualInstances, 1);
  assert.equal(sim.hours[0].isSlaBreach, false);

  assert.equal(sim.hours[1].requiredInstances, 3);
  assert.equal(sim.hours[1].actualInstances, 1); // 1h delay!
  assert.equal(sim.hours[1].isSlaBreach, true);
  assert.equal(sim.hours[1].shortfallInstances, 2);

  assert.equal(sim.hours[2].requiredInstances, 3);
  assert.equal(sim.hours[2].actualInstances, 3); // arrived after 1 hour
  assert.equal(sim.hours[2].isSlaBreach, false);

  assert.equal(sim.hours[3].requiredInstances, 2);
  assert.equal(sim.hours[3].actualInstances, 2); // immediate scale-down

  assert.equal(sim.slaBreachCount, 1);
  assert.equal(sim.peakRequiredInstances, 3);
  assert.equal(sim.fixedDailyInstanceHours, 3 * 24);
  assert.equal(sim.elasticActualDailyInstanceHours, 27);
  assert.ok(sim.overProvisioningWastePct > 50);
  assert.equal(sim.moneySavedMonthly, (72 - 27) * 30 * 4);
});

runTest('simulateElasticity handles multi-hour consecutive ramp-up accurately', () => {
  // required: [1, 2, 4, 4, 1, ...]
  const traffic = [50, 100, 250, 250, 50, ...Array(19).fill(50)];
  const sim = simulateElasticity(traffic, 100, 4, 'IaaS Small');

  assert.equal(sim.hours[1].actualInstances, 1); // needed 2, delayed
  assert.equal(sim.hours[1].isSlaBreach, true);

  assert.equal(sim.hours[2].actualInstances, 2); // 2 arrived, now need 4, delayed
  assert.equal(sim.hours[2].isSlaBreach, true);

  assert.equal(sim.hours[3].actualInstances, 4); // 4 arrived!
  assert.equal(sim.hours[3].isSlaBreach, false);
  assert.equal(sim.slaBreachCount, 2);
});

runTest('simulateElasticity flat workload produces 0 waste, 0 savings, 0 breaches', () => {
  const traffic = Array(24).fill(100);
  const sim = simulateElasticity(traffic, 200, 8, 'IaaS Medium');
  assert.equal(sim.overProvisioningWastePct, 0);
  assert.equal(sim.moneySavedMonthly, 0);
  assert.equal(sim.slaBreachCount, 0);
  assert.equal(sim.fixedMonthlyComputeCost, 1 * 720 * 8);
});

runTest('All 5 ABES Rate Card options compute accurately', () => {
  const traffic = Array(24).fill(140); // exactly 1 IaaS Medium @ 70%, 2 PaaS (105 eff)
  const est = calculateEstimate({
    applicationType: 'Custom',
    users: 100,
    hourlyTraffic: traffic,
    storageGb: 500,
    dataTransferOutGb: 200,
    needsOsControl: false,
    keepDataOnCampus: false,
    iaasTier: 'medium',
  });

  const byKey = Object.fromEntries(est.costs.map((c) => [c.key, c]));

  // Shared storage & egress
  assert.equal(byKey.on_demand_iaas.storageCost, 1000); // 500 * 2
  assert.equal(byKey.on_demand_iaas.dataTransferCost, 1000); // 200 * 5

  // On-demand IaaS Medium: 1 * 720 * 8 = 5760 compute + 2000 = 7760
  assert.equal(byKey.on_demand_iaas.computeCost, 5760);
  assert.equal(byKey.on_demand_iaas.totalCost, 7760);

  // Reserved IaaS Medium: 1 * 720 * 8 * 0.60 = 3456 compute + 2000 = 5456
  assert.equal(byKey.reserved_iaas.computeCost, 3456);
  assert.equal(byKey.reserved_iaas.totalCost, 5456);

  // PaaS: 140 / 105 = 1.33 -> ceil = 2 instances -> 2 * 720 * 6 = 8640 + 2000 = 10640
  assert.equal(byKey.paas.computeCost, 8640);
  assert.equal(byKey.paas.totalCost, 10640);

  // SaaS: 100 * 150 = 15000 + 2000 = 17000
  assert.equal(byKey.saas.computeCost, 15000);
  assert.equal(byKey.saas.totalCost, 17000);

  // On-premise: 1 server -> (240000/36) + 3000 = 9666.67 + 2000 = 11666.67
  assert.equal(byKey.on_premise.computeCost, 9666.67);
  assert.equal(byKey.on_premise.totalCost, 11666.67);

  // Cheapest is Reserved IaaS
  assert.equal(est.cheapestOption.key, 'reserved_iaas');
});

runTest('Mixed Reserved + On-Demand optimizer beats or equals both pure modes', () => {
  const spiky = WORKLOAD_TEMPLATES.find((t) => t.id === 'e-commerce')!.workload;
  const est = calculateEstimate(spiky);
  const opt = optimizeMixedIaas(
    est.elasticity,
    spiky.iaasTier,
    est.costs[0].storageCost,
    est.costs[0].dataTransferCost
  );

  assert.ok(opt.optimalOption.totalComputeCost <= opt.allOnDemandComputeCost);
  assert.ok(opt.optimalOption.totalComputeCost <= opt.allReservedComputeCost);
  assert.ok(opt.optimalReservedCount >= 0 && opt.optimalReservedCount <= opt.peakInstances);
});

runTest('All 4 templates + small startup trigger expected recommendations', () => {
  const erp = calculateEstimate(
    WORKLOAD_TEMPLATES.find((t) => t.id === 'college-erp')!.workload
  );
  assert.equal(erp.recommendation.serviceModel, 'IaaS');
  assert.equal(erp.recommendation.deploymentModel, 'Private');

  // Toggle on-campus off for College ERP -> Community!
  const erpOffCampus = calculateEstimate({
    ...WORKLOAD_TEMPLATES.find((t) => t.id === 'college-erp')!.workload,
    keepDataOnCampus: false,
  });
  assert.equal(erpOffCampus.recommendation.serviceModel, 'PaaS');
  assert.equal(erpOffCampus.recommendation.deploymentModel, 'Community');

  const food = calculateEstimate(
    WORKLOAD_TEMPLATES.find((t) => t.id === 'food-delivery')!.workload
  );
  assert.equal(food.recommendation.serviceModel, 'PaaS');
  assert.equal(food.recommendation.deploymentModel, 'Public');

  const ecom = calculateEstimate(
    WORKLOAD_TEMPLATES.find((t) => t.id === 'e-commerce')!.workload
  );
  assert.equal(ecom.recommendation.serviceModel, 'IaaS');
  assert.equal(ecom.recommendation.deploymentModel, 'Hybrid');

  const tinyStartup = calculateEstimate({
    applicationType: 'Custom',
    users: 20,
    hourlyTraffic: Array(24).fill(15),
    storageGb: 50,
    dataTransferOutGb: 20,
    needsOsControl: false,
    keepDataOnCampus: false,
    iaasTier: 'small',
  });
  assert.equal(tinyStartup.recommendation.serviceModel, 'SaaS');
  assert.equal(tinyStartup.recommendation.deploymentModel, 'Public');
});

runTest('Zod schema rejects invalid workload inputs', () => {
  const bad = workloadInputSchema.safeParse({
    applicationType: 'Custom',
    users: 0,
    hourlyTraffic: [1, 2, 3], // not 24!
    storageGb: -5,
    dataTransferOutGb: 10,
    needsOsControl: false,
    keepDataOnCampus: false,
  });
  assert.equal(bad.success, false);
});

if (!process.exitCode) {
  console.log('\n🎉 All CloudWise calculation & rule-engine tests passed!');
}
