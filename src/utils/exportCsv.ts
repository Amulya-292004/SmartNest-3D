import { DailySimulationSummary, FuzzyEvaluationResult, GAGenerationSnapshot } from '../types/smartHome';
import { BaselineSnapshot } from '../state/homeStore';

export function exportAnalyticsCsv(
  summary: DailySimulationSummary,
  baseline: BaselineSnapshot,
  fuzzy: FuzzyEvaluationResult,
  gaHistory: GAGenerationSnapshot[]
) {
  const rows: string[][] = [
    ['SmartNest 3D — Simulated Smart Home Energy Analytics Report'],
    ['Generated At', new Date().toISOString()],
    ['Disclaimer', 'Simulated educational data using documented residential appliance ratings'],
    [],
    ['SUMMARY METRICS', 'Baseline', 'Current', 'Delta'],
    [
      'Total Daily Energy (kWh)',
      baseline.dailyEnergyKwh.toFixed(2),
      summary.totalDailyEnergyKwh.toFixed(2),
      (summary.totalDailyEnergyKwh - baseline.dailyEnergyKwh).toFixed(2),
    ],
    [
      'Net Daily Electricity Cost (INR ₹)',
      baseline.netDailyCost.toFixed(2),
      summary.netDailyCost.toFixed(2),
      (summary.netDailyCost - baseline.netDailyCost).toFixed(2),
    ],
    [
      'Solar & Battery Share (%)',
      baseline.solarSharePercent.toFixed(1),
      summary.solarSharePercent.toFixed(1),
      (summary.solarSharePercent - baseline.solarSharePercent).toFixed(1),
    ],
    ['Instantaneous Power (W)', '', summary.instantaneousPowerW.toFixed(1), ''],
    ['Solar Generated (kWh)', '', summary.solarGeneratedKwh.toFixed(2), ''],
    ['Grid Imported (kWh)', '', summary.gridImportKwh.toFixed(2), ''],
    [],
    ['APPLIANCE BREAKDOWN', 'Room', 'Status', 'Live Power (W)', 'Daily Energy (kWh)', 'Daily Cost (INR ₹)', 'Start Hour', 'Duration (h)'],
    ...summary.applianceBreakdown.map((a) => [
      a.name,
      a.roomId,
      a.isOn ? 'ON' : 'OFF',
      a.currentPowerW.toFixed(1),
      a.dailyKwh.toFixed(3),
      a.dailyCost.toFixed(3),
      `${String(a.startHour).padStart(2, '0')}:00`,
      a.durationHours.toString(),
    ]),
    [],
    ['HOURLY ENERGY BALANCE', 'Tariff (₹/kWh)', 'Tier', 'Load (kW)', 'Solar (kW)', 'Solar->Load', 'Solar->Batt', 'Batt->Load', 'Grid->Load', 'Battery SoC (%)', 'Net Cost (INR ₹)'],
    ...summary.hourly.map((h) => [
      h.label,
      h.tariff.toFixed(2),
      h.tariffTier,
      h.loadKw.toFixed(3),
      h.solarKw.toFixed(3),
      h.solarToLoadKw.toFixed(3),
      h.solarToBatteryKw.toFixed(3),
      h.batteryToLoadKw.toFixed(3),
      h.gridToLoadKw.toFixed(3),
      h.batterySocEnd.toFixed(1),
      h.netCost.toFixed(4),
    ]),
    [],
    ['FUZZY LOGIC OUTPUTS', 'Crisp Value', 'Summary'],
    ['Cooling Intensity', `${fuzzy.outputs.cooling.crispValue}%`, fuzzy.outputs.cooling.linguisticSummary],
    ['Lighting Level', `${fuzzy.outputs.lighting.crispValue}%`, fuzzy.outputs.lighting.linguisticSummary],
    ['Energy-Saving Level', `${fuzzy.outputs.energySaving.crispValue}%`, fuzzy.outputs.energySaving.linguisticSummary],
    ['Flexible Priority', `${fuzzy.outputs.flexiblePriority.crispValue}%`, fuzzy.outputs.flexiblePriority.linguisticSummary],
  ];

  if (gaHistory.length > 0) {
    rows.push([], ['GENETIC ALGORITHM CONVERGENCE', 'Best Fitness', 'Avg Fitness', 'Best Net Cost (INR ₹)']);
    gaHistory.forEach((g) => {
      rows.push([
        `Gen ${g.generation}`,
        g.bestFitness.toFixed(3),
        g.avgFitness.toFixed(3),
        g.bestNetCost.toFixed(2),
      ]);
    });
  }

  const csvContent = rows
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', `smartnest-3d-report-${new Date().toISOString().slice(0, 10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
